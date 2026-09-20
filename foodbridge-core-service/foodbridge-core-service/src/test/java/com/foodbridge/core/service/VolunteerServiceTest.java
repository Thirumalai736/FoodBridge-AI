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
}
