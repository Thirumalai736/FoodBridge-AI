package com.foodbridge.core.controller;

import com.foodbridge.core.dto.InspectionDTOs.*;
import com.foodbridge.core.entity.*;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.*;
import com.foodbridge.core.service.FoodSafetyEngine;
import com.foodbridge.core.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class InspectionController {

    private static final Logger log = LoggerFactory.getLogger(InspectionController.class);

    private final InspectionReportRepository reportRepository;
    private final FoodDonationRepository donationRepository;
    private final VolunteerRepository volunteerRepository;
    private final VolunteerAssignmentRepository assignmentRepository;
    private final NgoRepository ngoRepository;
    private final FoodSafetyEngine foodSafetyEngine;
    private final NotificationService notificationService;

    public InspectionController(InspectionReportRepository reportRepository,
                                FoodDonationRepository donationRepository,
                                VolunteerRepository volunteerRepository,
                                VolunteerAssignmentRepository assignmentRepository,
                                NgoRepository ngoRepository,
                                FoodSafetyEngine foodSafetyEngine,
                                NotificationService notificationService) {
        this.reportRepository = reportRepository;
        this.donationRepository = donationRepository;
        this.volunteerRepository = volunteerRepository;
        this.assignmentRepository = assignmentRepository;
        this.ngoRepository = ngoRepository;
        this.foodSafetyEngine = foodSafetyEngine;
        this.notificationService = notificationService;
    }

    private Long getAuthUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Number num) {
                return num.longValue();
            }
        } catch (Exception e) {
            log.debug("Could not resolve auth user ID from security context: {}", e.getMessage());
        }
        return null;
    }

    private boolean hasRole(Authentication auth, String role) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_" + role) || a.getAuthority().equalsIgnoreCase(role));
    }

    @GetMapping({"/inspections", "/safeties"})
    public ResponseEntity<?> getAllReports(
            @RequestParam(required = false) Long donationId,
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long userId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");

        if (donationId != null) {
            FoodDonation donation = donationRepository.findById(donationId).orElse(null);
            if (donation != null && !isAdmin) {
                boolean isOwner = userId != null && userId.equals(donation.getDonorId());
                boolean isClaimedNgo = false;
                if (donation.getClaimedNgoId() != null && userId != null) {
                    Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                    if (ngo != null && userId.equals(ngo.getUserId())) isClaimedNgo = true;
                    if (userId.equals(donation.getClaimedNgoId())) isClaimedNgo = true;
                }
                List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
                boolean isAssignedVol = assignments.stream().anyMatch(a -> userId != null && (userId.equals(a.getVolunteerUserId()) || userId.equals(a.getVolunteerId())));

                if (!isOwner && !isClaimedNgo && !isAssignedVol) {
                    return ResponseEntity.status(403).body(Map.of("message", "Forbidden: You are not authorized to view inspection reports for this donation"));
                }
            }
            List<InspectionReportResponse> reports = reportRepository.findByDonationId(donationId).stream()
                    .map(this::mapToResponse)
                    .collect(Collectors.toList());
            return ResponseEntity.ok(reports);
        }

        if (!isAdmin) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only ADMIN can view global inspection reports"));
        }

        List<InspectionReportResponse> reports = reportRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(reports);
    }

    @PostMapping({"/inspections", "/safeties"})
    public ResponseEntity<?> createReport(@RequestBody InspectionReportRequest request, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN role can submit inspection reports"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        if (request == null || request.getDonationId() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Donation ID is required"));
        }

        Long donationId = request.getDonationId();
        FoodDonation donation = donationRepository.findById(donationId)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found: " + donationId));

        boolean isAdmin = hasRole(authentication, "ADMIN");
        List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
        if (!isAdmin) {
            boolean isAssigned = assignments.stream().anyMatch(a -> {
                boolean matchesUser = userId.equals(a.getVolunteerUserId()) || userId.equals(a.getVolunteerId());
                if (!matchesUser) return false;
                String st = a.getStatus();
                return st == null || (!"REJECTED".equalsIgnoreCase(st) && !"EXPIRED".equalsIgnoreCase(st) && !"CANCELLED".equalsIgnoreCase(st));
            });
            if (!isAssigned) {
                return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Authenticated volunteer is not actively assigned to this donation"));
            }
        }

        Volunteer volunteer = volunteerRepository.findByUserId(userId)
                .orElseGet(() -> volunteerRepository.findById(userId).orElse(null));

        Long volId = volunteer != null ? volunteer.getId() : userId;
        String volName = volunteer != null ? volunteer.getFullName() : authentication.getName();

        LocalDateTime expiryTime = (donation.getCreatedAt() != null && donation.getExpiryHours() != null)
                ? donation.getCreatedAt().plusHours(donation.getExpiryHours()) : null;

        // Perform transparent, honest rule-based food safety evaluation
        FoodSafetyEngine.SafetyAssessmentResult assessment = foodSafetyEngine.evaluate(
                request.getPackagingCondition(),
                request.getTemperatureCondition(),
                request.getPackagingType(),
                request.getFoodAppearance(),
                request.getSmellCondition(),
                request.getContaminationIndicators(),
                expiryTime
        );

        String verificationStatus = assessment.getStatus();
        String overallStatus = FoodSafetyEngine.STATUS_SAFE.equals(verificationStatus) ? "PASSED"
                : (FoodSafetyEngine.STATUS_UNSAFE.equals(verificationStatus) ? "FAILED" : "PENDING_REVIEW");

        InspectionReport report = InspectionReport.builder()
                .id(com.foodbridge.core.util.IdGenerator.nextId())
                .donationId(donation.getId())
                .pickupId(request.getPickupId() != null ? request.getPickupId() : donation.getId())
                .volunteerId(volId)
                .volunteerName(volName)
                .foodName(donation.getFoodName())
                .foodQuantityKg(donation.getQuantityKg())
                .foodCategory(donation.getCategory())
                .packagingCondition(request.getPackagingCondition() != null ? request.getPackagingCondition() : "EXCELLENT")
                .temperatureCondition(request.getTemperatureCondition() != null ? request.getTemperatureCondition() : "WARM")
                .packagingType(request.getPackagingType() != null ? request.getPackagingType() : "PROPER")
                .foodAppearance(request.getFoodAppearance() != null ? request.getFoodAppearance() : "FRESH")
                .smellCondition(request.getSmellCondition())
                .contaminationIndicators(request.getContaminationIndicators())
                .foodCondition(request.getFoodCondition())
                .remarks(request.getRemarks())
                .imageUrl(request.getImageUrl() != null ? request.getImageUrl() : donation.getImageUrl())
                .aiFreshnessScore(assessment.getScore())
                .verificationStatus(verificationStatus)
                .overallStatus(overallStatus)
                .safetyAssessmentType(assessment.getAssessmentType())
                .safetyReasons(assessment.getReasons())
                .requiresReview(FoodSafetyEngine.STATUS_REQUIRES_REVIEW.equals(verificationStatus))
                .inspectedAt(LocalDateTime.now())
                .build();

        InspectionReport saved = reportRepository.save(report);

        // Update donation freshness & safety scores
        donation.setFreshnessScore((double) assessment.getScore());
        donation.setSafetyScore((double) assessment.getScore());

        // Handle unsafe or review-pending conditions strictly
        if (FoodSafetyEngine.STATUS_UNSAFE.equals(verificationStatus)) {
            donation.setStatus("REJECTED_FOOD_SAFETY");
            donationRepository.save(donation);

            // Cancel active assignments for this donation
            assignments.stream()
                    .filter(a -> "ACCEPTED".equalsIgnoreCase(a.getStatus()) || "PENDING".equalsIgnoreCase(a.getStatus()))
                    .forEach(a -> {
                        a.setStatus("CANCELLED");
                        assignmentRepository.save(a);
                    });

            // Free volunteer from assignment so they can accept safe runs
            if (volunteer != null) {
                volunteer.setIsAvailable(true);
                volunteerRepository.save(volunteer);
            }

            // Notify donor & NGO
            if (donation.getDonorId() != null) {
                notificationService.sendNotification(
                        donation.getDonorId(),
                        "DONOR",
                        "Food Safety Inspection Alert ⚠️",
                        "Donation was marked UNSAFE during volunteer inspection and cannot be distributed.",
                        "FOOD_SAFETY_REJECTED",
                        donation.getId()
                );
            }
            if (donation.getClaimedNgoId() != null) {
                ngoRepository.findById(donation.getClaimedNgoId()).ifPresent(ngo -> {
                    if (ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Food Safety Inspection Alert ⚠️",
                                "Donation #" + donation.getId() + " failed safety inspection. Distribution halted.",
                                "FOOD_SAFETY_REJECTED",
                                donation.getId()
                        );
                    }
                });
            }
        } else if (FoodSafetyEngine.STATUS_REQUIRES_REVIEW.equals(verificationStatus)) {
            donation.setStatus("SAFETY_REVIEW_PENDING");
            donationRepository.save(donation);
        } else {
            donationRepository.save(donation);
        }

        return ResponseEntity.ok(mapToResponse(saved));
    }

    @PostMapping("/inspections/{id}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> reviewInspection(
            @PathVariable Long id,
            @RequestBody InspectionReviewRequest reviewRequest,
            Authentication authentication) {

        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        InspectionReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inspection report not found with id: " + id));

        Long adminUserId = getAuthUserId();
        String decision = reviewRequest != null && reviewRequest.getReviewDecision() != null
                ? reviewRequest.getReviewDecision().trim().toUpperCase() : "REJECTED";

        FoodDonation donation = donationRepository.findById(report.getDonationId()).orElse(null);

        report.setReviewedByAdminId(adminUserId);
        report.setAdminReviewRemarks(reviewRequest != null ? reviewRequest.getRemarks() : null);
        report.setAdminReviewedAt(LocalDateTime.now());

        if ("APPROVED".equals(decision) || "SAFE".equals(decision)) {
            report.setVerificationStatus(FoodSafetyEngine.STATUS_SAFE);
            report.setOverallStatus("PASSED");
            report.setRequiresReview(false);

            if (donation != null) {
                donation.setStatus("AT_DONOR");
                donationRepository.save(donation);
            }
        } else {
            report.setVerificationStatus(FoodSafetyEngine.STATUS_UNSAFE);
            report.setOverallStatus("FAILED");
            report.setRequiresReview(false);

            if (donation != null) {
                donation.setStatus("REJECTED_FOOD_SAFETY");
                donationRepository.save(donation);
            }
            if (report.getVolunteerId() != null) {
                volunteerRepository.findById(report.getVolunteerId()).ifPresent(v -> {
                    v.setIsAvailable(true);
                    volunteerRepository.save(v);
                });
            }
        }

        InspectionReport saved = reportRepository.save(report);
        return ResponseEntity.ok(mapToResponse(saved));
    }

    private InspectionReportResponse mapToResponse(InspectionReport r) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        return InspectionReportResponse.builder()
                .id(r.getId())
                .donationId(r.getDonationId())
                .pickupId(r.getPickupId())
                .volunteerId(r.getVolunteerId())
                .volunteerName(r.getVolunteerName())
                .foodName(r.getFoodName())
                .foodQuantityKg(r.getFoodQuantityKg())
                .foodCategory(r.getFoodCategory())
                .packagingCondition(r.getPackagingCondition())
                .temperatureCondition(r.getTemperatureCondition())
                .packagingType(r.getPackagingType())
                .foodAppearance(r.getFoodAppearance())
                .smellCondition(r.getSmellCondition())
                .contaminationIndicators(r.getContaminationIndicators())
                .foodCondition(r.getFoodCondition())
                .remarks(r.getRemarks())
                .imageUrl(r.getImageUrl())
                .aiFreshnessScore(r.getAiFreshnessScore())
                .verificationStatus(r.getVerificationStatus())
                .overallStatus(r.getOverallStatus())
                .safetyAssessmentType(r.getSafetyAssessmentType())
                .safetyReasons(r.getSafetyReasons())
                .requiresReview(r.getRequiresReview())
                .reviewedByAdminId(r.getReviewedByAdminId())
                .adminReviewRemarks(r.getAdminReviewRemarks())
                .adminReviewedAt(r.getAdminReviewedAt() != null ? r.getAdminReviewedAt().format(formatter) : null)
                .inspectedAt(r.getInspectedAt() != null ? r.getInspectedAt().format(formatter) : null)
                .build();
    }
}