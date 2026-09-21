package com.foodbridge.auth.controller;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/internal/auth")
public class InternalAuthController {

    private static final Logger log = LoggerFactory.getLogger(InternalAuthController.class);

    private final AppUserRepository userRepository;

    @Value("${app.internal.secret}")
    private String internalSecret;

    public InternalAuthController(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @jakarta.annotation.PostConstruct
    public void validateSecret() {
        if (internalSecret == null || internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: INTERNAL_SERVICE_SECRET environment variable is missing or less than 32 bytes (256 bits)!");
        }
    }

    @PostMapping("/introspect")
    public ResponseEntity<?> introspect(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @RequestBody Map<String, Object> payload) {

        if (serviceKey == null || internalSecret == null ||
                !java.security.MessageDigest.isEqual(
                        serviceKey.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                        internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8))) {
            return ResponseEntity.status(403).body(Map.of(
                    "valid", false,
                    "active", false,
                    "error", "Unauthorized internal service call"
            ));
        }

        Long userId = null;
        Object userIdObj = payload.get("userId");
        if (userIdObj instanceof Number num) {
            userId = num.longValue();
        } else if (userIdObj instanceof String str && !str.isBlank()) {
            try {
                userId = Long.parseLong(str.trim());
            } catch (NumberFormatException e) {
                log.debug("Failed to parse userId string: {}", e.getMessage());
            }
        }

        if (userId == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "valid", false,
                    "active", false,
                    "error", "userId is required"
            ));
        }

        Optional<AppUser> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of(
                    "valid", false,
                    "active", false,
                    "status", "NOT_FOUND",
                    "error", "User not found"
            ));
        }

        AppUser user = userOpt.get();
        boolean isActive = "ACTIVE".equalsIgnoreCase(user.getStatus());

        Integer providedVersion = null;
        Object verObj = payload.get("tokenVersion");
        if (verObj instanceof Number num) {
            providedVersion = num.intValue();
        } else if (verObj instanceof String str && !str.isBlank()) {
            try {
                providedVersion = Integer.parseInt(str.trim());
            } catch (NumberFormatException e) {
                log.debug("Failed to parse tokenVersion string: {}", e.getMessage());
            }
        }

        int currentVersion = user.getTokenVersion() != null ? user.getTokenVersion() : 1;
        boolean versionValid = (providedVersion == null || providedVersion == currentVersion);

        boolean isValid = isActive && versionValid;

        return ResponseEntity.ok(Map.of(
                "valid", isValid,
                "active", isActive,
                "status", user.getStatus() != null ? user.getStatus() : "ACTIVE",
                "accountStatus", user.getStatus() != null ? user.getStatus() : "ACTIVE",
                "ngoVerificationStatus", user.getNgoVerificationStatus() != null ? user.getNgoVerificationStatus() : "",
                "role", user.getRole() != null ? user.getRole().name() : "DONOR",
                "tokenVersionValid", versionValid,
                "tokenVersion", currentVersion,
                "email", user.getEmail() != null ? user.getEmail() : ""
        ));
    }

    @GetMapping("/users/role/{role}")
    public ResponseEntity<?> getUsersByRole(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @PathVariable String role) {

        if (serviceKey == null || internalSecret == null ||
                !java.security.MessageDigest.isEqual(
                        serviceKey.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                        internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8))) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized internal service call"));
        }

        String targetRole = role.trim().toUpperCase();
        java.util.List<com.foodbridge.auth.dto.UserResponse> list = userRepository.findAll().stream()
                .filter(u -> u.getRole() != null && targetRole.equalsIgnoreCase(u.getRole().name()))
                .filter(u -> "ACTIVE".equalsIgnoreCase(u.getStatus()))
                .map(com.foodbridge.auth.dto.UserResponse::from)
                .toList();

        return ResponseEntity.ok(list);
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<?> getUserProfile(
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String serviceKey,
            @PathVariable Long id) {

        if (serviceKey == null || internalSecret == null ||
                !java.security.MessageDigest.isEqual(
                        serviceKey.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                        internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8))) {
            return ResponseEntity.status(403).body(Map.of("error", "Unauthorized internal service call"));
        }

        return userRepository.findById(id)
                .map(com.foodbridge.auth.dto.UserResponse::from)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
