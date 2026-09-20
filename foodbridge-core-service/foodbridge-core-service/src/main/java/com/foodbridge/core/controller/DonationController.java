package com.foodbridge.core.controller;

import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.service.DonationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    public DonationController(DonationService donationService) {
        this.donationService = donationService;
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
    public ResponseEntity<List<FoodDonation>> getAllDonations(Authentication authentication) {
        Long authUserId = getAuthUserId();
        boolean isAdmin = hasRole(authentication, "ADMIN");
        return ResponseEntity.ok(donationService.getAllDonations(authUserId, isAdmin));
    }

    @GetMapping("/available")
    public ResponseEntity<List<FoodDonation>> getAvailableDonations() {
        return ResponseEntity.ok(donationService.getAvailableDonationsSanitized());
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
        return ResponseEntity.ok(donationService.getDonationsByDonor(donorId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FoodDonation> getDonationById(@PathVariable Long id) {
        return ResponseEntity.ok(donationService.getDonationById(id));
    }

    @PostMapping("/create")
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
        return ResponseEntity.ok(donationService.createDonation(donation));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        String status = body != null && body.containsKey("status") ? String.valueOf(body.get("status")) : null;
        Long userId = getAuthUserId();
        String remarks = body != null && body.containsKey("remarks") ? String.valueOf(body.get("remarks")) : null;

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
        return ResponseEntity.ok(donationService.updateStatus(id, status, userId, remarks));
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
        return ResponseEntity.ok(donationService.updateStatus(id, "NGO_ACCEPTED", userId, remarks));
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
}
