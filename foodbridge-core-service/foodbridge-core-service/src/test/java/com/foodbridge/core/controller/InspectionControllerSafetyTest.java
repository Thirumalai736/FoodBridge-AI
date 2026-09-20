package com.foodbridge.core.controller;

import com.foodbridge.core.dto.InspectionDTOs.InspectionReportRequest;
import com.foodbridge.core.dto.InspectionDTOs.InspectionReviewRequest;
import com.foodbridge.core.entity.*;
import com.foodbridge.core.repository.*;
import com.foodbridge.core.service.FoodSafetyEngine;
import com.foodbridge.core.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InspectionControllerSafetyTest {

    @Mock
    private InspectionReportRepository reportRepository;
    @Mock
    private FoodDonationRepository donationRepository;
    @Mock
    private VolunteerRepository volunteerRepository;
    @Mock
    private VolunteerAssignmentRepository assignmentRepository;
    @Mock
    private NgoRepository ngoRepository;
    @Mock
    private NotificationService notificationService;

    private FoodSafetyEngine foodSafetyEngine;
    private InspectionController controller;

    @BeforeEach
    void setUp() {
        foodSafetyEngine = new FoodSafetyEngine();
        controller = new InspectionController(
                reportRepository,
                donationRepository,
                volunteerRepository,
                assignmentRepository,
                ngoRepository,
                foodSafetyEngine,
                notificationService
        );
    }

    @Test
    @DisplayName("1. Unsafe inspection rejects donation and frees volunteer")
    void testUnsafeInspectionRejectsDonation() {
        Long donationId = 101L;
        Long volUserId = 202L;

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                "volunteer1", "n/a", List.of(new SimpleGrantedAuthority("ROLE_VOLUNTEER")));
        auth.setDetails(volUserId);
        SecurityContextHolder.getContext().setAuthentication(auth);

        FoodDonation donation = new FoodDonation();
        donation.setId(donationId);
        donation.setDonorId(500L);
        donation.setStatus("AT_DONOR");
        when(donationRepository.findById(donationId)).thenReturn(Optional.of(donation));

        VolunteerAssignment assignment = new VolunteerAssignment();
        assignment.setDonationId(donationId);
        assignment.setVolunteerUserId(volUserId);
        when(assignmentRepository.findByDonationId(donationId)).thenReturn(List.of(assignment));

        Volunteer volunteer = new Volunteer();
        volunteer.setId(303L);
        volunteer.setUserId(volUserId);
        volunteer.setIsAvailable(false);
        when(volunteerRepository.findByUserId(volUserId)).thenReturn(Optional.of(volunteer));

        when(reportRepository.save(any(InspectionReport.class))).thenAnswer(i -> i.getArgument(0));

        InspectionReportRequest req = new InspectionReportRequest();
        req.setDonationId(donationId);
        req.setFoodAppearance("SPOILED"); // Critical unsafe condition
        req.setPackagingCondition("BROKEN");

        ResponseEntity<?> response = controller.createReport(req, auth);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        // Verify donation was rejected for food safety
        verify(donationRepository).save(argThat(d -> "REJECTED_FOOD_SAFETY".equals(d.getStatus())));
        // Verify volunteer reservation was released
        verify(volunteerRepository).save(argThat(v -> Boolean.TRUE.equals(v.getIsAvailable())));
    }

    @Test
    @DisplayName("2. Non-assigned volunteer cannot submit inspection report (403 Forbidden)")
    void testNonAssignedVolunteerForbidden() {
        Long donationId = 102L;
        Long intruderUserId = 999L;

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                "intruder", "n/a", List.of(new SimpleGrantedAuthority("ROLE_VOLUNTEER")));
        auth.setDetails(intruderUserId);
        SecurityContextHolder.getContext().setAuthentication(auth);

        FoodDonation donation = new FoodDonation();
        donation.setId(donationId);
        when(donationRepository.findById(donationId)).thenReturn(Optional.of(donation));

        VolunteerAssignment legitimateAssignment = new VolunteerAssignment();
        legitimateAssignment.setDonationId(donationId);
        legitimateAssignment.setVolunteerUserId(202L); // Different volunteer
        when(assignmentRepository.findByDonationId(donationId)).thenReturn(List.of(legitimateAssignment));

        InspectionReportRequest req = new InspectionReportRequest();
        req.setDonationId(donationId);

        ResponseEntity<?> response = controller.createReport(req, auth);
        assertEquals(HttpStatus.FORBIDDEN, response.getStatusCode());
        verify(reportRepository, never()).save(any());
    }

    @Test
    @DisplayName("3. Admin can review and approve a report requiring review")
    void testAdminReviewApproval() {
        Long reportId = 555L;
        Long donationId = 103L;
        Long adminId = 1L;

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                "admin", "n/a", List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        auth.setDetails(adminId);
        SecurityContextHolder.getContext().setAuthentication(auth);

        InspectionReport report = new InspectionReport();
        report.setId(reportId);
        report.setDonationId(donationId);
        report.setVerificationStatus("REQUIRES_REVIEW");
        report.setRequiresReview(true);
        when(reportRepository.findById(reportId)).thenReturn(Optional.of(report));

        FoodDonation donation = new FoodDonation();
        donation.setId(donationId);
        donation.setStatus("SAFETY_REVIEW_PENDING");
        when(donationRepository.findById(donationId)).thenReturn(Optional.of(donation));
        when(reportRepository.save(any(InspectionReport.class))).thenAnswer(i -> i.getArgument(0));

        InspectionReviewRequest reviewReq = new InspectionReviewRequest("APPROVED", "Verified sensory criteria manually.");

        ResponseEntity<?> response = controller.reviewInspection(reportId, reviewReq, auth);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        assertEquals("SAFE", report.getVerificationStatus());
        assertFalse(report.getRequiresReview());
        assertEquals("AT_DONOR", donation.getStatus());
        verify(donationRepository).save(donation);
    }
}