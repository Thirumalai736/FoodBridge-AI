package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.controller.DonationController;
import com.foodbridge.core.dto.FoodDonationResponseDTO;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ConflictException;
import com.foodbridge.core.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

class LocationPrivacyAndSchedulingTest {

    private FoodDonationRepository donationRepository;
    private NgoRepository ngoRepository;
    private VolunteerAssignmentService volunteerAssignmentService;
    private NotificationService notificationService;
    private DeliveryTrackingRepository deliveryTrackingRepository;
    private VolunteerAssignmentRepository assignmentRepository;
    private VolunteerRepository volunteerRepository;
    private AuthServiceClient authServiceClient;
    private MongoTemplate mongoTemplate;

    private DonationService donationService;
    private DonationController donationController;

    @BeforeEach
    void setUp() {
        donationRepository = Mockito.mock(FoodDonationRepository.class);
        ngoRepository = Mockito.mock(NgoRepository.class);
        volunteerAssignmentService = Mockito.mock(VolunteerAssignmentService.class);
        notificationService = Mockito.mock(NotificationService.class);
        deliveryTrackingRepository = Mockito.mock(DeliveryTrackingRepository.class);
        assignmentRepository = Mockito.mock(VolunteerAssignmentRepository.class);
        volunteerRepository = Mockito.mock(VolunteerRepository.class);
        authServiceClient = Mockito.mock(AuthServiceClient.class);
        mongoTemplate = Mockito.mock(MongoTemplate.class);

        donationService = new DonationService(
                donationRepository,
                ngoRepository,
                volunteerAssignmentService,
                notificationService,
                deliveryTrackingRepository,
                assignmentRepository,
                volunteerRepository,
                authServiceClient,
                mongoTemplate
        );

        donationController = new DonationController(donationService);
        SecurityContextHolder.clearContext();
    }

    private FoodDonation createSampleDonation(Long id, Long donorId, String status) {
        return FoodDonation.builder()
                .id(id)
                .donorId(donorId)
                .donorName("Green Caterers")
                .foodName("Surplus Biryani")
                .category("COOKED_FOOD")
                .foodType("NON_VEG")
                .mealType("LUNCH")
                .packagingType("BOXED")
                .foodCondition("FRESH")
                .quantityKg(25.0)
                .unit("KG")
                .pickupAddress("Door 12B, Anna Salai, Guindy, Chennai")
                .latitude(13.0067)
                .longitude(80.2023)
                .expiryHours(6)
                .preparedTime(LocalDateTime.now().minusHours(1).toString())
                .status(status)
                .createdAt(LocalDateTime.now().minusHours(1))
                .build();
    }

    private Authentication createMockAuth(Long userId, String role) {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                "user" + userId, "pass", List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
        auth.setDetails(userId);
        return auth;
    }

    @Test
    @DisplayName("Public and available donations must mask exact address and coordinates")
    void testAvailableDonationMasking() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        when(donationRepository.findByStatus("CREATED")).thenReturn(List.of(donation));

        List<FoodDonationResponseDTO> sanitized = donationService.getAvailableDonationsSanitizedDTO();

        assertEquals(1, sanitized.size());
        FoodDonationResponseDTO dto = sanitized.get(0);
        assertTrue(dto.isLocationSanitized());
        assertNull(dto.getLatitude(), "Coordinates must be null for public/unauthorized view");
        assertNull(dto.getLongitude(), "Coordinates must be null for public/unauthorized view");
        assertEquals("Guindy, Chennai", dto.getPickupAddress(), "Address must be sanitized to general locality");
    }

    @Test
    @DisplayName("Owner donor sees full address and coordinates")
    void testDonorOwnerLocationRevealed() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        FoodDonationResponseDTO dto = donationService.getDonationByIdDTO(101L, 50L, false);

        assertFalse(dto.isLocationSanitized());
        assertEquals(13.0067, dto.getLatitude());
        assertEquals(80.2023, dto.getLongitude());
        assertEquals("Door 12B, Anna Salai, Guindy, Chennai", dto.getPickupAddress());
    }

    @Test
    @DisplayName("Claimed NGO sees full address and coordinates after claiming")
    void testClaimedNgoLocationRevealed() {
        FoodDonation donation = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        donation.setClaimedNgoId(200L);
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        Ngo ngo = Ngo.builder().id(200L).userId(200L).ngoName("Food Relief NGO").verificationStatus("VERIFIED").build();
        when(ngoRepository.findById(200L)).thenReturn(Optional.of(ngo));

        // When queried by the claimed NGO
        FoodDonationResponseDTO dto = donationService.getDonationByIdDTO(101L, 200L, false);

        assertFalse(dto.isLocationSanitized());
        assertEquals(13.0067, dto.getLatitude());
        assertEquals(80.2023, dto.getLongitude());
        assertEquals("Door 12B, Anna Salai, Guindy, Chennai", dto.getPickupAddress());
    }

    @Test
    @DisplayName("Assigned volunteer courier sees full address only after accepting assignment")
    void testAssignedVolunteerCourierLocationWorkflow() {
        FoodDonation donation = createSampleDonation(101L, 50L, "VOLUNTEER_ASSIGNED");
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        // Pending assignment -> Not yet accepted
        VolunteerAssignment pendingAssignment = VolunteerAssignment.builder()
                .id(88L)
                .donationId(101L)
                .volunteerUserId(300L)
                .status("PENDING")
                .build();
        when(assignmentRepository.findByDonationId(101L)).thenReturn(List.of(pendingAssignment));

        // Volunteer has NOT accepted yet -> location sanitized
        FoodDonationResponseDTO pendingDto = donationService.getDonationByIdDTO(101L, 300L, false);
        assertTrue(pendingDto.isLocationSanitized());
        assertNull(pendingDto.getLatitude());
        assertNull(pendingDto.getLongitude());

        // Now volunteer accepts assignment
        VolunteerAssignment acceptedAssignment = VolunteerAssignment.builder()
                .id(88L)
                .donationId(101L)
                .volunteerUserId(300L)
                .status("ACCEPTED")
                .build();
        when(assignmentRepository.findByDonationId(101L)).thenReturn(List.of(acceptedAssignment));

        FoodDonationResponseDTO acceptedDto = donationService.getDonationByIdDTO(101L, 300L, false);
        assertFalse(acceptedDto.isLocationSanitized());
        assertEquals(13.0067, acceptedDto.getLatitude());
        assertEquals(80.2023, acceptedDto.getLongitude());
        assertEquals("Door 12B, Anna Salai, Guindy, Chennai", acceptedDto.getPickupAddress());
    }

    @Test
    @DisplayName("Admin role always has access to full location")
    void testAdminLocationAccess() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        FoodDonationResponseDTO dto = donationService.getDonationByIdDTO(101L, 999L, true);

        assertFalse(dto.isLocationSanitized());
        assertEquals(13.0067, dto.getLatitude());
        assertEquals(80.2023, dto.getLongitude());
    }

    @Test
    @DisplayName("Creation rejects invalid, missing or (0.0, 0.0) coordinates with HTTP 400")
    void testCoordinateValidationOnCreation() {
        Authentication auth = createMockAuth(50L, "DONOR");
        SecurityContextHolder.getContext().setAuthentication(auth);

        // Missing coordinates
        FoodDonation dMissing = createSampleDonation(null, 50L, "CREATED");
        dMissing.setLatitude(null);
        dMissing.setLongitude(null);

        ResponseEntity<?> respMissing = donationController.createDonation(dMissing, auth);
        assertEquals(HttpStatus.BAD_REQUEST, respMissing.getStatusCode());

        // Zero coordinates (0.0, 0.0)
        FoodDonation dZero = createSampleDonation(null, 50L, "CREATED");
        dZero.setLatitude(0.0);
        dZero.setLongitude(0.0);

        ResponseEntity<?> respZero = donationController.createDonation(dZero, auth);
        assertEquals(HttpStatus.BAD_REQUEST, respZero.getStatusCode());

        // Out of bounds coordinates (lat > 90)
        FoodDonation dOutOfBounds = createSampleDonation(null, 50L, "CREATED");
        dOutOfBounds.setLatitude(95.5);
        dOutOfBounds.setLongitude(80.0);

        ResponseEntity<?> respOutOfBounds = donationController.createDonation(dOutOfBounds, auth);
        assertEquals(HttpStatus.BAD_REQUEST, respOutOfBounds.getStatusCode());
    }

    @Test
    @DisplayName("NGO claim requires future scheduledPickupTime before food expiration")
    void testClaimSchedulingValidation() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        donation.setExpiryHours(4);
        donation.setCreatedAt(LocalDateTime.now().minusHours(1));

        Ngo ngo = Ngo.builder().id(200L).userId(200L).ngoName("Relief NGO").verificationStatus("VERIFIED").build();
        when(ngoRepository.findByUserId(200L)).thenReturn(Optional.of(ngo));

        // Missing scheduled time
        assertThrows(BadRequestException.class, () ->
                donationService.claimDonationByNgo(donation, 200L, "", "routing note")
        );

        // Past scheduled time
        String pastTime = LocalDateTime.now().minusMinutes(10).toString();
        assertThrows(BadRequestException.class, () ->
                donationService.claimDonationByNgo(donation, 200L, pastTime, "routing note")
        );

        // Time exceeding expiry (expires in 3 hours, scheduling in 5 hours)
        String expiredPickupTime = LocalDateTime.now().plusHours(5).toString();
        assertThrows(BadRequestException.class, () ->
                donationService.claimDonationByNgo(donation, 200L, expiredPickupTime, "routing note")
        );
    }

    @Test
    @DisplayName("Concurrent NGO claim results in 409 Conflict when already claimed")
    void testConcurrentClaimConflict() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        donation.setExpiryHours(8);

        Ngo ngo = Ngo.builder().id(200L).userId(200L).ngoName("Relief NGO").verificationStatus("VERIFIED").build();
        when(ngoRepository.findByUserId(200L)).thenReturn(Optional.of(ngo));

        // Mock mongoTemplate returning null (CAS failed because status was no longer CREATED)
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(FoodDonation.class)))
                .thenReturn(null);

        String validPickupTime = LocalDateTime.now().plusHours(2).toString();
        assertThrows(ConflictException.class, () ->
                donationService.claimDonationByNgo(donation, 200L, validPickupTime, "Speedy delivery")
        );
    }

    @Test
    @DisplayName("Successful claim sets scheduled pickup window, routing notes, and pending assignment when no volunteer available")
    void testSuccessfulClaimPersistence() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        donation.setExpiryHours(8);

        Ngo ngo = Ngo.builder().id(200L).userId(200L).ngoName("Relief NGO").verificationStatus("VERIFIED").build();
        when(ngoRepository.findByUserId(200L)).thenReturn(Optional.of(ngo));

        LocalDateTime scheduledTime = LocalDateTime.now().plusHours(2);
        FoodDonation updatedFromDb = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        updatedFromDb.setClaimedNgoId(200L);
        updatedFromDb.setClaimedNgoName("Relief NGO");
        updatedFromDb.setScheduledPickupTime(scheduledTime);
        updatedFromDb.setPickupWindowStart(scheduledTime.minusMinutes(30));
        updatedFromDb.setPickupWindowEnd(scheduledTime.plusMinutes(60));
        updatedFromDb.setRoutingNotes("Rear gate loading dock");

        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(FoodDonation.class)))
                .thenReturn(updatedFromDb);
        when(donationRepository.save(any(FoodDonation.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(donationRepository.findById(101L)).thenAnswer(invocation -> Optional.of(updatedFromDb));

        FoodDonation result = donationService.claimDonationByNgo(donation, 200L, scheduledTime.toString(), "Rear gate loading dock");

        assertNotNull(result);
        assertEquals("VOLUNTEER_ASSIGNMENT_PENDING", result.getStatus());
        assertEquals(scheduledTime, result.getScheduledPickupTime());
        assertEquals(scheduledTime.minusMinutes(30), result.getPickupWindowStart());
        assertEquals(scheduledTime.plusMinutes(60), result.getPickupWindowEnd());
        assertEquals("Rear gate loading dock", result.getRoutingNotes());
    }

    @Test
    @DisplayName("Successful claim sets VOLUNTEER_ASSIGNED status when volunteer is auto-allocated")
    void testSuccessfulClaimWithVolunteerAssigned() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        donation.setExpiryHours(8);

        Ngo ngo = Ngo.builder().id(200L).userId(200L).ngoName("Relief NGO").verificationStatus("VERIFIED").build();
        when(ngoRepository.findByUserId(200L)).thenReturn(Optional.of(ngo));

        LocalDateTime scheduledTime = LocalDateTime.now().plusHours(2);
        FoodDonation updatedFromDb = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        updatedFromDb.setClaimedNgoId(200L);
        updatedFromDb.setClaimedNgoName("Relief NGO");

        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(FoodDonation.class)))
                .thenReturn(updatedFromDb);
        when(donationRepository.save(any(FoodDonation.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(donationRepository.findById(101L)).thenAnswer(invocation -> Optional.of(updatedFromDb));

        VolunteerAssignment assignment = VolunteerAssignment.builder()
                .id(999L)
                .donationId(101L)
                .volunteerId(55L)
                .volunteerName("Speedy Courier")
                .status("PENDING")
                .build();
        when(volunteerAssignmentService.triggerAutoAllocation(any(FoodDonation.class), eq(ngo)))
                .thenReturn(Optional.of(assignment));

        FoodDonation result = donationService.claimDonationByNgo(donation, 200L, scheduledTime.toString(), "Front desk dock");

        assertNotNull(result);
        assertEquals("VOLUNTEER_ASSIGNED", result.getStatus());
        assertNotNull(result.getVolunteerAssignedAt());
    }

    @Test
    @DisplayName("Tracking authorization with unresolved user ID throws AccessDeniedException")
    void testTrackingAuthorizationWithUnresolvedUserIdCannotAccessTracking() {
        FoodDonation donation = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        assertThrows(org.springframework.security.access.AccessDeniedException.class, () ->
                donationService.getDonationTracking(101L, null, false)
        );
    }

    @Test
    @DisplayName("Volunteer contact info is hidden before assignment is ACCEPTED")
    @SuppressWarnings("unchecked")
    void testVolunteerPhonePrivacyBeforeAcceptance() {
        FoodDonation donation = createSampleDonation(101L, 50L, "VOLUNTEER_ASSIGNED");
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        Volunteer vol = Volunteer.builder()
                .id(300L)
                .userId(300L)
                .fullName("Alex Courier")
                .phone("9876543210")
                .build();
        when(volunteerRepository.findByUserId(300L)).thenReturn(Optional.of(vol));

        VolunteerAssignment assignment = VolunteerAssignment.builder()
                .id(88L)
                .donationId(101L)
                .volunteerUserId(300L)
                .status("PENDING")
                .build();
        when(assignmentRepository.findByDonationId(101L)).thenReturn(List.of(assignment));

        Map<String, Object> tracking = donationService.getDonationTracking(101L, 50L, false);
        Map<String, Object> volunteerInfo = (Map<String, Object>) tracking.get("volunteer");
        assertNotNull(volunteerInfo);
        assertNull(volunteerInfo.get("phone"));
        assertEquals(false, volunteerInfo.get("phoneAvailable"));

        assignment.setStatus("ACCEPTED");
        Map<String, Object> acceptedTracking = donationService.getDonationTracking(101L, 50L, false);
        Map<String, Object> acceptedVolInfo = (Map<String, Object>) acceptedTracking.get("volunteer");
        assertEquals("9876543210", acceptedVolInfo.get("phone"));
        assertEquals(true, acceptedVolInfo.get("phoneAvailable"));
    }

    @Test
    @DisplayName("Pending NGO cannot claim donation and receives AccessDeniedException")
    void testPendingNgoCannotClaimDonation() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        Ngo pendingNgo = Ngo.builder().id(201L).userId(201L).ngoName("Pending NGO").verificationStatus("PENDING").build();
        when(ngoRepository.findByUserId(201L)).thenReturn(Optional.of(pendingNgo));

        String validPickupTime = LocalDateTime.now().plusHours(2).toString();
        org.springframework.security.access.AccessDeniedException ex = assertThrows(
                org.springframework.security.access.AccessDeniedException.class,
                () -> donationService.claimDonationByNgo(donation, 201L, validPickupTime, "Pickup attempt")
        );
        assertTrue(ex.getMessage().contains("Only VERIFIED NGOs are authorized to claim donations"));
        assertTrue(ex.getMessage().contains("PENDING"));
    }

    @Test
    @DisplayName("Suspended NGO cannot claim donation and receives AccessDeniedException")
    void testSuspendedNgoCannotClaimDonation() {
        FoodDonation donation = createSampleDonation(101L, 50L, "CREATED");
        Ngo suspendedNgo = Ngo.builder().id(202L).userId(202L).ngoName("Suspended NGO").verificationStatus("SUSPENDED").build();
        when(ngoRepository.findByUserId(202L)).thenReturn(Optional.of(suspendedNgo));

        String validPickupTime = LocalDateTime.now().plusHours(2).toString();
        org.springframework.security.access.AccessDeniedException ex = assertThrows(
                org.springframework.security.access.AccessDeniedException.class,
                () -> donationService.claimDonationByNgo(donation, 202L, validPickupTime, "Pickup attempt")
        );
        assertTrue(ex.getMessage().contains("Only VERIFIED NGOs are authorized to claim donations"));
        assertTrue(ex.getMessage().contains("SUSPENDED"));
    }

    @Test
    @DisplayName("Unverified NGO viewing claimed donation has location sanitized")
    void testUnverifiedNgoLocationMasked() {
        FoodDonation donation = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        donation.setClaimedNgoId(203L);
        when(donationRepository.findById(101L)).thenReturn(Optional.of(donation));

        Ngo pendingNgo = Ngo.builder().id(203L).userId(203L).ngoName("Pending NGO").verificationStatus("PENDING").build();
        when(ngoRepository.findById(203L)).thenReturn(Optional.of(pendingNgo));

        FoodDonationResponseDTO dto = donationService.getDonationByIdDTO(101L, 203L, false);
        assertTrue(dto.isLocationSanitized());
        assertNull(dto.getLatitude());
        assertNull(dto.getLongitude());
        assertEquals("Guindy, Chennai", dto.getPickupAddress());
    }

    @Test
    @DisplayName("Flagging active deliveries adds ADMIN_REVIEW_FLAGGED tag without cancelling deliveries")
    void testFlagActiveDeliveriesForNgo() {
        FoodDonation active1 = createSampleDonation(101L, 50L, "NGO_ACCEPTED");
        active1.setClaimedNgoId(204L);
        active1.setRoutingNotes("Initial notes");

        FoodDonation active2 = createSampleDonation(102L, 50L, "IN_TRANSIT");
        active2.setClaimedNgoId(204L);
        active2.setRoutingNotes("");

        FoodDonation completed = createSampleDonation(103L, 50L, "COMPLETED");
        completed.setClaimedNgoId(204L);

        when(donationRepository.findByClaimedNgoId(204L)).thenReturn(List.of(active1, active2, completed));

        donationService.flagActiveDeliveriesForNgo(204L, "NGO authorization suspended by admin");

        assertTrue(active1.getRoutingNotes().contains("[ADMIN_REVIEW_FLAGGED: NGO authorization changed (NGO authorization suspended by admin)]"));
        assertTrue(active2.getRoutingNotes().contains("[ADMIN_REVIEW_FLAGGED: NGO authorization changed (NGO authorization suspended by admin)]"));
        assertNull(completed.getRoutingNotes());
    }
}
