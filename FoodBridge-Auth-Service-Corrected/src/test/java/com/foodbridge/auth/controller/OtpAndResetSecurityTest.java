package com.foodbridge.auth.controller;

import com.foodbridge.auth.dto.*;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.security.JwtUtil;
import com.foodbridge.auth.security.RateLimiterService;
import com.foodbridge.auth.service.EmailService;
import com.foodbridge.auth.service.SmsService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class OtpAndResetSecurityTest {

    private AppUserRepository userRepository;
    private PasswordEncoder passwordEncoder;
    private AuthenticationManager authenticationManager;
    private JwtUtil jwtUtil;
    private EmailService emailService;
    private SmsService smsService;
    private RateLimiterService rateLimiterService;
    private HttpServletRequest httpRequest;

    private AuthController authController;
    private InternalAuthController internalAuthController;

    @BeforeEach
    void setUp() {
        userRepository = mock(AppUserRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        authenticationManager = mock(AuthenticationManager.class);
        jwtUtil = mock(JwtUtil.class);
        emailService = mock(EmailService.class);
        smsService = mock(SmsService.class);
        rateLimiterService = mock(RateLimiterService.class);
        httpRequest = mock(HttpServletRequest.class);

        when(rateLimiterService.isAllowed(anyString(), anyInt(), anyLong())).thenReturn(true);
        when(httpRequest.getHeader("X-Forwarded-For")).thenReturn(null);
        when(httpRequest.getRemoteAddr()).thenReturn("127.0.0.1");

        authController = new AuthController(
                userRepository,
                passwordEncoder,
                authenticationManager,
                jwtUtil,
                emailService,
                smsService,
                rateLimiterService
        );

        internalAuthController = new InternalAuthController(userRepository);
        ReflectionTestUtils.setField(internalAuthController, "internalSecret", "test-secret-key");
    }

    private String computeSha256(String input) throws Exception {
        Method m = AuthController.class.getDeclaredMethod("hashSha256", String.class);
        m.setAccessible(true);
        return (String) m.invoke(authController, input);
    }

    @Test
    @DisplayName("1. Valid OTP verification succeeds and stores SHA-256 hashed token, clearing OTP")
    void testValidOtpVerification() throws Exception {
        AppUser user = new AppUser();
        user.setId(1L);
        user.setEmail("user@example.com");
        String rawOtp = "123456";
        user.setOtpHash(passwordEncoder.encode(rawOtp));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(0);

        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        VerifyOtpRequest request = new VerifyOtpRequest();
        request.setEmail("user@example.com");
        request.setOtp("123456");

        ResponseEntity<?> response = authController.verifyOtp(request, httpRequest);

        assertEquals(200, response.getStatusCode().value());
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertTrue((Boolean) body.get("success"));
        String rawResetToken = (String) body.get("resetToken");
        assertNotNull(rawResetToken);

        // Verify OTP state is cleared and reset token hash is saved
        assertNull(user.getOtpHash());
        assertNull(user.getOtpExpiry());
        assertEquals(0, user.getOtpAttempts());
        assertNotNull(user.getResetTokenHash());
        assertEquals(computeSha256(rawResetToken), user.getResetTokenHash());
    }

    @Test
    @DisplayName("2. Invalid OTP is rejected and increments attempt count")
    void testInvalidOtpRejected() {
        AppUser user = new AppUser();
        user.setId(2L);
        user.setEmail("user2@example.com");
        user.setOtpHash(passwordEncoder.encode("123456"));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(1);

        when(userRepository.findByEmailIgnoreCase("user2@example.com")).thenReturn(Optional.of(user));

        VerifyOtpRequest request = new VerifyOtpRequest();
        request.setEmail("user2@example.com");
        request.setOtp("999999"); // wrong

        ResponseEntity<?> response = authController.verifyOtp(request, httpRequest);

        assertEquals(400, response.getStatusCode().value());
        assertEquals(2, user.getOtpAttempts());
        assertNotNull(user.getOtpHash());
    }

    @Test
    @DisplayName("3. Expired OTP is rejected and OTP state is cleared")
    void testExpiredOtpRejected() {
        AppUser user = new AppUser();
        user.setId(3L);
        user.setEmail("expired@example.com");
        user.setOtpHash(passwordEncoder.encode("123456"));
        user.setOtpExpiry(LocalDateTime.now().minusMinutes(1)); // expired
        user.setOtpAttempts(0);

        when(userRepository.findByEmailIgnoreCase("expired@example.com")).thenReturn(Optional.of(user));

        VerifyOtpRequest request = new VerifyOtpRequest();
        request.setEmail("expired@example.com");
        request.setOtp("123456");

        ResponseEntity<?> response = authController.verifyOtp(request, httpRequest);

        assertEquals(400, response.getStatusCode().value());
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertTrue(((String) body.get("message")).contains("expired"));
        assertNull(user.getOtpHash());
    }

    @Test
    @DisplayName("4. Reaching 5 failed OTP attempts locks out and clears OTP")
    void testLockoutAfterMaxAttempts() {
        AppUser user = new AppUser();
        user.setId(4L);
        user.setEmail("lockout@example.com");
        user.setOtpHash(passwordEncoder.encode("123456"));
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(4); // 4th failed attempt already

        when(userRepository.findByEmailIgnoreCase("lockout@example.com")).thenReturn(Optional.of(user));

        VerifyOtpRequest request = new VerifyOtpRequest();
        request.setEmail("lockout@example.com");
        request.setOtp("000000"); // 5th failed attempt

        ResponseEntity<?> response = authController.verifyOtp(request, httpRequest);

        assertEquals(400, response.getStatusCode().value());
        // OTP hash cleared on reaching 5 failed attempts
        assertNull(user.getOtpHash());
        assertNull(user.getOtpExpiry());
        assertEquals(0, user.getOtpAttempts());
    }

    @Test
    @DisplayName("5. Password reset succeeds with valid SHA-256 token, clears token, and bumps tokenVersion")
    void testPasswordResetSuccess() throws Exception {
        String rawToken = "my-secret-reset-token-uuid";
        String hashedToken = computeSha256(rawToken);

        AppUser user = new AppUser();
        user.setId(5L);
        user.setEmail("reset@example.com");
        user.setPassword(passwordEncoder.encode("OldPassword123!"));
        user.setResetTokenHash(hashedToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(10));
        user.setTokenVersion(1);

        when(userRepository.findByResetTokenHash(hashedToken)).thenReturn(Optional.of(user));
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setResetToken(rawToken);
        request.setNewPassword("NewSecurePass123!");

        ResponseEntity<?> response = authController.resetPassword(request, httpRequest);

        assertEquals(200, response.getStatusCode().value());
        // Verify state is cleared and password updated
        assertNull(user.getResetTokenHash());
        assertNull(user.getResetTokenExpiry());
        assertEquals(2, user.getTokenVersion());
        assertTrue(passwordEncoder.matches("NewSecurePass123!", user.getPassword()));
    }

    @Test
    @DisplayName("6. Token reuse is rejected (single use only)")
    void testTokenReuseRejected() throws Exception {
        String rawToken = "reused-token";
        String hashedToken = computeSha256(rawToken);

        // Database no longer has the token because it was already cleared
        when(userRepository.findByResetTokenHash(hashedToken)).thenReturn(Optional.empty());

        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setResetToken(rawToken);
        request.setNewPassword("AnotherPass123!");

        ResponseEntity<?> response = authController.resetPassword(request, httpRequest);

        assertEquals(400, response.getStatusCode().value());
        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertTrue(((String) body.get("message")).contains("Invalid reset token"));
    }

    @Test
    @DisplayName("7. Account enumeration prevention on forgot-password and resend-otp")
    void testAccountEnumerationPrevented() {
        // Non-existent email
        when(userRepository.findByEmailIgnoreCase("nonexistent@example.com")).thenReturn(Optional.empty());

        // Existing email
        AppUser existingUser = new AppUser();
        existingUser.setId(7L);
        existingUser.setEmail("existing@example.com");
        when(userRepository.findByEmailIgnoreCase("existing@example.com")).thenReturn(Optional.of(existingUser));
        when(emailService.sendOtpEmail(anyString(), anyString())).thenReturn(true);

        ForgotPasswordRequest reqMissing = new ForgotPasswordRequest();
        reqMissing.setEmail("nonexistent@example.com");

        ForgotPasswordRequest reqExisting = new ForgotPasswordRequest();
        reqExisting.setEmail("existing@example.com");

        ResponseEntity<?> resMissing = authController.forgotPassword(reqMissing, httpRequest);
        ResponseEntity<?> resExisting = authController.forgotPassword(reqExisting, httpRequest);

        assertEquals(200, resMissing.getStatusCode().value());
        assertEquals(200, resExisting.getStatusCode().value());

        Map<?, ?> bodyMissing = (Map<?, ?>) resMissing.getBody();
        Map<?, ?> bodyExisting = (Map<?, ?>) resExisting.getBody();

        // Identical generic messages returned to prevent enumeration
        assertEquals(bodyMissing.get("message"), bodyExisting.get("message"));
    }

    @Test
    @DisplayName("8. Plaintext OTP comparison is not accepted if hash does not match")
    void testPlaintextCompatibilityRemoved() {
        AppUser user = new AppUser();
        user.setId(8L);
        user.setEmail("plain@example.com");
        // Pretend legacy column somehow contained raw "123456" instead of bcrypt hash
        user.setOtpHash("123456");
        user.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        user.setOtpAttempts(0);

        when(userRepository.findByEmailIgnoreCase("plain@example.com")).thenReturn(Optional.of(user));

        VerifyOtpRequest request = new VerifyOtpRequest();
        request.setEmail("plain@example.com");
        request.setOtp("123456");

        ResponseEntity<?> response = authController.verifyOtp(request, httpRequest);

        // BCrypt fails to match raw plaintext without valid salt/header, strictly rejected
        assertEquals(400, response.getStatusCode().value());
    }

    @Test
    @DisplayName("9. Internal introspection validates user active status and token version")
    void testInternalIntrospection() {
        AppUser user = new AppUser();
        user.setId(10L);
        user.setEmail("introspect@example.com");
        user.setStatus("ACTIVE");
        user.setRole(Role.DONOR);
        user.setTokenVersion(2);

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));

        // 1. Invalid secret -> 403
        ResponseEntity<?> invalidSecretRes = internalAuthController.introspect(
                "wrong-key",
                Map.of("userId", 10L, "tokenVersion", 2)
        );
        assertEquals(403, invalidSecretRes.getStatusCode().value());

        // 2. Valid secret and matching version -> valid = true
        ResponseEntity<?> validRes = internalAuthController.introspect(
                "test-secret-key",
                Map.of("userId", 10L, "tokenVersion", 2)
        );
        assertEquals(200, validRes.getStatusCode().value());
        Map<?, ?> validBody = (Map<?, ?>) validRes.getBody();
        assertTrue((Boolean) validBody.get("valid"));
        assertTrue((Boolean) validBody.get("active"));

        // 3. Old token version -> valid = false, tokenVersionValid = false
        ResponseEntity<?> oldVersionRes = internalAuthController.introspect(
                "test-secret-key",
                Map.of("userId", 10L, "tokenVersion", 1)
        );
        assertEquals(200, oldVersionRes.getStatusCode().value());
        Map<?, ?> oldBody = (Map<?, ?>) oldVersionRes.getBody();
        assertFalse((Boolean) oldBody.get("valid"));
        assertFalse((Boolean) oldBody.get("tokenVersionValid"));

        // 4. Suspended user -> valid = false, active = false
        user.setStatus("SUSPENDED");
        ResponseEntity<?> suspendedRes = internalAuthController.introspect(
                "test-secret-key",
                Map.of("userId", 10L, "tokenVersion", 2)
        );
        assertEquals(200, suspendedRes.getStatusCode().value());
        Map<?, ?> suspendedBody = (Map<?, ?>) suspendedRes.getBody();
        assertFalse((Boolean) suspendedBody.get("valid"));
        assertFalse((Boolean) suspendedBody.get("active"));
        assertEquals("SUSPENDED", suspendedBody.get("status"));

        // 5. Explicit REJECTED user in Auth -> returns status and accountStatus = REJECTED, active = false
        user.setStatus("REJECTED");
        ResponseEntity<?> rejectedRes = internalAuthController.introspect(
                "test-secret-key",
                Map.of("userId", 10L, "tokenVersion", 2)
        );
        assertEquals(200, rejectedRes.getStatusCode().value());
        Map<?, ?> rejectedBody = (Map<?, ?>) rejectedRes.getBody();
        assertFalse((Boolean) rejectedBody.get("valid"));
        assertFalse((Boolean) rejectedBody.get("active"));
        assertEquals("REJECTED", rejectedBody.get("status"));
        assertEquals("REJECTED", rejectedBody.get("accountStatus"));
    }
}
