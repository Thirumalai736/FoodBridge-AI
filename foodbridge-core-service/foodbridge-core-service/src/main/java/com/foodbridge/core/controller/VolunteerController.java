package com.foodbridge.core.controller;

import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.service.VolunteerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/volunteer-assignments", "/api/assignments"})
public class VolunteerController {

    private static final Logger log = LoggerFactory.getLogger(VolunteerController.class);

    private final VolunteerService volunteerService;

    public VolunteerController(VolunteerService volunteerService) {
        this.volunteerService = volunteerService;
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

    private boolean isAdmin(Authentication auth) {
        return hasRole(auth, "ADMIN");
    }

    @GetMapping("/my-pending")
    public ResponseEntity<?> getMyPendingAssignmentNoParam(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN role can access pending assignments"));
        }
        return ResponseEntity.ok(volunteerService.getPendingAssignment(userId).orElse(null));
    }

    @GetMapping("/my-pending/{volunteerId}")
    public ResponseEntity<?> getMyPendingAssignment(@PathVariable Long volunteerId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long authUserId = getAuthUserId();
        if (!isAdmin(authentication) && (authUserId == null || !authUserId.equals(volunteerId))) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot access another volunteer's pending assignment"));
        }
        return ResponseEntity.ok(volunteerService.getPendingAssignment(volunteerId).orElse(null));
    }

    @GetMapping("/my-offers")
    public ResponseEntity<?> getMyOffers(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN role can access offers"));
        }
        return ResponseEntity.ok(volunteerService.getMyOffers(userId));
    }

    @PostMapping("/{id}/accept")
    public ResponseEntity<?> acceptAssignment(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN can accept assignments"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        try {
            return ResponseEntity.ok(volunteerService.acceptAssignment(id, userId));
        } catch (org.springframework.security.access.AccessDeniedException e) {
            return ResponseEntity.status(403).body(Map.of("message", e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(409).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectAssignment(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN can reject assignments"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        try {
            return ResponseEntity.ok(volunteerService.rejectAssignment(id, userId));
        } catch (org.springframework.security.access.AccessDeniedException e) {
            return ResponseEntity.status(403).body(Map.of("message", e.getMessage()));
        } catch (BadRequestException e) {
            return ResponseEntity.status(409).body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/volunteer/{volunteerId}")
    public ResponseEntity<?> getAssignmentsByVolunteer(@PathVariable Long volunteerId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long authUserId = getAuthUserId();
        if (!isAdmin(authentication) && (authUserId == null || !authUserId.equals(volunteerId))) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot view another volunteer's assignments"));
        }
        return ResponseEntity.ok(volunteerService.getAssignmentsByVolunteer(volunteerId));
    }

    @GetMapping("/ngo/{ngoUserId}")
    public ResponseEntity<?> getAssignmentsByNgo(@PathVariable Long ngoUserId, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Long authUserId = getAuthUserId();
        if (!isAdmin(authentication) && (authUserId == null || !authUserId.equals(ngoUserId))) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot view another NGO's assignments"));
        }
        return ResponseEntity.ok(volunteerService.getAssignmentsByNgo(ngoUserId));
    }

    @PatchMapping("/{id}/location")
    public ResponseEntity<?> updateLocationPatch(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!hasRole(authentication, "VOLUNTEER") && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only VOLUNTEER or ADMIN can update location telemetry"));
        }
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Double lat = body.get("latitude") instanceof Number ? ((Number) body.get("latitude")).doubleValue() : (body.get("lat") instanceof Number ? ((Number) body.get("lat")).doubleValue() : null);
        Double lng = body.get("longitude") instanceof Number ? ((Number) body.get("longitude")).doubleValue() : (body.get("lon") instanceof Number ? ((Number) body.get("lon")).doubleValue() : (body.get("lng") instanceof Number ? ((Number) body.get("lng")).doubleValue() : null));
        String trackingStatus = body.containsKey("trackingStatus") ? String.valueOf(body.get("trackingStatus")) : null;
        Double speed = body.get("speed") instanceof Number ? ((Number) body.get("speed")).doubleValue() : null;
        Double dist = body.get("distanceRemaining") instanceof Number ? ((Number) body.get("distanceRemaining")).doubleValue() : null;
        String eta = body.containsKey("eta") ? String.valueOf(body.get("eta")) : null;

        return ResponseEntity.ok(volunteerService.updateLocation(id, lat, lng, trackingStatus, speed, dist, eta, userId));
    }

    @PostMapping("/{id}/location")
    public ResponseEntity<?> updateLocationPost(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        return updateLocationPatch(id, body, authentication);
    }
}
