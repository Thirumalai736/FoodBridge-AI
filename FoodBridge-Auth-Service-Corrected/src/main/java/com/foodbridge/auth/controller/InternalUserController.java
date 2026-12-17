package com.foodbridge.auth.controller;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.repository.AppUserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/internal/users")
public class InternalUserController {

    private final AppUserRepository userRepository;

    @Value("${app.internal.secret}")
    private String internalSecret;

    public InternalUserController(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private boolean isAuthorized(String serviceKey) {
        if (serviceKey == null || internalSecret == null) {
            return false;
        }
        return MessageDigest.isEqual(
                serviceKey.getBytes(StandardCharsets.UTF_8),
                internalSecret.getBytes(StandardCharsets.UTF_8)
        );
    }

    private Map<String, Object> toMatchingUserDTO(AppUser u) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("id", u.getId());
        dto.put("userId", u.getId());
        dto.put("fullName", u.getFullName() != null ? u.getFullName() : u.getUsername());
        dto.put("username", u.getUsername());
        dto.put("email", u.getEmail());
        dto.put("phone", u.getPhone());
        dto.put("role", u.getRole() != null ? u.getRole().name() : "");
        dto.put("status", u.getStatus() != null ? u.getStatus() : "ACTIVE");
        dto.put("accountStatus", u.getStatus() != null ? u.getStatus() : "ACTIVE");
        dto.put("vehicleType", u.getVehicleType());
        dto.put("vehicleNumber", u.getVehicleNumber());

        Map<String, Object> vehicleInfo = new HashMap<>();
        vehicleInfo.put("type", u.getVehicleType());
        vehicleInfo.put("number", u.getVehicleNumber());
        dto.put("vehicleInformation", vehicleInfo);

        dto.put("latitude", u.getLatitude());
        dto.put("longitude", u.getLongitude());
        dto.put("profilePhoto", u.getProfilePhoto());
        dto.put("capacityKg", u.getCapacityKg());
        dto.put("ngoVerificationStatus", u.getNgoVerificationStatus());

        boolean hasValidCoords = u.getLatitude() != null && u.getLongitude() != null
                && u.getLatitude() >= -90.0 && u.getLatitude() <= 90.0
                && u.getLongitude() >= -180.0 && u.getLongitude() <= 180.0
                && (Math.abs(u.getLatitude()) > 0.0001 || Math.abs(u.getLongitude()) > 0.0001);

        boolean profileComplete = u.getFullName() != null && !u.getFullName().isBlank()
                && u.getPhone() != null && !u.getPhone().isBlank()
                && hasValidCoords
                && u.getVehicleType() != null && !u.getVehicleType().isBlank();

        dto.put("profileComplete", profileComplete);
        boolean avail = u.getIsAvailable() != null ? u.getIsAvailable() : true;
        dto.put("availability", avail);
        dto.put("isAvailable", avail);

        return dto;
    }

    @GetMapping("/by-role/{role}")
    public ResponseEntity<?> getUsersByRole(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @PathVariable String role) {

        if (!isAuthorized(serviceKey)) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized internal service call"));
        }

        String targetRole = role.trim().toUpperCase();
        List<Map<String, Object>> list = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && targetRole.equalsIgnoreCase(u.getRole().name()))
                .filter(u -> "ACTIVE".equalsIgnoreCase(u.getStatus()))
                .map(this::toMatchingUserDTO)
                .toList();

        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @PathVariable Long id) {

        if (!isAuthorized(serviceKey)) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized internal service call"));
        }

        return userRepository.findById(id)
                .map(this::toMatchingUserDTO)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/availability")
    public ResponseEntity<?> updateAvailability(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {

        if (!isAuthorized(serviceKey)) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized internal service call"));
        }

        return userRepository.findById(id).map(user -> {
            Boolean avail = body.get("isAvailable") instanceof Boolean ? (Boolean) body.get("isAvailable") : true;
            user.setIsAvailable(avail);
            userRepository.save(user);
            return ResponseEntity.ok(toMatchingUserDTO(user));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }
}
