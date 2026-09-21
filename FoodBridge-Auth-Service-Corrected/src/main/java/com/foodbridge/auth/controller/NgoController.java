package com.foodbridge.auth.controller;

import com.foodbridge.auth.dto.NgoRegistrationRequest;
import com.foodbridge.auth.dto.NgoVerifyRequest;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.AuthorizedNgo;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.repository.AuthorizedNgoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

import com.foodbridge.auth.entity.NgoVerificationAuditLog;
import com.foodbridge.auth.repository.NgoVerificationAuditLogRepository;

@RestController
@RequestMapping("/api/ngos")
public class NgoController {

    private final AppUserRepository userRepository;
    private final AuthorizedNgoRepository authorizedNgoRepository;
    private final PasswordEncoder passwordEncoder;
    private final NgoVerificationAuditLogRepository auditLogRepository;

    @Autowired
    public NgoController(
            AppUserRepository userRepository,
            AuthorizedNgoRepository authorizedNgoRepository,
            PasswordEncoder passwordEncoder,
            NgoVerificationAuditLogRepository auditLogRepository) {
        this.userRepository = userRepository;
        this.authorizedNgoRepository = authorizedNgoRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogRepository = auditLogRepository;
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

        // Step 1: Check whether the registration number is already linked to an existing user/NGO account
        if (userRepository.existsByRegistrationNumberIgnoreCase(regNum)
                || userRepository.findByRegistrationNumberIgnoreCase(regNum).isPresent()) {
            return ResponseEntity.status(409).body(Map.of(
                "verified", false,
                "message", "This NGO registration number is already registered. Please log in or use another authorized registration number."
            ));
        }

        // Step 2: Lookup in Authorized NGO Registry
        Optional<AuthorizedNgo> authNgoOpt = authorizedNgoRepository.findByRegistrationNumberIgnoreCase(regNum);
        if (authNgoOpt.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of(
                "verified", false,
                "message", "NGO registration number was not found in the authorized NGO registry."
            ));
        }

        AuthorizedNgo authNgo = authNgoOpt.get();

        // Step 3: Check Registry Status (only when government record itself is genuinely inactive and has never been registered)
        if (!"ACTIVE".equalsIgnoreCase(authNgo.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                "verified", false,
                "message", "Authorized NGO registration record is currently " + authNgo.getStatus() + "."
            ));
        }

        // Step 4: Strict Detail Matching against Authorized Registry
        String subName = request.getNgoName();
        if (subName != null && !subName.isBlank()) {
            if (!matchNormalizedText(subName, authNgo.getNgoName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted NGO organization name does not match the authorized registry."
                ));
            }
        }

        String subPerson = request.getAuthorizedPersonName();
        if (subPerson != null && !subPerson.isBlank()) {
            if (!matchNormalizedText(subPerson, authNgo.getAuthorizedPersonName())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted authorized person name does not match the authorized registry."
                ));
            }
        }

        String subEmail = request.getRegisteredEmail();
        if (subEmail != null && !subEmail.isBlank()) {
            if (!normalizeEmail(subEmail).equalsIgnoreCase(normalizeEmail(authNgo.getRegisteredEmail()))) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted registered email does not match the authorized registry."
                ));
            }
        }

        String subPhone = request.getRegisteredPhone();
        if (subPhone != null && !subPhone.isBlank()) {
            if (!matchNormalizedPhone(subPhone, authNgo.getRegisteredPhone())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted contact phone does not match the authorized registry."
                ));
            }
        }

        String subAddress = request.getAddress();
        if (subAddress != null && !subAddress.isBlank() && authNgo.getAddress() != null && !authNgo.getAddress().isBlank()) {
            if (!matchNormalizedText(subAddress, authNgo.getAddress())) {
                return ResponseEntity.badRequest().body(Map.of(
                    "verified", false,
                    "message", "Submitted address does not match the authorized registry."
                ));
            }
        }

        // Step 5: Success Response - populate verified identity fields from authoritative registry
        return ResponseEntity.ok(Map.of(
            "verified", true,
            "message", "NGO details verified successfully against the FoodBridge authorized NGO registry.",
            "registrationNumber", authNgo.getRegistrationNumber(),
            "ngoName", authNgo.getNgoName(),
            "authorizedPersonName", authNgo.getAuthorizedPersonName() != null ? authNgo.getAuthorizedPersonName() : "",
            "registeredEmail", authNgo.getRegisteredEmail() != null ? authNgo.getRegisteredEmail() : "",
            "registeredPhone", authNgo.getRegisteredPhone() != null ? authNgo.getRegisteredPhone() : "",
            "address", authNgo.getAddress() != null ? authNgo.getAddress() : "",
            "registrationStatus", authNgo.getStatus()
        ));
    }

    // =========================================================
    // REGISTER NGO
    // =========================================================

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

        // Registration number is strictly OPTIONAL
        String regNum = null;
        if (request.getRegistrationNumber() != null && !request.getRegistrationNumber().isBlank()) {
            regNum = request.getRegistrationNumber().trim().toUpperCase();
            if (userRepository.existsByRegistrationNumberIgnoreCase(regNum)
                    || userRepository.findByRegistrationNumberIgnoreCase(regNum).isPresent()) {
                return ResponseEntity.status(409).body(Map.of(
                    "message", "This NGO registration number is already registered. Please log in or use another registration number."
                ));
            }
        }

        if (userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            return ResponseEntity.status(409).body(Map.of("message", "Email already registered"));
        }
        if (userRepository.existsByUsernameIgnoreCase(request.getUsername().trim())) {
            return ResponseEntity.status(409).body(Map.of("message", "Username already registered"));
        }

        AppUser ngo = new AppUser();
        ngo.setUsername(request.getUsername().trim());
        ngo.setEmail(request.getEmail().trim().toLowerCase());
        ngo.setFullName(request.getFullName() != null && !request.getFullName().isBlank() ? request.getFullName().trim() : request.getUsername().trim());
        ngo.setPhone(request.getPhone() != null && !request.getPhone().isBlank() ? request.getPhone().trim() : null);
        ngo.setRegistrationNumber(regNum);
        ngo.setOrganizationName(request.getOrganizationName() != null && !request.getOrganizationName().isBlank()
            ? request.getOrganizationName().trim()
            : request.getFullName());
        ngo.setNgoName(request.getOrganizationName() != null && !request.getOrganizationName().isBlank()
            ? request.getOrganizationName().trim()
            : request.getFullName());
        ngo.setAuthorizedPersonName(request.getFullName() != null && !request.getFullName().isBlank()
            ? request.getFullName().trim()
            : request.getUsername().trim());
        ngo.setAddress(request.getAddress());
        ngo.setCertificateUrl(request.getCertificateUrl() != null && !request.getCertificateUrl().isBlank()
            ? request.getCertificateUrl().trim()
            : null);
        ngo.setPassword(passwordEncoder.encode(request.getPassword()));
        ngo.setRole(Role.NGO);
        
        // Two separate states on registration:
        // accountStatus = ACTIVE (can log in immediately)
        // ngoVerificationStatus = PENDING (cannot claim until verified by admin)
        ngo.setStatus("ACTIVE");
        ngo.setNgoVerificationStatus("PENDING");
        ngo.setCreatedAt(java.time.LocalDateTime.now());

        try {
            AppUser savedNgo = userRepository.save(ngo);
            return ResponseEntity.status(201).body(Map.of(
                "message", "NGO registered successfully. Account is active with verification pending admin review.",
                "user", com.foodbridge.auth.dto.UserResponse.from(savedNgo),
                "ngoId", savedNgo.getId(),
                "username", savedNgo.getUsername(),
                "email", savedNgo.getEmail(),
                "role", savedNgo.getRole(),
                "accountStatus", savedNgo.getStatus(),
                "ngoVerificationStatus", savedNgo.getNgoVerificationStatus()
            ));
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            String rootMsg = ex.getRootCause() != null ? ex.getRootCause().getMessage() : ex.getMessage();
            if (rootMsg != null && (rootMsg.contains("email") || rootMsg.contains("uk_") && rootMsg.contains("email"))) {
                return ResponseEntity.status(409).body(Map.of("message", "Email already registered"));
            }
            if (rootMsg != null && (rootMsg.contains("username") || rootMsg.contains("uk_") && rootMsg.contains("username"))) {
                return ResponseEntity.status(409).body(Map.of("message", "Username already registered"));
            }
            return ResponseEntity.status(409).body(Map.of("message", "This NGO registration number is already registered. Please log in or use another registration number."));
        } catch (Exception ex) {
            return ResponseEntity.status(400).body(Map.of("message", "NGO registration error: " + ex.getMessage()));
        }
    }

    // =========================================================
    // ADMIN NGO GOVERNANCE & REVIEW PORTAL
    // =========================================================

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingNgos(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(
            userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.NGO && "PENDING".equalsIgnoreCase(u.getNgoVerificationStatus()))
                .map(com.foodbridge.auth.dto.UserResponse::from)
                .toList()
        );
    }

    @GetMapping("/review-list")
    public ResponseEntity<?> getNgoReviewList(Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        java.util.List<AppUser> ngos = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.NGO)
                .toList();

        java.util.List<Map<String, Object>> response = ngos.stream().map(u -> {
            Map<String, Object> item = new java.util.HashMap<>();
            item.put("id", u.getId());
            item.put("username", u.getUsername());
            item.put("email", u.getEmail());
            item.put("ngoName", u.getNgoName() != null ? u.getNgoName() : u.getOrganizationName());
            item.put("contactPerson", u.getAuthorizedPersonName() != null ? u.getAuthorizedPersonName() : u.getFullName());
            item.put("phone", u.getPhone());
            item.put("address", u.getAddress());
            item.put("registrationNumber", u.getRegistrationNumber());
            item.put("certificateUrl", u.getCertificateUrl());
            item.put("accountStatus", u.getStatus() != null ? u.getStatus() : "ACTIVE");
            item.put("status", u.getStatus() != null ? u.getStatus() : "ACTIVE");
            item.put("ngoVerificationStatus", u.getNgoVerificationStatus() != null ? u.getNgoVerificationStatus() : "PENDING");
            item.put("createdAt", u.getCreatedAt());
            item.put("tokenVersion", u.getTokenVersion() != null ? u.getTokenVersion() : 1);

            java.util.List<NgoVerificationAuditLog> logs = auditLogRepository.findByNgoIdOrderByCreatedAtDesc(u.getId());
            item.put("reviewHistory", logs);
            item.put("latestReview", logs.isEmpty() ? null : logs.get(0));
            return item;
        }).toList();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/review-history")
    public ResponseEntity<?> getNgoReviewHistory(@PathVariable Long id, Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(auditLogRepository.findByNgoIdOrderByCreatedAtDesc(id));
    }

    @PutMapping("/{id}/verification-status")
    public ResponseEntity<?> updateVerificationStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: ADMIN role required"));
        }

        AppUser ngo = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("NGO account not found: " + id));
        if (ngo.getRole() != Role.NGO) {
            return ResponseEntity.badRequest().body(Map.of("message", "User is not an NGO"));
        }

        String rawAction = body != null && body.containsKey("action") ? String.valueOf(body.get("action")).trim().toUpperCase() : "VERIFY";
        String reason = body != null && body.containsKey("reason") ? String.valueOf(body.get("reason")).trim() : null;

        String oldStatus = ngo.getNgoVerificationStatus() != null ? ngo.getNgoVerificationStatus() : "PENDING";
        String newStatus;

        switch (rawAction) {
            case "VERIFY":
            case "APPROVE":
            case "RESTORE_VERIFIED":
                newStatus = "VERIFIED";
                ngo.setStatus("ACTIVE");
                ngo.setNgoVerificationStatus("VERIFIED");
                break;
            case "REJECT":
                newStatus = "REJECTED";
                ngo.setNgoVerificationStatus("REJECTED");
                // Increment token version to revoke any existing active tokens
                ngo.setTokenVersion((ngo.getTokenVersion() != null ? ngo.getTokenVersion() : 1) + 1);
                break;
            case "SUSPEND":
                newStatus = "SUSPENDED";
                ngo.setStatus("SUSPENDED");
                ngo.setNgoVerificationStatus("SUSPENDED");
                // Increment token version to immediately revoke active sessions
                ngo.setTokenVersion((ngo.getTokenVersion() != null ? ngo.getTokenVersion() : 1) + 1);
                break;
            case "RESTORE_PENDING":
                newStatus = "PENDING";
                ngo.setStatus("ACTIVE");
                ngo.setNgoVerificationStatus("PENDING");
                break;
            case "ARCHIVE":
                newStatus = "ARCHIVED";
                ngo.setStatus("ARCHIVED");
                ngo.setNgoVerificationStatus("SUSPENDED");
                ngo.setTokenVersion((ngo.getTokenVersion() != null ? ngo.getTokenVersion() : 1) + 1);
                break;
            default:
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid action: " + rawAction));
        }

        AppUser saved = userRepository.save(ngo);

        String adminUsername = authentication != null ? authentication.getName() : "ADMIN";
        Long adminId = null;
        if (authentication != null) {
            Optional<AppUser> adminUser = userRepository.findByEmailIgnoreCase(authentication.getName())
                    .or(() -> userRepository.findByUsernameIgnoreCase(authentication.getName()));
            if (adminUser.isPresent()) {
                adminId = adminUser.get().getId();
            }
        }

        NgoVerificationAuditLog auditEntry = new NgoVerificationAuditLog(
                saved.getId(),
                adminId,
                adminUsername,
                oldStatus,
                newStatus,
                reason != null && !reason.isBlank() ? reason : "Status changed by administrator to " + newStatus,
                rawAction
        );
        auditLogRepository.save(auditEntry);

        return ResponseEntity.ok(Map.of(
            "message", "NGO verification status updated to " + newStatus,
            "ngo", com.foodbridge.auth.dto.UserResponse.from(saved),
            "auditLog", auditEntry
        ));
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveNgo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body, Authentication authentication) {
        return updateVerificationStatus(id, body, authentication);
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