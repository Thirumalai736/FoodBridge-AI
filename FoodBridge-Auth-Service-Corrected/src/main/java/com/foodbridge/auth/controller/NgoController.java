package com.foodbridge.auth.controller;

import com.foodbridge.auth.dto.NgoRegistrationRequest;
import com.foodbridge.auth.dto.NgoVerifyRequest;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.AuthorizedNgo;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.repository.AuthorizedNgoRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/ngos")
public class NgoController {

    private final AppUserRepository userRepository;
    private final AuthorizedNgoRepository authorizedNgoRepository;
    private final PasswordEncoder passwordEncoder;

    public NgoController(
            AppUserRepository userRepository,
            AuthorizedNgoRepository authorizedNgoRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.authorizedNgoRepository = authorizedNgoRepository;
        this.passwordEncoder = passwordEncoder;
    }

    private boolean isAdmin(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) return false;
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
    }

    // =========================================================
    // VERIFY NGO
    // =========================================================

    @PostMapping("/verify")
    public ResponseEntity<?> verifyNgo(@RequestBody NgoVerifyRequest request) {
        if (request.getRegistrationNumber() == null || request.getRegistrationNumber().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                "verified", false,
                "message", "NGO registration number is required."
            ));
        }

        String regNum = request.getRegistrationNumber().trim().toUpperCase();

        // Step 1: Lookup in Authorized NGO Registry
        Optional<AuthorizedNgo> authNgoOpt = authorizedNgoRepository.findByRegistrationNumberIgnoreCase(regNum);
        if (authNgoOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of(
                "verified", false,
                "message", "NGO registration number was not found in the authorized NGO registry."
            ));
        }

        AuthorizedNgo authNgo = authNgoOpt.get();

        // Step 2: Check Registry Status
        if (!"ACTIVE".equalsIgnoreCase(authNgo.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                "verified", false,
                "message", "Authorized NGO registration record is currently " + authNgo.getStatus() + "."
            ));
        }

        // Step 3: Check if a FoodBridge NGO account already exists for this registration number
        if (userRepository.findByRegistrationNumberIgnoreCase(regNum).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of(
                "verified", false,
                "message", "An account for this authorized NGO registration number already exists in FoodBridge."
            ));
        }

        // Step 4: Strict Detail Matching against Authorized Registry
        String subName = request.getNgoName();
        if (subName != null && !subName.isBlank()) {
            if (!matchNormalizedText(subName, authNgo.getNgoName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO details do not match the authorized registry."
                ));
            }
        }

        String subPerson = request.getAuthorizedPersonName();
        if (subPerson != null && !subPerson.isBlank()) {
            if (!matchNormalizedText(subPerson, authNgo.getAuthorizedPersonName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO details do not match the authorized registry."
                ));
            }
        }

        String subEmail = request.getRegisteredEmail();
        if (subEmail != null && !subEmail.isBlank()) {
            if (!normalizeEmail(subEmail).equalsIgnoreCase(normalizeEmail(authNgo.getRegisteredEmail()))) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO details do not match the authorized registry."
                ));
            }
        }

        String subPhone = request.getRegisteredPhone();
        if (subPhone != null && !subPhone.isBlank()) {
            if (!matchNormalizedPhone(subPhone, authNgo.getRegisteredPhone())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO details do not match the authorized registry."
                ));
            }
        }

        String subAddress = request.getAddress();
        if (subAddress != null && !subAddress.isBlank() && authNgo.getAddress() != null && !authNgo.getAddress().isBlank()) {
            if (!matchNormalizedText(subAddress, authNgo.getAddress())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO details do not match the authorized registry."
                ));
            }
        }

        // Step 5: Success Response
        return ResponseEntity.ok(Map.of(
            "verified", true,
            "message", "NGO details verified successfully against the FoodBridge authorized NGO registry.",
            "registrationNumber", authNgo.getRegistrationNumber(),
            "ngoName", authNgo.getNgoName(),
            "registrationStatus", authNgo.getStatus()
        ));
    }

    // =========================================================
    // REGISTER NGO
    // =========================================================

    @PostMapping("/register")
    public ResponseEntity<?> registerNgo(@RequestBody NgoRegistrationRequest request) {
        if (request.getUsername() == null || request.getUsername().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username is required"));
        }
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is required"));
        }
        if (!AuthController.isPasswordStrong(request.getPassword())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 8 characters long and contain both letters and numbers/symbols."));
        }
        if (request.getRegistrationNumber() == null || request.getRegistrationNumber().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "NGO registration number is required"));
        }

        String regNum = request.getRegistrationNumber().trim().toUpperCase();

        // PHASE 5: INDEPENDENT SECURITY RE-VERIFICATION against Authorized NGO Registry
        Optional<AuthorizedNgo> authNgoOpt = authorizedNgoRepository.findByRegistrationNumberIgnoreCase(regNum);
        if (authNgoOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "Registration rejected: NGO registration number was not found in the authorized NGO registry."
            ));
        }

        AuthorizedNgo authNgo = authNgoOpt.get();
        if (!"ACTIVE".equalsIgnoreCase(authNgo.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                "message", "Registration rejected: Authorized NGO registration record is currently " + authNgo.getStatus() + "."
            ));
        }

        // Re-verify Organization/NGO Name if provided
        String orgName = request.getOrganizationName();
        if (orgName != null && !orgName.isBlank()) {
            if (!matchNormalizedText(orgName, authNgo.getNgoName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "message", "Registration rejected: NGO organization name does not match the authorized registry."
                ));
            }
        }

        // Re-verify Full Name (Authorized Person) if provided
        String fullName = request.getFullName();
        if (fullName != null && !fullName.isBlank()) {
            if (!matchNormalizedText(fullName, authNgo.getAuthorizedPersonName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "message", "Registration rejected: Authorized person name does not match the authorized registry."
                ));
            }
        }

        // Re-verify Phone if provided
        String phone = request.getPhone();
        if (phone != null && !phone.isBlank()) {
            if (!matchNormalizedPhone(phone, authNgo.getRegisteredPhone())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "message", "Registration rejected: Contact phone does not match the authorized registry."
                ));
            }
        }

        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }
        if (userRepository.existsByUsernameIgnoreCase(request.getUsername().trim())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username already registered"));
        }
        if (userRepository.findByRegistrationNumberIgnoreCase(regNum).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "An account for this authorized NGO registration number already exists in FoodBridge."));
        }

        AppUser ngo = new AppUser();
        ngo.setUsername(request.getUsername().trim());
        ngo.setEmail(request.getEmail().trim());
        ngo.setFullName(request.getFullName() != null && !request.getFullName().isBlank() ? request.getFullName().trim() : authNgo.getAuthorizedPersonName());
        ngo.setPhone(request.getPhone() != null && !request.getPhone().isBlank() ? request.getPhone().trim() : authNgo.getRegisteredPhone());
        ngo.setRegistrationNumber(regNum);
        ngo.setOrganizationName(request.getOrganizationName() != null && !request.getOrganizationName().isBlank() ? request.getOrganizationName().trim() : authNgo.getNgoName());
        ngo.setNgoName(request.getOrganizationName() != null && !request.getOrganizationName().isBlank() ? request.getOrganizationName().trim() : authNgo.getNgoName());
        ngo.setAuthorizedPersonName(request.getFullName() != null && !request.getFullName().isBlank() ? request.getFullName().trim() : authNgo.getAuthorizedPersonName());
        ngo.setAddress(request.getAddress() != null && !request.getAddress().isBlank() ? request.getAddress().trim() : authNgo.getAddress());
        ngo.setPassword(passwordEncoder.encode(request.getPassword()));
        ngo.setRole(Role.NGO);
        
        // PHASE 7: FoodBridge NGO account = PENDING until ADMIN approval
        ngo.setStatus("PENDING");

        try {
            AppUser savedNgo = userRepository.save(ngo);
            return ResponseEntity.status(201).body(Map.of(
                "message", "NGO registered successfully. Profile is pending admin review.",
                "user", com.foodbridge.auth.dto.UserResponse.from(savedNgo),
                "ngoId", savedNgo.getId(),
                "username", savedNgo.getUsername(),
                "email", savedNgo.getEmail(),
                "role", savedNgo.getRole(),
                "status", savedNgo.getStatus()
            ));
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            return ResponseEntity.status(409).body(Map.of("message", "Registration failed: An account with this email, username, or registration number already exists."));
        } catch (Exception ex) {
            return ResponseEntity.status(400).body(Map.of("message", "NGO registration error: " + ex.getMessage()));
        }
    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingNgos(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(
            userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.NGO && "PENDING".equalsIgnoreCase(u.getStatus()))
                .map(com.foodbridge.auth.dto.UserResponse::from)
                .toList()
        );
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveNgo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        AppUser ngo = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("NGO account not found: " + id));
        if (ngo.getRole() != Role.NGO) {
            return ResponseEntity.badRequest().body(Map.of("message", "User is not an NGO"));
        }
        String action = body != null && body.containsKey("action") ? String.valueOf(body.get("action")).toUpperCase() : "APPROVE";
        if ("REJECT".equalsIgnoreCase(action)) {
            ngo.setStatus("REJECTED");
        } else {
            ngo.setStatus("ACTIVE");
        }
        AppUser saved = userRepository.save(ngo);
        return ResponseEntity.ok(Map.of(
            "message", "NGO status updated to " + saved.getStatus(),
            "ngo", com.foodbridge.auth.dto.UserResponse.from(saved)
        ));
    }

    private static String normalizeText(String s) {
        if (s == null) return "";
        return s.trim().toLowerCase().replaceAll("[^a-z0-9]", "");
    }

    private static String normalizeEmail(String s) {
        if (s == null) return "";
        return s.trim().toLowerCase();
    }

    private static String normalizePhone(String s) {
        if (s == null) return "";
        return s.replaceAll("[^0-9]", "");
    }

    private static boolean matchNormalizedText(String submitted, String target) {
        String sNorm = normalizeText(submitted);
        String tNorm = normalizeText(target);
        if (sNorm.isEmpty() || tNorm.isEmpty()) return false;
        return sNorm.equals(tNorm) || sNorm.contains(tNorm) || tNorm.contains(sNorm);
    }

    private static boolean matchNormalizedPhone(String submitted, String target) {
        String sNorm = normalizePhone(submitted);
        String tNorm = normalizePhone(target);
        if (sNorm.isEmpty() || tNorm.isEmpty()) return false;
        if (sNorm.equals(tNorm)) return true;
        // Check if one is a suffix of the other (e.g. 10-digit phone vs +91 prefix)
        if (sNorm.length() >= 10 && tNorm.length() >= 10) {
            String sTail = sNorm.substring(sNorm.length() - 10);
            String tTail = tNorm.substring(tNorm.length() - 10);
            return sTail.equals(tTail);
        }
        return false;
    }
}