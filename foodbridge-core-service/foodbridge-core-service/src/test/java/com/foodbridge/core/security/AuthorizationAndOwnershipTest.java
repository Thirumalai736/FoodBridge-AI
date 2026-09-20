package com.foodbridge.core.security;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.controller.AnalyticsController;
import com.foodbridge.core.controller.DonationController;
import com.foodbridge.core.controller.InspectionController;
import com.foodbridge.core.dto.AdminDTOs.AnalyticsSummaryDTO;
import com.foodbridge.core.entity.*;
import com.foodbridge.core.repository.*;
import com.foodbridge.core.service.AdminService;
import com.foodbridge.core.service.DonationService;
import com.foodbridge.core.service.VolunteerAssignmentService;
import com.foodbridge.core.service.VolunteerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class AuthorizationAndOwnershipTest {

    private FoodDonationRepository donationRepository;
    private VolunteerAssignmentRepository assignmentRepository;
    private NgoRepository ngoRepository;
    private VolunteerRepository volunteerRepository;
    private DeliveryTrackingRepository deliveryTrackingRepository;
    private InspectionReportRepository inspectionReportRepository;
    private AuthServiceClient authServiceClient;
    private AdminService adminService;

    private DonationService donationService;
    private DonationController donationController;
    private VolunteerAssignmentService volunteerAssignmentService;
    private VolunteerService volunteerService;
    private InspectionController inspectionController;
    private AnalyticsController analyticsController;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.clearContext();

        donationRepository = mock(FoodDonationRepository.class);
        assignmentRepository = mock(VolunteerAssignmentRepository.class);
        ngoRepository = mock(NgoRepository.class);
        volunteerRepository = mock(VolunteerRepository.class);
        deliveryTrackingRepository = mock(DeliveryTrackingRepository.class);
        inspectionReportRepository = mock(InspectionReportRepository.class);
        authServiceClient = mock(AuthServiceClient.class);
        adminService = mock(AdminService.class);

        donationService = mock(DonationService.class);
        donationController = new DonationController(donationService);

        volunteerAssignmentService = mock(VolunteerAssignmentService.class);
        volunteerService = new VolunteerService(
                assignmentRepository,
                volunteerAssignmentService,
                ngoRepository,
                volunteerRepository,
                deliveryTrackingRepository,
                authServiceClient
        );

        inspectionController = new InspectionController(
                inspectionReportRepository,
                donationRepository,
                volunteerRepository,
                assignmentRepository,
                ngoRepository,
                new com.foodbridge.core.service.FoodSafetyEngine(),
                mock(com.foodbridge.core.service.NotificationService.class)
        );

        analyticsController = new AnalyticsController(adminService);
    }

    private void authenticate(String username, Long userId, String role) {
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                username, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
        auth.setDetails(userId);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("1. Donor cannot manage or cancel another donor's donation (returns 403)")
    void testDonorCannotManageOtherDonorDonation() {
        authenticate("donor1@test.com", 101L, "DONOR");

        FoodDonation otherDonation = new FoodDonation();
        otherDonation.setId(500L);
        otherDonation.setDonorId(999L); // different donor
        otherDonation.setStatus("CREATED");

        when(donationService.getDonationById(500L)).thenReturn(otherDonation);

        ResponseEntity<?> response = donationController.updateStatus(
                500L,
                Map.of("status", "CANCELLED"),
                SecurityContextHolder.getContext().getAuthentication()
        );

        assertEquals(403, response.getStatusCode().value());
        assertTrue(response.getBody().toString().contains("Donors can only manage their own donations"));
    }

    @Test
    @DisplayName("2. Donor cannot change donation status to non-CANCELLED state (returns 403)")
    void testDonorCannotPerformNonCancelStatus() {
        authenticate("donor1@test.com", 101L, "DONOR");

        FoodDonation myDonation = new FoodDonation();
        myDonation.setId(501L);
        myDonation.setDonorId(101L);
        myDonation.setStatus("CREATED");

        when(donationService.getDonationById(501L)).thenReturn(myDonation);

        ResponseEntity<?> response = donationController.updateStatus(
                501L,
                Map.of("status", "DELIVERED"),
                SecurityContextHolder.getContext().getAuthentication()
        );

        assertEquals(403, response.getStatusCode().value());
        assertTrue(response.getBody().toString().contains("DONOR can only cancel"));
    }

    @Test
    @DisplayName("3. Volunteer cannot update location for an assignment they do not own (AccessDeniedException 403)")
    void testVolunteerCannotUpdateOtherAssignmentLocation() {
        VolunteerAssignment assignment = new VolunteerAssignment();
        assignment.setId(700L);
        assignment.setVolunteerUserId(888L); // owned by 888

        when(assignmentRepository.findById(700L)).thenReturn(Optional.of(assignment));

        // Caller is volunteer 777
        assertThrows(AccessDeniedException.class, () -> {
            volunteerService.updateLocation(700L, 12.9, 77.5, "IN_TRANSIT", 20.0, 5.0, "15 mins", 777L);
        });
    }

    @Test
    @DisplayName("4. Tracking visibility restricted: non-participant gets 403 AccessDeniedException")
    void testTrackingForbiddenForNonParticipant() {
        FoodDonation donation = new FoodDonation();
        donation.setId(600L);
        donation.setDonorId(101L);
        donation.setClaimedNgoId(201L);
        donation.setStatus("IN_TRANSIT");

        // Use real DonationService methods for tracking test
        DonationService realDonationService = new DonationService(
                donationRepository,
                ngoRepository,
                volunteerAssignmentService,
                mock(com.foodbridge.core.service.NotificationService.class),
                deliveryTrackingRepository,
                assignmentRepository,
                volunteerRepository,
                authServiceClient,
                mock(org.springframework.data.mongodb.core.MongoTemplate.class)
        );

        when(donationRepository.findById(600L)).thenReturn(Optional.of(donation));
        when(assignmentRepository.findByDonationId(600L)).thenReturn(List.of());

        // Unauthorized user 999
        assertThrows(AccessDeniedException.class, () -> {
            realDonationService.getDonationTracking(600L, 999L, false);
        });
    }

    @Test
    @DisplayName("5. Global inspection report list rejects non-admin with 403 Forbidden")
    void testGlobalInspectionRequiresAdmin() {
        authenticate("donor@test.com", 101L, "DONOR");

        ResponseEntity<?> response = inspectionController.getAllReports(
                null,
                SecurityContextHolder.getContext().getAuthentication()
        );

        assertEquals(403, response.getStatusCode().value());
        assertTrue(response.getBody().toString().contains("Only ADMIN can view global inspection reports"));
    }

    @Test
    @DisplayName("6. Public available donations address sanitization masks private street details")
    void testAddressSanitization() {
        String privateAddress = "Flat 402, Sunshine Heights, 12th Cross Road, Indiranagar, Bangalore";
        String sanitized = DonationService.sanitizeAddress(privateAddress);

        assertFalse(sanitized.contains("Flat 402"));
        assertFalse(sanitized.contains("Sunshine Heights"));
        assertTrue(sanitized.contains("Indiranagar"));
        assertTrue(sanitized.contains("Bangalore"));
    }
}
