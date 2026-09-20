package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerAssignmentRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class AtomicAllocationConcurrencyTest {

    private VolunteerAssignmentRepository assignmentRepository;
    private VolunteerRepository volunteerRepository;
    private FoodDonationRepository donationRepository;
    private NgoRepository ngoRepository;
    private GoogleMapsService mapsService;
    private NotificationService notificationService;
    private AuthServiceClient authServiceClient;
    private MongoTemplate mongoTemplate;

    private VolunteerAssignmentService allocationService;

    @BeforeEach
    void setUp() {
        assignmentRepository = mock(VolunteerAssignmentRepository.class);
        volunteerRepository = mock(VolunteerRepository.class);
        donationRepository = mock(FoodDonationRepository.class);
        ngoRepository = mock(NgoRepository.class);
        mapsService = mock(GoogleMapsService.class);
        notificationService = mock(NotificationService.class);
        authServiceClient = mock(AuthServiceClient.class);
        mongoTemplate = mock(MongoTemplate.class);

        when(mapsService.calculateDistance(anyDouble(), anyDouble(), anyDouble(), anyDouble())).thenReturn(2.5);

        allocationService = new VolunteerAssignmentService(
                assignmentRepository,
                volunteerRepository,
                donationRepository,
                ngoRepository,
                mapsService,
                notificationService,
                authServiceClient,
                mongoTemplate
        );
    }

    @Test
    @DisplayName("1. Concurrent allocation race: only one thread atomically reserves the volunteer")
    void testConcurrentVolunteerAllocationRace() throws Exception {
        Volunteer vol = new Volunteer(10L, 10L, "Courier Sam", "9876543210", "sam@food.org", "BIKE", "KA-05-1234", true, 95.0, 12.95, 77.60);
        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(List.of(vol));

        // Atomic CAS simulation using an AtomicBoolean
        AtomicBoolean isReserved = new AtomicBoolean(false);
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(Volunteer.class)))
                .thenAnswer(inv -> {
                    // Only succeed if not already reserved
                    if (isReserved.compareAndSet(false, true)) {
                        vol.setIsAvailable(false);
                        return vol;
                    }
                    return null; // Contended: lost the race!
                });

        when(assignmentRepository.save(any(VolunteerAssignment.class))).thenAnswer(inv -> inv.getArgument(0));

        Ngo ngo = Ngo.builder().id(1L).ngoName("Hope NGO").address("Main Street").build();

        FoodDonation donation1 = new FoodDonation();
        donation1.setId(101L);
        donation1.setFoodName("Bread");
        donation1.setLatitude(12.96);
        donation1.setLongitude(77.61);
        donation1.setStatus("NGO_ACCEPTED");

        FoodDonation donation2 = new FoodDonation();
        donation2.setId(102L);
        donation2.setFoodName("Rice");
        donation2.setLatitude(12.96);
        donation2.setLongitude(77.61);
        donation2.setStatus("NGO_ACCEPTED");

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch startLatch = new CountDownLatch(1);

        Callable<Optional<VolunteerAssignment>> task1 = () -> {
            startLatch.await();
            return allocationService.triggerAutoAllocation(donation1, ngo);
        };

        Callable<Optional<VolunteerAssignment>> task2 = () -> {
            startLatch.await();
            return allocationService.triggerAutoAllocation(donation2, ngo);
        };

        Future<Optional<VolunteerAssignment>> f1 = executor.submit(task1);
        Future<Optional<VolunteerAssignment>> f2 = executor.submit(task2);

        // Fire both tasks simultaneously
        startLatch.countDown();

        Optional<VolunteerAssignment> res1 = f1.get(5, TimeUnit.SECONDS);
        Optional<VolunteerAssignment> res2 = f2.get(5, TimeUnit.SECONDS);
        executor.shutdown();

        // Exactly one allocation should succeed; the second fails gracefully because the volunteer was taken
        int successCount = (res1.isPresent() ? 1 : 0) + (res2.isPresent() ? 1 : 0);
        assertEquals(1, successCount, "Exactly one thread should win the atomic volunteer reservation");
    }

    @Test
    @DisplayName("2. Rollback occurs for both volunteer and donation if assignment persistence fails")
    void testAllocationRollbackOnPersistenceFailure() {
        Volunteer vol = new Volunteer(20L, 20L, "Courier Jane", "9876543211", "jane@food.org", "SCOOTER", "KA-05-5678", true, 90.0, 12.95, 77.60);
        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(List.of(vol));

        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(Volunteer.class)))
                .thenReturn(vol);

        Ngo ngo = Ngo.builder().id(2L).ngoName("Care NGO").address("City Road").build();

        FoodDonation donation = new FoodDonation();
        donation.setId(201L);
        donation.setFoodName("Apples");
        donation.setLatitude(12.96);
        donation.setLongitude(77.61);
        donation.setStatus("NGO_ACCEPTED");

        // Simulate database failure when saving the assignment
        when(assignmentRepository.save(any(VolunteerAssignment.class)))
                .thenThrow(new RuntimeException("MongoDB connection timeout"));

        assertThrows(RuntimeException.class, () -> {
            allocationService.triggerAutoAllocation(donation, ngo);
        });

        // Verify volunteer rollback was executed via mongoTemplate
        verify(mongoTemplate).updateFirst(any(Query.class), any(Update.class), eq(Volunteer.class));

        // Verify donation status was restored to NGO_ACCEPTED
        assertEquals("NGO_ACCEPTED", donation.getStatus());
    }

    @Test
    @DisplayName("3. Expired assignment query executes repository findByStatusAndExpiresAtBefore")
    void testCheckExpiredAssignmentsUsesRepositoryQuery() {
        VolunteerAssignment expired = new VolunteerAssignment();
        expired.setId(301L);
        expired.setStatus("PENDING");
        expired.setVolunteerId(30L);
        expired.setExpiresAt(LocalDateTime.now().minusMinutes(1));

        when(assignmentRepository.findByStatusAndExpiresAtBefore(eq("PENDING"), any(LocalDateTime.class)))
                .thenReturn(List.of(expired));

        Volunteer vol = new Volunteer();
        vol.setId(30L);
        vol.setIsAvailable(false);
        when(volunteerRepository.findById(30L)).thenReturn(Optional.of(vol));

        allocationService.checkExpiredAssignments();

        // Expired assignment status changed to EXPIRED
        assertEquals("EXPIRED", expired.getStatus());
        verify(assignmentRepository).save(expired);

        // Volunteer availability restored
        assertTrue(vol.getIsAvailable());
        verify(volunteerRepository).save(vol);
    }

    @Test
    @DisplayName("4. Rejection triggers redispatch to next available volunteer and excludes rejected volunteer")
    void testRejectionRedispatchesToNextVolunteer() {
        Long rejectedVolId = 101L;
        Long nextVolId = 102L;

        VolunteerAssignment current = new VolunteerAssignment();
        current.setId(501L);
        current.setDonationId(10L);
        current.setNgoId(20L);
        current.setVolunteerId(rejectedVolId);
        current.setVolunteerUserId(rejectedVolId);
        current.setStatus("PENDING");
        current.setFoodName("Curry Trays");

        when(assignmentRepository.findById(501L)).thenReturn(Optional.of(current));
        when(assignmentRepository.save(any(VolunteerAssignment.class))).thenAnswer(inv -> inv.getArgument(0));

        FoodDonation donation = new FoodDonation();
        donation.setId(10L);
        donation.setDonorId(30L);
        donation.setFoodName("Curry Trays");
        donation.setLatitude(12.97);
        donation.setLongitude(77.59);
        donation.setStatus("VOLUNTEER_ASSIGNED");
        when(donationRepository.findById(10L)).thenReturn(Optional.of(donation));

        Ngo ngo = Ngo.builder().id(20L).userId(40L).ngoName("Seva Kitchen").address("Indiranagar").build();
        when(ngoRepository.findById(20L)).thenReturn(Optional.of(ngo));

        Volunteer rejectedVol = new Volunteer(rejectedVolId, rejectedVolId, "Vol A", "111", "a@test.com", "BIKE", "KA-01", false, 90.0, 12.98, 77.58);
        when(volunteerRepository.findById(rejectedVolId)).thenReturn(Optional.of(rejectedVol));

        Volunteer nextVol = new Volunteer(nextVolId, nextVolId, "Vol B", "222", "b@test.com", "BIKE", "KA-02", true, 92.0, 12.97, 77.60);
        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(List.of(nextVol));
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(Volunteer.class)))
                .thenReturn(nextVol);

        VolunteerAssignment result = allocationService.rejectAssignment(501L, rejectedVolId);

        assertEquals("REJECTED", result.getStatus());
        verify(mongoTemplate, atLeastOnce()).updateFirst(any(Query.class), any(Update.class), eq(Volunteer.class));

        verify(notificationService).sendNotification(eq(40L), eq("NGO"), contains("Redispatched"), anyString(), eq("VOLUNTEER_REDISPATCHED"), eq(10L));
        verify(notificationService).sendNotification(eq(30L), eq("DONOR"), contains("Reassigned"), anyString(), eq("VOLUNTEER_REDISPATCHED"), eq(10L));
    }

    @Test
    @DisplayName("5. Rejection with no remaining volunteers sets donation status to WAITING_FOR_VOLUNTEER")
    void testRejectionNoVolunteersSetsWaitingStatus() {
        Long rejectedVolId = 101L;

        VolunteerAssignment current = new VolunteerAssignment();
        current.setId(502L);
        current.setDonationId(11L);
        current.setNgoId(21L);
        current.setVolunteerId(rejectedVolId);
        current.setVolunteerUserId(rejectedVolId);
        current.setStatus("PENDING");
        current.setFoodName("Rice Bowls");

        when(assignmentRepository.findById(502L)).thenReturn(Optional.of(current));
        when(assignmentRepository.save(any(VolunteerAssignment.class))).thenAnswer(inv -> inv.getArgument(0));

        FoodDonation donation = new FoodDonation();
        donation.setId(11L);
        donation.setDonorId(31L);
        donation.setFoodName("Rice Bowls");
        donation.setLatitude(12.97);
        donation.setLongitude(77.59);
        donation.setStatus("VOLUNTEER_ASSIGNED");
        when(donationRepository.findById(11L)).thenReturn(Optional.of(donation));

        Ngo ngo = Ngo.builder().id(21L).userId(41L).ngoName("Aahar Kendra").address("Koramangala").build();
        when(ngoRepository.findById(21L)).thenReturn(Optional.of(ngo));

        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(Collections.emptyList());

        allocationService.rejectAssignment(502L, rejectedVolId);

        assertEquals("WAITING_FOR_VOLUNTEER", donation.getStatus());
        verify(donationRepository).save(donation);

        verify(notificationService).sendNotification(eq(41L), eq("NGO"), anyString(), contains("Waiting for other available volunteers"), eq("WAITING_FOR_VOLUNTEER"), eq(11L));
        verify(notificationService).sendNotification(eq(31L), eq("DONOR"), anyString(), contains("searching for another courier"), eq("WAITING_FOR_VOLUNTEER"), eq(11L));
    }

    @Test
    @DisplayName("6. Timeout expiration redispatches to next volunteer when available")
    void testExpiredAssignmentRedispatches() {
        Long expiredVolId = 201L;
        Long nextVolId = 202L;

        VolunteerAssignment expired = new VolunteerAssignment();
        expired.setId(601L);
        expired.setDonationId(12L);
        expired.setNgoId(22L);
        expired.setVolunteerId(expiredVolId);
        expired.setVolunteerUserId(expiredVolId);
        expired.setStatus("PENDING");
        expired.setFoodName("Packed Meals");
        expired.setExpiresAt(LocalDateTime.now().minusSeconds(10));

        when(assignmentRepository.findByStatusAndExpiresAtBefore(eq("PENDING"), any(LocalDateTime.class)))
                .thenReturn(List.of(expired));
        when(assignmentRepository.save(any(VolunteerAssignment.class))).thenAnswer(inv -> inv.getArgument(0));

        FoodDonation donation = new FoodDonation();
        donation.setId(12L);
        donation.setDonorId(32L);
        donation.setFoodName("Packed Meals");
        donation.setLatitude(12.97);
        donation.setLongitude(77.59);
        donation.setStatus("VOLUNTEER_ASSIGNED");
        when(donationRepository.findById(12L)).thenReturn(Optional.of(donation));

        Ngo ngo = Ngo.builder().id(22L).userId(42L).ngoName("City Shelter").address("MG Road").build();
        when(ngoRepository.findById(22L)).thenReturn(Optional.of(ngo));

        Volunteer nextVol = new Volunteer(nextVolId, nextVolId, "Vol C", "333", "c@test.com", "BIKE", "KA-03", true, 88.0, 12.97, 77.58);
        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(List.of(nextVol));
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(Volunteer.class)))
                .thenReturn(nextVol);

        allocationService.checkExpiredAssignments();

        assertEquals("EXPIRED", expired.getStatus());
        verify(notificationService).sendNotification(eq(42L), eq("NGO"), contains("Redispatched"), anyString(), eq("VOLUNTEER_REDISPATCHED"), eq(12L));
        verify(notificationService).sendNotification(eq(32L), eq("DONOR"), contains("Reassigned"), anyString(), eq("VOLUNTEER_REDISPATCHED"), eq(12L));
    }
}
