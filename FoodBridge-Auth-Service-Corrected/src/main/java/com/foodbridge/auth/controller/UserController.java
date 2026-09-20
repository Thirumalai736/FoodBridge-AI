package com.foodbridge.auth.controller;

import com.foodbridge.auth.dto.ProfileUpdateRequest;
import com.foodbridge.auth.dto.UserResponse;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.repository.AppUserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final AppUserRepository repository;

    public UserController(AppUserRepository repository) {
        this.repository = repository;
    }

    private boolean isAdmin(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) return false;
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
    }

    @GetMapping
    public ResponseEntity<?> allUsers(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(
            repository.findAll().stream()
                .map(UserResponse::from)
                .toList()
        );
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        AppUser user = repository.findByEmailIgnoreCase(authentication.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "User not found"));
        }
        return ResponseEntity.ok(UserResponse.from(user));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> byId(@PathVariable Long id, Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        AppUser targetUser = repository.findById(id).orElse(null);
        if (targetUser == null) {
            return ResponseEntity.status(404).body(Map.of("message", "User not found"));
        }
        if (!targetUser.getEmail().equalsIgnoreCase(authentication.getName()) && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot view another user's profile"));
        }
        return ResponseEntity.ok(UserResponse.from(targetUser));
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateMyProfile(
            Authentication authentication,
            @RequestBody ProfileUpdateRequest request) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        AppUser user = repository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        // STRICT IMMUTABILITY PROTECTION:
        // Do NOT allow updating email, role, status, id, registrationNumber, or password via profile update.
        // Update ONLY allowed profile fields.

        if (request.getFullName() != null) user.setFullName(request.getFullName().trim());
        if (request.getPhone() != null) user.setPhone(request.getPhone().trim());
        if (request.getOrganizationName() != null) user.setOrganizationName(request.getOrganizationName().trim());
        if (request.getContactPerson() != null) user.setContactPerson(request.getContactPerson().trim());
        if (request.getDonorType() != null) user.setDonorType(request.getDonorType().trim());
        if (request.getNgoName() != null) user.setNgoName(request.getNgoName().trim());
        if (request.getAuthorizedPersonName() != null) user.setAuthorizedPersonName(request.getAuthorizedPersonName().trim());
        if (request.getCapacityKg() != null) user.setCapacityKg(request.getCapacityKg());
        if (request.getAddress() != null) user.setAddress(request.getAddress().trim());
        if (request.getVehicleType() != null) user.setVehicleType(request.getVehicleType().trim());
        if (request.getVehicleNumber() != null) user.setVehicleNumber(request.getVehicleNumber().trim());
        if (request.getIdNumber() != null) user.setIdNumber(request.getIdNumber().trim());
        if (request.getProfilePhoto() != null) user.setProfilePhoto(request.getProfilePhoto().trim());
        if (request.getLatitude() != null) user.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) user.setLongitude(request.getLongitude());

        AppUser updatedUser = repository.save(user);

        return ResponseEntity.ok(Map.of(
            "message", "Profile updated successfully",
            "user", UserResponse.from(updatedUser)
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProfileById(
            @PathVariable Long id,
            Authentication authentication,
            @RequestBody ProfileUpdateRequest request) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        AppUser currentUser = repository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!currentUser.getId().equals(id) && !isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot update another user's profile"));
        }

        AppUser targetUser = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (request.getFullName() != null) targetUser.setFullName(request.getFullName().trim());
        if (request.getPhone() != null) targetUser.setPhone(request.getPhone().trim());
        if (request.getOrganizationName() != null) targetUser.setOrganizationName(request.getOrganizationName().trim());
        if (request.getContactPerson() != null) targetUser.setContactPerson(request.getContactPerson().trim());
        if (request.getDonorType() != null) targetUser.setDonorType(request.getDonorType().trim());
        if (request.getNgoName() != null) targetUser.setNgoName(request.getNgoName().trim());
        if (request.getAuthorizedPersonName() != null) targetUser.setAuthorizedPersonName(request.getAuthorizedPersonName().trim());
        if (request.getCapacityKg() != null) targetUser.setCapacityKg(request.getCapacityKg());
        if (request.getAddress() != null) targetUser.setAddress(request.getAddress().trim());
        if (request.getVehicleType() != null) targetUser.setVehicleType(request.getVehicleType().trim());
        if (request.getVehicleNumber() != null) targetUser.setVehicleNumber(request.getVehicleNumber().trim());
        if (request.getIdNumber() != null) targetUser.setIdNumber(request.getIdNumber().trim());
        if (request.getProfilePhoto() != null) targetUser.setProfilePhoto(request.getProfilePhoto().trim());
        if (request.getLatitude() != null) targetUser.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) targetUser.setLongitude(request.getLongitude());

        AppUser updatedUser = repository.save(targetUser);

        return ResponseEntity.ok(Map.of(
            "message", "Profile updated successfully",
            "user", UserResponse.from(updatedUser)
        ));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateUserStatus(@PathVariable Long id, @RequestBody Map<String, Object> body, Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        AppUser user = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found: " + id));
        String status = body.get("status") != null ? String.valueOf(body.get("status")).trim().toUpperCase() : "ACTIVE";
        user.setStatus(status);
        AppUser saved = repository.save(user);
        return ResponseEntity.ok(Map.of(
            "message", "User status updated successfully",
            "user", UserResponse.from(saved)
        ));
    }

    @GetMapping("/role/{role}")
    public ResponseEntity<?> getUsersByRole(@PathVariable String role, Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        String targetRole = role.trim().toUpperCase();
        if (!isAdmin(authentication)) {
            boolean isNgo = authentication.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_NGO") || a.getAuthority().equalsIgnoreCase("NGO"));
            if (!isNgo || !"VOLUNTEER".equalsIgnoreCase(targetRole)) {
                return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Insufficient privileges for requested role lookup"));
            }
        }
        return ResponseEntity.ok(
            repository.findAll().stream()
                .filter(u -> u.getRole() != null && targetRole.equalsIgnoreCase(u.getRole().name()))
                .filter(u -> isAdmin(authentication) || "ACTIVE".equalsIgnoreCase(u.getStatus()))
                .map(UserResponse::from)
                .toList()
        );
    }
}
