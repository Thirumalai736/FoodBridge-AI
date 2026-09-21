package com.foodbridge.auth.controller;

import com.foodbridge.auth.service.EmailService;
import com.foodbridge.auth.service.SmsService;
import com.foodbridge.auth.dto.*;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.security.JwtUtil;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final AppUserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;
    private final SmsService smsService;
    private final com.foodbridge.auth.security.RateLimiterService rateLimiterService;

    public AuthController(
            AppUserRepository repository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtUtil jwtUtil,
            EmailService emailService,
            SmsService smsService,
            com.foodbridge.auth.security.RateLimiterService rateLimiterService) {

        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.emailService = emailService;
        this.smsService = smsService;
        this.rateLimiterService = rateLimiterService;
    }

    private String getClientIp(jakarta.servlet.http.HttpServletRequest request) {
        if (request == null) return "unknown";
        String remoteAddr = request.getRemoteAddr() != null ? request.getRemoteAddr().trim() : "unknown";
        String xfHeader = request.getHeader("X-Forwarded-For");
        if (xfHeader == null || xfHeader.isBlank()) {
            return sanitizeIp(remoteAddr);
        }
        if (isTrustedProxy(remoteAddr)) {
            String clientIp = xfHeader.split(",")[0].trim();
            return sanitizeIp(clientIp);
        }
        return sanitizeIp(remoteAddr);
    }

    private static boolean isTrustedProxy(String ip) {
        if (ip == null || ip.isBlank()) return false;
        return ip.equals("127.0.0.1") || ip.equals("0:0:0:0:0:0:0:1") || ip.equals("::1")
                || ip.startsWith("10.") || ip.startsWith("172.16.") || ip.startsWith("172.17.")
                || ip.startsWith("172.18.") || ip.startsWith("172.19.") || ip.startsWith("172.20.")
                || ip.startsWith("172.21.") || ip.startsWith("172.22.") || ip.startsWith("172.23.")
                || ip.startsWith("172.24.") || ip.startsWith("172.25.") || ip.startsWith("172.26.")
                || ip.startsWith("172.27.") || ip.startsWith("172.28.") || ip.startsWith("172.29.")
                || ip.startsWith("172.30.") || ip.startsWith("172.31.") || ip.startsWith("192.168.");
    }

    private static String sanitizeIp(String ip) {
        if (ip == null || ip.isBlank()) return "unknown";
        String cleaned = ip.replaceAll("[^a-zA-Z0-9.:]", "");
        return cleaned.isEmpty() ? "unknown" : (cleaned.length() > 64 ? cleaned.substring(0, 64) : cleaned);
    }

    private static String generateSecureOtp() {
        int number = SECURE_RANDOM.nextInt(900_000) + 100_000;
        return String.valueOf(number);
    }

    public static boolean isPasswordStrong(String password) {
        if (password == null || password.length() < 8) return false;
        boolean hasLetter = false;
        boolean hasDigitOrSpecial = false;
        for (char c : password.toCharArray()) {
            if (Character.isLetter(c)) hasLetter = true;
            else if (!Character.isWhitespace(c)) hasDigitOrSpecial = true;
        }
        return hasLetter && hasDigitOrSpecial;
    }

    private static String maskEmail(String email) {
        if (email == null || !email.contains("@")) return email;
        String[] parts = email.split("@");
        String u = parts[0];
        String d = parts[1];
        if (u.length() <= 2) {
            return u.charAt(0) + "***@" + d;
        }
        return u.charAt(0) + "***" + u.charAt(u.length() - 1) + "@" + d;
    }

    private static String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) return phone;
        int len = phone.length();
        return "*".repeat(Math.max(0, len - 4)) + phone.substring(len - 4);
    }

    // =========================================================
    // REGISTER
    // =========================================================

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("reg:" + ip, 15, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many registration attempts. Please wait a minute and try again."));
        }

        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Registration request cannot be empty."));
        }

        String username = request.getUsername() != null ? request.getUsername().trim() : null;
        if (username == null || username.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username is required."));
        }
        if (!username.matches("^[a-zA-Z0-9_.-]{3,30}$")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username must be 3-30 characters containing only letters, numbers, hyphens, or underscores."));
        }

        String email = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : null;
        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email address is required."));
        }
        if (!email.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid email address format."));
        }

        String rawPassword = request.getPassword();
        if (!isPasswordStrong(rawPassword)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 8 characters long and contain both letters and numbers/symbols."));
        }

        String roleStr = request.getRole() != null ? request.getRole().trim().toUpperCase() : null;
        if (roleStr == null || roleStr.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User role is required."));
        }

        Role role;
        try {
            role = Role.valueOf(roleStr);
        } catch (Exception ex) {
            return ResponseEntity.badRequest().body(Map.of("message", "Role must be DONOR, NGO or VOLUNTEER"));
        }

        if (role == Role.ADMIN) {
            return ResponseEntity.badRequest().body(Map.of("message", "ADMIN self-registration is not allowed"));
        }

        if (repository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.status(409).body(Map.of("message", "Email already registered"));
        }

        if (repository.existsByUsernameIgnoreCase(username)) {
            return ResponseEntity.status(409).body(Map.of("message", "Username already registered"));
        }

        Map<String, Object> d = request.getDetails() == null ? Collections.emptyMap() : request.getDetails();

        String rawRegNum = first(request.getRegistrationNumber(), str(d, "registrationNumber"));
        if (rawRegNum != null && !rawRegNum.isBlank()) {
            String cleanRegNum = rawRegNum.trim().toUpperCase();
            if (repository.existsByRegistrationNumberIgnoreCase(cleanRegNum)
                    || repository.findByRegistrationNumberIgnoreCase(cleanRegNum).isPresent()) {
                return ResponseEntity.status(409).body(Map.of(
                    "message", "This NGO registration number is already registered. Please log in or use another authorized registration number."
                ));
            }
        }

        AppUser user = new AppUser();
        user.setUsername(username);
        user.setFullName(first(request.getFullName(), str(d, "fullName"), username));
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);

        String rawPhone = first(
                request.getPhone(),
                request.getPhoneNumber(),
                request.getContactPhone(),
                str(d, "phone"),
                str(d, "mobileNumber"),
                str(d, "contactPhone")
        );
        if (rawPhone != null && !rawPhone.isBlank()) {
            String digits = rawPhone.replaceAll("[^0-9]", "");
            if (digits.length() >= 10) {
                user.setPhone(digits.substring(digits.length() - 10));
            } else {
                user.setPhone(digits);
            }
        }

        user.setVehicleType(first(request.getVehicleType(), str(d, "vehicleType")));
        user.setVehicleNumber(first(request.getVehicleNumber(), str(d, "vehicleNumber")));
        user.setOrganizationName(first(request.getOrganizationName(), str(d, "organizationName")));
        user.setContactPerson(first(request.getContactPerson(), str(d, "contactPerson")));
        user.setDonorType(first(request.getDonorType(), str(d, "donorType")));
        user.setNgoName(first(request.getNgoName(), str(d, "ngoName")));
        user.setRegistrationNumber(first(request.getRegistrationNumber(), str(d, "registrationNumber")));
        user.setAuthorizedPersonName(first(request.getAuthorizedPersonName(), str(d, "authorizedPersonName")));
        user.setCapacityKg(firstInt(request.getCapacityKg(), d.get("capacityKg")));
        user.setAddress(first(request.getAddress(), str(d, "address"), str(d, "formattedAddress")));
        user.setLatitude(firstDouble(request.getLatitude(), d.get("latitude")));
        user.setLongitude(firstDouble(request.getLongitude(), d.get("longitude")));
        user.setProfilePhoto(first(request.getProfilePhoto(), str(d, "profilePhoto")));
        user.setIdNumber(first(request.getIdNumber(), str(d, "idNumber")));
        user.setCertificateUrl(first(str(d, "certificateUrl"), str(d, "registrationCertificate"), str(d, "certificate")));

        // On registration: accountStatus = ACTIVE; for NGO, ngoVerificationStatus = PENDING
        if (role == Role.NGO) {
            user.setStatus("ACTIVE");
            user.setNgoVerificationStatus("PENDING");
        } else {
            user.setStatus("ACTIVE");
        }

        try {
            AppUser saved = repository.save(user);
            return ResponseEntity.status(201).body(
                    Map.of(
                            "message", role == Role.NGO ? "NGO registered successfully. Account is active with verification pending admin review." : "Registration successful",
                            "user", UserResponse.from(saved)
                    )
            );
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            String cause = ex.getRootCause() != null ? ex.getRootCause().getMessage() : ex.getMessage();
            if (cause != null && (cause.contains("profile_photo") || cause.contains("too long") || cause.contains("Data truncation") || cause.contains("22001") || cause.contains("1406"))) {
                return ResponseEntity.status(400).body(
                        Map.of("message", "Registration failed: Profile photo or input data exceeds maximum allowed size.")
                );
            }
            if (cause != null && (cause.contains("registration_number") || cause.contains("registrationNumber") || cause.contains("uk_fb_users_registration_number"))) {
                return ResponseEntity.status(409).body(Map.of("message", "This NGO registration number is already registered. Please log in or use another authorized registration number."));
            }
            if (rawRegNum != null && !rawRegNum.isBlank() && repository.existsByRegistrationNumberIgnoreCase(rawRegNum.trim().toUpperCase())) {
                return ResponseEntity.status(409).body(Map.of("message", "This NGO registration number is already registered. Please log in or use another authorized registration number."));
            }
            if (repository.existsByEmailIgnoreCase(email)) {
                return ResponseEntity.status(409).body(Map.of("message", "Email already registered"));
            }
            if (repository.existsByUsernameIgnoreCase(username)) {
                return ResponseEntity.status(409).body(Map.of("message", "Username already registered"));
            }
            return ResponseEntity.status(409).body(
                    Map.of("message", "Registration conflict: " + (cause != null ? cause : "Data constraint error"))
            );
        } catch (Exception ex) {
            return ResponseEntity.status(400).body(
                    Map.of("message", "Registration error: " + ex.getMessage())
            );
        }
    }



    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody LoginRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {

        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("login:" + ip, 15, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many login attempts. Please wait a minute and try again."));
        }

        String login = first(
                request.getEmail(),
                request.getIdentifier(),
                request.getUsername()
        );

        if (login == null || login.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Email, username, or identifier is required")
            );
        }

        String identifier = login.trim();

        AppUser user = repository
                .findByEmailIgnoreCase(identifier)
                .or(() -> repository.findByUsernameIgnoreCase(identifier))
                .or(() -> repository.findFirstByPhone(identifier))
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(401).body(
                    Map.of("message", "Invalid email/username or password")
            );
        }

        String status = user.getStatus() != null ? user.getStatus().trim().toUpperCase() : "ACTIVE";
        if ("SUSPENDED".equalsIgnoreCase(status)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Your account has been suspended. Please contact administrator.")
            );
        }
        if ("ARCHIVED".equalsIgnoreCase(status)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Your account has been archived. Please contact administrator.")
            );
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            return ResponseEntity.status(401).body(
                    Map.of("message", "Invalid email/username or password")
            );
        }

        String roleStr = user.getRole() != null ? user.getRole().name() : "DONOR";

        String token = jwtUtil.generateToken(
                user.getEmail(),
                user.getId(),
                roleStr,
                user.getStatus(),
                user.getTokenVersion(),
                user.getNgoVerificationStatus()
        );

        return ResponseEntity.ok(
                new AuthResponse(
                        token,
                        UserResponse.from(user)
                )
        );
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("fp:" + ip, 10, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many password recovery attempts. Please wait a minute and try again."));
        }

        String value = request != null ? request.getResolvedValue() : null;
        String method = request != null && request.getMethod() != null ? request.getMethod().trim().toLowerCase() : "email";

        if (value == null || value.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email or mobile number is required"));
        }

        AppUser user = null;
        if ("mobile".equals(method)) {
            user = repository.findFirstByPhone(value).orElse(null);
            if (user == null) {
                user = repository.findByEmailIgnoreCase(value)
                        .or(() -> repository.findByUsernameIgnoreCase(value))
                        .orElse(null);
            }
        } else {
            user = repository.findByEmailIgnoreCase(value)
                    .or(() -> repository.findByUsernameIgnoreCase(value))
                    .or(() -> repository.findFirstByPhone(value))
                    .orElse(null);
        }

        // Generic response to prevent account enumeration
        String genericMsg = "If an active account matches the details provided, a verification code has been dispatched.";
        String masked = "mobile".equalsIgnoreCase(method) ? maskPhone(value) : maskEmail(value);

        if (user == null) {
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : "provided destination",
                "expiresInSeconds", 300
            ));
        }

        String otp = generateSecureOtp();
        user.setOtpHash(passwordEncoder.encode(otp));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(0);
        repository.save(user);

        if ("mobile".equalsIgnoreCase(method)) {
            boolean smsSent = smsService.sendOtpSms(user.getPhone(), otp);
            if (!smsSent) {
                return ResponseEntity.status(400).body(
                    Map.of("message", "SMS provider configuration is required for Mobile OTP. Please choose Registered Email recovery option.")
                );
            }
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : maskPhone(user.getPhone()),
                "expiresInSeconds", 300
            ));
        } else {
            boolean emailSent = emailService.sendOtpEmail(user.getEmail(), otp);
            if (!emailSent) {
                return ResponseEntity.status(500).body(
                    Map.of("message", "Unable to send OTP email to " + maskEmail(user.getEmail()) + ". Please verify SMTP email settings or try again.")
                );
            }
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : maskEmail(user.getEmail()),
                "expiresInSeconds", 300
            ));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody VerifyOtpRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("vo:" + ip, 15, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many verification attempts. Please wait a minute and try again."));
        }

        String value = request != null ? request.getResolvedValue() : null;
        String inputOtp = request != null && request.getOtp() != null ? request.getOtp().trim() : "";

        if (value == null || value.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email, username, or mobile number is required"));
        }

        if (inputOtp.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "OTP code is required"));
        }

        AppUser user = repository.findByEmailIgnoreCase(value)
                .or(() -> repository.findByUsernameIgnoreCase(value))
                .or(() -> repository.findFirstByPhone(value))
                .orElse(null);

        // Prevent account enumeration
        if (user == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid verification request or OTP code."));
        }

        if (user.getOtpHash() == null || user.getOtpExpiry() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "No active OTP request found. Please request a new OTP."));
        }

        if (LocalDateTime.now().isAfter(user.getOtpExpiry())) {
            user.setOtpHash(null);
            user.setOtpExpiry(null);
            user.setOtpAttempts(0);
            repository.save(user);
            return ResponseEntity.badRequest().body(Map.of("message", "OTP has expired. Please request a new OTP."));
        }

        int attempts = user.getOtpAttempts() != null ? user.getOtpAttempts() : 0;
        if (attempts >= 5) {
            user.setOtpHash(null);
            user.setOtpExpiry(null);
            user.setOtpAttempts(0);
            repository.save(user);
            return ResponseEntity.badRequest().body(Map.of("message", "Maximum OTP verification attempts exceeded. Please request a new OTP."));
        }

        boolean matches = passwordEncoder.matches(inputOtp, user.getOtpHash());
        if (!matches) {
            int newAttempts = attempts + 1;
            user.setOtpAttempts(newAttempts);
            if (newAttempts >= 5) {
                user.setOtpHash(null);
                user.setOtpExpiry(null);
                user.setOtpAttempts(0);
            }
            repository.save(user);
            int remaining = 5 - newAttempts;
            return ResponseEntity.badRequest().body(Map.of(
                "message", "Invalid OTP code. " + (remaining > 0 ? remaining + " attempt(s) remaining." : "Maximum attempts reached. Please request a new OTP.")
            ));
        }

        String rawResetToken = UUID.randomUUID().toString();
        String hashedToken = hashSha256(rawResetToken);
        user.setResetTokenHash(hashedToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(10));
        user.setOtpHash(null);
        user.setOtpExpiry(null);
        user.setOtpAttempts(0);
        repository.save(user);

        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "OTP verified successfully",
            "resetToken", rawResetToken
        ));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<?> resendOtp(@RequestBody ResendOtpRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("ro:" + ip, 10, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many OTP resend attempts. Please wait a minute and try again."));
        }

        String value = request != null ? request.getResolvedValue() : null;
        String method = request != null && request.getMethod() != null ? request.getMethod().trim().toLowerCase() : "email";

        if (value == null || value.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email, username, or mobile number is required"));
        }

        AppUser user = repository.findByEmailIgnoreCase(value)
                .or(() -> repository.findByUsernameIgnoreCase(value))
                .or(() -> repository.findFirstByPhone(value))
                .orElse(null);

        String genericMsg = "If an active account matches the details provided, a verification code has been dispatched.";
        String masked = "mobile".equalsIgnoreCase(method) ? maskPhone(value) : maskEmail(value);

        if (user == null) {
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : "provided destination",
                "expiresInSeconds", 300
            ));
        }

        if (user.getOtpExpiry() != null) {
            LocalDateTime otpCreatedAt = user.getOtpExpiry().minusMinutes(5);
            if (LocalDateTime.now().isBefore(otpCreatedAt.plusSeconds(30))) {
                return ResponseEntity.badRequest().body(Map.of("message", "Please wait 30 seconds before requesting a new OTP."));
            }
        }

        String otp = generateSecureOtp();
        user.setOtpHash(passwordEncoder.encode(otp));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(0);
        repository.save(user);

        if ("mobile".equalsIgnoreCase(method)) {
            boolean smsSent = smsService.sendOtpSms(user.getPhone(), otp);
            if (!smsSent) {
                return ResponseEntity.status(400).body(
                    Map.of("message", "SMS provider configuration is required for Mobile OTP. Please choose Registered Email recovery option.")
                );
            }
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : maskPhone(user.getPhone()),
                "expiresInSeconds", 300
            ));
        } else {
            boolean emailSent = emailService.sendOtpEmail(user.getEmail(), otp);
            if (!emailSent) {
                return ResponseEntity.status(500).body(
                    Map.of("message", "Unable to send OTP email to " + maskEmail(user.getEmail()) + ". Please verify SMTP email settings or try again.")
                );
            }
            return ResponseEntity.ok(Map.of(
                "success", true,
                "message", genericMsg,
                "maskedDestination", masked != null ? masked : maskEmail(user.getEmail()),
                "expiresInSeconds", 300
            ));
        }
    }

    // =========================================================
    // RESET PASSWORD
    // =========================================================

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(
            @RequestBody ResetPasswordRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {

        String ip = getClientIp(httpRequest);
        if (!rateLimiterService.isAllowed("rp:" + ip, 10, 60)) {
            return ResponseEntity.status(429).body(Map.of("message", "Too many reset attempts. Please wait a minute and try again."));
        }

        if (request == null || request.getResetToken() == null ||
                request.getResetToken().isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of(
                            "message",
                            "Reset token is required"
                    )
            );
        }

        if (!isPasswordStrong(request.getNewPassword())) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "message",
                            "Password must be at least 8 characters long and contain both letters and numbers/symbols."
                    )
            );
        }

        String rawToken = request.getResetToken().trim();
        String hashedToken = hashSha256(rawToken);
        AppUser user = repository.findByResetTokenHash(hashedToken).orElse(null);

        if (user == null) {
            return ResponseEntity.status(400).body(
                    Map.of(
                            "message",
                            "Invalid reset token"
                    )
            );
        }

        if (user.getResetTokenExpiry() == null ||
                LocalDateTime.now().isAfter(user.getResetTokenExpiry())) {
            user.setResetTokenHash(null);
            user.setResetTokenExpiry(null);
            repository.save(user);
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "message",
                            "Reset token has expired"
                    )
            );
        }

        // Encrypt new password
        user.setPassword(
                passwordEncoder.encode(
                        request.getNewPassword()
                )
        );

        // Remove reset token after successful reset and clear state, increment token version
        user.setResetTokenHash(null);
        user.setResetTokenExpiry(null);
        user.setOtpHash(null);
        user.setOtpExpiry(null);
        user.setOtpAttempts(0);
        user.setTokenVersion(user.getTokenVersion() + 1);

        repository.save(user);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Password reset successfully"
                )
        );
    }

    private String hashSha256(String input) {
        if (input == null) return null;
        try {
            java.security.MessageDigest digest = java.security.MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 algorithm not available", e);
        }
    }

    // =========================================================
    // HELPER METHODS
    // =========================================================

    private static String str(
            Map<String, Object> map,
            String key) {

        Object value = map.get(key);

        return value == null
                ? null
                : String.valueOf(value);
    }

    private static String first(
            String... values) {

        for (String value : values) {

            if (value != null &&
                    !value.isBlank()) {

                return value.trim();
            }
        }

        return null;
    }

    private static Integer firstInt(
            Integer direct,
            Object value) {

        if (direct != null) {
            return direct;
        }

        if (value == null) {
            return null;
        }

        try {

            return Integer.valueOf(
                    String.valueOf(value)
            );

        } catch (Exception e) {

            return null;
        }
    }

    private static Double firstDouble(
            Double direct,
            Object value) {

        if (direct != null) {
            return direct;
        }

        if (value == null) {
            return null;
        }

        try {

            return Double.valueOf(
                    String.valueOf(value)
            );

        } catch (Exception e) {

            return null;
        }
    }

    @ExceptionHandler(org.springframework.web.bind.MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidationExceptions(org.springframework.web.bind.MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .reduce((a, b) -> a + "; " + b)
                .orElse("Validation error");
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleGeneralExceptions(Exception ex) {
        return ResponseEntity.status(400).body(Map.of("message", "Request failed: " + ex.getMessage()));
    }
}