package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.repository.DeliveryTrackingRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerAssignmentRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class VolunteerServiceTest {

    @Mock
    private VolunteerAssignmentRepository assignmentRepository;

    @Mock
    private VolunteerAssignmentService assignmentService;

    @Mock
    private NgoRepository ngoRepository;

    @Mock
    private VolunteerRepository volunteerRepository;

    @Mock
    private DeliveryTrackingRepository deliveryTrackingRepository;

    @Mock
    private AuthServiceClient authServiceClient;

    private VolunteerService volunteerService;

    @BeforeEach
    void setUp() {
        volunteerService = new VolunteerService(
                assignmentRepository,
                assignmentService,
                ngoRepository,
                volunteerRepository,
                deliveryTrackingRepository,
                authServiceClient
        );
    }

    @Test
    void toggleAvailability_missingPhone_throwsBadRequest() {
        Volunteer vol = Volunteer.builder()
                .id(10L)
                .userId(10L)
                .latitude(12.97)
                .longitude(77.59)
                .phone("")
                .isAvailable(false)
                .build();

        when(volunteerRepository.findByUserId(10L)).thenReturn(Optional.of(vol));

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                volunteerService.toggleAvailability(10L, true)
        );
        assertTrue(ex.getMessage().contains("Contact phone number is required"));
    }

    @Test
    void toggleAvailability_missingCoordinates_throwsBadRequest() {
        Volunteer vol = Volunteer.builder()
                .id(10L)
                .userId(10L)
                .latitude(null)
                .longitude(null)
                .phone("+919876543210")
                .isAvailable(false)
                .build();

        when(volunteerRepository.findByUserId(10L)).thenReturn(Optional.of(vol));

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                volunteerService.toggleAvailability(10L, true)
        );
        assertTrue(ex.getMessage().contains("Location coordinates must be set"));
    }

    @Test
    void toggleAvailability_activeDelivery_throwsBadRequest() {
        Volunteer vol = Volunteer.builder()
                .id(10L)
                .userId(10L)
                .latitude(12.97)
                .longitude(77.59)
                .phone("+919876543210")
                .isAvailable(false)
                .build();

        VolunteerAssignment active = VolunteerAssignment.builder()
                .id(100L)
                .status("ACCEPTED")
                .volunteerUserId(10L)
                .build();

        when(volunteerRepository.findByUserId(10L)).thenReturn(Optional.of(vol));
        when(assignmentRepository.findByVolunteerUserId(10L)).thenReturn(List.of(active));

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                volunteerService.toggleAvailability(10L, true)
        );
        assertTrue(ex.getMessage().contains("Cannot enable availability while an active delivery is in progress"));
    }

    @Test
    void toggleAvailability_validProfile_succeeds() {
        Volunteer vol = Volunteer.builder()
                .id(10L)
                .userId(10L)
                .latitude(12.97)
                .longitude(77.59)
                .phone("+919876543210")
                .isAvailable(false)
                .build();

        when(volunteerRepository.findByUserId(10L)).thenReturn(Optional.of(vol));
        when(assignmentRepository.findByVolunteerUserId(10L)).thenReturn(List.of());
        when(volunteerRepository.save(any(Volunteer.class))).thenAnswer(i -> i.getArgument(0));

        Volunteer updated = volunteerService.toggleAvailability(10L, true);
        assertNotNull(updated);
        assertTrue(updated.getIsAvailable());
    }

    @Test
    void getAvailableVolunteersSanitized_returnsOnlyNonSensitiveFields() {
        Volunteer vol = Volunteer.builder()
                .id(10L)
                .userId(10L)
                .fullName("Jane Doe")
                .phone("+919876543210")
                .email("jane@example.com")
                .vehicleType("Electric Scooter")
                .vehicleNumber("KA-01-AB-1234")
                .latitude(12.97)
                .longitude(77.59)
                .isAvailable(true)
                .trustScore(98.5)
                .build();

        when(volunteerRepository.findByIsAvailableTrue()).thenReturn(List.of(vol));

        List<java.util.Map<String, Object>> result = volunteerService.getAvailableVolunteersSanitized();
        assertNotNull(result);
        assertEquals(1, result.size());

        java.util.Map<String, Object> map = result.get(0);
        assertEquals(10L, map.get("id"));
        assertEquals("Jane Doe", map.get("name"));
        assertEquals("Electric Scooter", map.get("vehicleType"));
        assertEquals(true, map.get("isAvailable"));
        assertEquals(98.5, map.get("trustScore"));

        // Verify sensitive fields are strictly excluded
        assertNull(map.get("phone"));
        assertNull(map.get("email"));
        assertNull(map.get("vehicleNumber"));
        assertNull(map.get("latitude"));
        assertNull(map.get("longitude"));
    }

    @Test
    void getMyOffers_returnsValidOffers() {
        VolunteerAssignment pending = VolunteerAssignment.builder()
                .id(101L)
                .donationId(201L)
                .volunteerUserId(10L)
                .status("PENDING")
                .foodName("Biryani")
                .donorName("Donor Host")
                .donorAddress("123 Street")
                .ngoName("Good NGO")
                .ngoAddress("456 Avenue")
                .distanceKm(3.5)
                .eta("15 mins")
                .expiresAt(java.time.LocalDateTime.now().plusMinutes(5))
                .build();

        when(assignmentRepository.findByVolunteerUserIdAndStatusIn(eq(10L), anyList()))
                .thenReturn(List.of(pending));
        when(assignmentRepository.findByVolunteerIdAndStatusIn(eq(10L), anyList()))
                .thenReturn(List.of());

        List<com.foodbridge.core.dto.VolunteerOfferDTO> offers = volunteerService.getMyOffers(10L);
        assertNotNull(offers);
        assertEquals(1, offers.size());
        com.foodbridge.core.dto.VolunteerOfferDTO dto = offers.get(0);
        assertEquals("101", dto.getAssignmentId());
        assertEquals("201", dto.getDonationId());
        assertEquals("Biryani", dto.getFoodName());
        assertEquals("PENDING", dto.getStatus());
        assertEquals(3.5, dto.getDistanceKm());
    }

    @Test
    void getMyOffers_autoExpiresStaleOffer() {
        VolunteerAssignment expired = VolunteerAssignment.builder()
                .id(102L)
                .donationId(202L)
                .volunteerUserId(10L)
                .status("PENDING")
                .expiresAt(java.time.LocalDateTime.now().minusMinutes(2))
                .build();

        when(assignmentRepository.findByVolunteerUserIdAndStatusIn(eq(10L), anyList()))
                .thenReturn(List.of(expired));
        when(assignmentRepository.findByVolunteerIdAndStatusIn(eq(10L), anyList()))
                .thenReturn(List.of());

        List<com.foodbridge.core.dto.VolunteerOfferDTO> offers = volunteerService.getMyOffers(10L);
        assertNotNull(offers);
        assertTrue(offers.isEmpty());
        assertEquals("EXPIRED", expired.getStatus());
        verify(assignmentRepository).save(expired);
    }
}
