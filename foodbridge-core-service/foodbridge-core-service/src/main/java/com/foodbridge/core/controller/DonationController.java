package com.foodbridge.core.controller;

import com.foodbridge.core.dto.FoodDonationResponseDTO;
import com.foodbridge.core.dto.FoodSafetyDTOs;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.service.DonationService;
import com.foodbridge.core.service.FoodSafetyAssessmentService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private static final Logger log = LoggerFactory.getLogger(DonationController.class);

    private final DonationService donationService;
    private final FoodSafetyAssessmentService foodSafetyAssessmentService;

    public DonationController(DonationService donationService) {
        this(donationService, new FoodSafetyAssessmentService());
    }

    @Autowired
    public DonationController(DonationService donationService, FoodSafetyAssessmentService foodSafetyAssessmentService) {
        this.donationService = donationService;
        this.foodSafetyAssessmentService = foodSafetyAssessmentService;
    }

    private Long getAuthUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Number num) {
                return num.longValue();
            }
        } catch (Exception e) {
            log.debug("Could not resolve auth user ID: {}", e.getMessage());
        }
        return null;
    }

    private boolean hasRole(Authentication auth, String role) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_" + role) || a.getAuthority().equalsIgnoreCase(role));
    }

    @GetMapping
    public ResponseEntity<List<FoodDonationResponseDTO>> getAllDonations(Authentication authentication) {
        Long authUserId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.getAllDonationsDTO(authUserId, isAdmin));
    }

    @GetMapping("/available")
    public ResponseEntity<List<FoodDonationResponseDTO>> getAvailableDonations(Authentication authentication) {
        Long authUserId = getAuthUserId();
        return ResponseEntity.ok(donationService.getAvailableDonationsSanitizedDTO(authUserId));
    }

    @GetMapping("/donor/{donorId}")
    public ResponseEntity<?> getDonationsByDonor(@PathVariable Long donorId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long authUserId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        if (!isAdmin && (authUserId == null || !authUserId.equals(donorId))) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot access another donor's donation history"));
        }
        return ResponseEntity.ok(donationService.getDonationsByDonorDTO(donorId, authUserId, isAdmin));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoodDonationResponseDTO> getDonationById(@PathVariable Long id, Authentication authentication) {
        Long authUserId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.getDonationByIdDTO(id, authUserId, isAdmin));
    }

    @PostMapping({"", "/", "/create"})
    public ResponseEntity<?> createDonation(@RequestBody FoodDonation donation, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "DONOR") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only DONOR role can create food donations"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized: User identity missing"));
        }
        donation.setDonorId(userId);

        if (donation == null ||
            donation.getFoodName() == null || donation.getFoodName().trim().isEmpty() ||
            donation.getCategory() == null || donation.getCategory().trim().isEmpty() ||
            donation.getFoodType() == null || donation.getFoodType().trim().isEmpty() ||
            donation.getMealType() == null || donation.getMealType().trim().isEmpty() ||
            donation.getPackagingType() == null || donation.getPackagingType().trim().isEmpty() ||
            donation.getFoodCondition() == null || donation.getFoodCondition().trim().isEmpty() ||
            donation.getQuantityKg() == null || donation.getQuantityKg() <= 0 ||
            donation.getUnit() == null || donation.getUnit().trim().isEmpty() ||
            donation.getPreparedTime() == null || donation.getPreparedTime().trim().isEmpty() ||
            donation.getStorageCondition() == null || donation.getStorageCondition().trim().isEmpty() ||
            donation.getPickupAddress() == null || donation.getPickupAddress().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Validation failed: Required food donation parameters missing or invalid."));
        }

        if (donation.getLatitude() == null || donation.getLongitude() == null ||
            donation.getLatitude() < -90.0 || donation.getLatitude() > 90.0 ||
            donation.getLongitude() < -180.0 || donation.getLongitude() > 180.0 ||
            (Math.abs(donation.getLatitude()) < 0.0001 && Math.abs(donation.getLongitude()) < 0.0001)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Validation failed: Latitude must be between -90 and 90, Longitude between -180 and 180, and non-zero."));
        }

        FoodDonation created = donationService.createDonation(donation);
        return ResponseEntity.ok(FoodDonationResponseDTO.fromEntity(created, true));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        String status = body != null && body.containsKey("status") ? String.valueOf(body.get("status")) : null;
        Long userId = getAuthUserId();
        String remarks = body != null && body.containsKey("remarks") ? String.valueOf(body.get("remarks")) : null;
        String scheduledPickupTime = body != null && body.containsKey("scheduledPickupTime") ? String.valueOf(body.get("scheduledPickupTime")) : null;
        String routingNotes = body != null && body.containsKey("routingNotes") ? String.valueOf(body.get("routingNotes")) : remarks;

        if (status != null) {
            String targetStatus = status.toUpperCase();
            if (hasRole(authentication, "DONOR") && !hasRole(authentication, "ADMIN")) {
                FoodDonation current = donationService.getDonationById(id);
                if (!userId.equals(current.getDonorId())) {
                    return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Donors can only manage their own donations"));
                }
                if (!"CANCELLED".equals(targetStatus)) {
                    return ResponseEntity.status(403).body(Map.of("message", "Forbidden: DONOR can only cancel donations"));
                }
            }
            if ("NGO_ACCEPTED".equals(targetStatus) && !hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
                return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN can claim/accept donations"));
            }
            if (Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO").contains(targetStatus) && !hasRole(authentication, "VOLUNTEER") && !hasRole(authentication, "ADMIN")) {
                return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN can update transport states"));
            }
            if (Set.of("DELIVERED", "COMPLETED").contains(targetStatus) && !hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
                return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN can confirm delivery/completion"));
            }
        }
        FoodDonation updated = donationService.updateStatus(id, status, userId, remarks, scheduledPickupTime, routingNotes);
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.toDTO(updated, userId, isAdmin));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatusPut(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        return updateStatus(id, body, authentication);
    }

    @PostMapping("/{id}/status")
    public ResponseEntity<?> updateStatusPost(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        return updateStatus(id, body, authentication);
    }

    @PostMapping("/{id}/claim")
    public ResponseEntity<?> claimDonation(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN role can claim donations"));
        }
        Long userId = getAuthUserId();
        String remarks = body != null && body.containsKey("remarks") ? String.valueOf(body.get("remarks")) : "NGO Claim";
        String scheduledPickupTime = body != null && body.containsKey("scheduledPickupTime") ? String.valueOf(body.get("scheduledPickupTime")) : null;
        String routingNotes = body != null && body.containsKey("routingNotes") ? String.valueOf(body.get("routingNotes")) : remarks;

        if (scheduledPickupTime == null || scheduledPickupTime.trim().isEmpty()) {
            scheduledPickupTime = java.time.LocalDateTime.now().plusHours(1).toString();
        }

        FoodDonation donation = donationService.getDonationById(id);
        FoodDonation claimed = donationService.claimDonationByNgo(donation, userId, scheduledPickupTime, routingNotes);
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.toDTO(claimed, userId, isAdmin));
    }

    @GetMapping("/{id}/tracking")
    public ResponseEntity<?> getDonationTracking(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long authUserId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.getDonationTracking(id, authUserId, isAdmin));
    }

    @PostMapping({"/assess-safety", "/analyze-ai"})
    public ResponseEntity<?> assessSafety(@RequestBody FoodSafetyDTOs.FoodSafetyAssessmentRequest request, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        FoodSafetyDTOs.FoodSafetyAssessmentResponse response = foodSafetyAssessmentService.assessSafety(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/reject-offer")
    public ResponseEntity<?> rejectOffer(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN role can reject donation offers"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized: User identity missing"));
        }
        try {
            return ResponseEntity.ok(donationService.rejectNgoOffer(id, userId));
        } catch (com.foodbridge.core.exception.BadRequestException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (com.foodbridge.core.exception.ResourceNotFoundException e) {
            return ResponseEntity.status(404).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/{id}/available-volunteers")
    public ResponseEntity<?> getAvailableVolunteers(@PathVariable Long id, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN role can view available volunteers"));
        }
        Long userId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.getAvailableVolunteers(id, userId, isAdmin));
    }

    @PostMapping("/{id}/assign-volunteer/{volunteerId}")
    public ResponseEntity<?> assignVolunteer(@PathVariable Long id, @PathVariable Long volunteerId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "NGO") && !hasRole(authentication, "ADMIN")) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only NGO or ADMIN role can assign a volunteer"));
        }
        Long userId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        FoodDonation updated = donationService.assignVolunteer(id, volunteerId, userId, isAdmin);
        return ResponseEntity.ok(donationService.toDTO(updated, userId, isAdmin));
    }
}

