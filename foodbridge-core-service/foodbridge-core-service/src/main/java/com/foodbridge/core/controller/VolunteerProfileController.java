package com.foodbridge.core.controller;

import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.service.VolunteerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/volunteers")
public class VolunteerProfileController {

    private static final Logger log = LoggerFactory.getLogger(VolunteerProfileController.class);

    private final VolunteerService volunteerService;

    public VolunteerProfileController(VolunteerService volunteerService) {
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

    private boolean isAdmin() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getAuthorities() != null) {
                return auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
            }
        } catch (Exception e) {
            log.debug("Could not check admin authority: {}", e.getMessage());
        }
        return false;
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile() {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        return ResponseEntity.ok(volunteerService.getVolunteerProfile(userId));
    }

    @GetMapping("/available")
    public ResponseEntity<?> getAvailableVolunteers() {
        return ResponseEntity.ok(volunteerService.getAvailableVolunteersSanitized());
    }

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<?> getProfileById(@PathVariable Long id) {
        Long authUserId = getAuthUserId();
        if (authUserId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!authUserId.equals(id) && !isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot view another volunteer's profile"));
        }
        return ResponseEntity.ok(volunteerService.getVolunteerProfile(id));
    }

    @PutMapping("/{id:[0-9]+}/availability")
    public ResponseEntity<?> updateAvailabilityById(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Long authUserId = getAuthUserId();
        if (authUserId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!authUserId.equals(id) && !isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot update another volunteer's availability"));
        }
        Boolean isAvailable = body.get("isAvailable") instanceof Boolean ? (Boolean) body.get("isAvailable") : true;
        Volunteer updated = volunteerService.toggleAvailability(id, isAvailable);
        return ResponseEntity.ok(updated);
    }

    @PutMapping({"/me/availability", "/availability"})
    public ResponseEntity<?> updateMyAvailability(@RequestBody Map<String, Object> body) {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        Boolean isAvailable = body.get("isAvailable") instanceof Boolean ? (Boolean) body.get("isAvailable") : true;
        Volunteer updated = volunteerService.toggleAvailability(userId, isAvailable);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{id:[0-9]+}/availability")
    public ResponseEntity<?> toggleAvailabilityPost(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        return updateAvailabilityById(id, body);
    }
}
