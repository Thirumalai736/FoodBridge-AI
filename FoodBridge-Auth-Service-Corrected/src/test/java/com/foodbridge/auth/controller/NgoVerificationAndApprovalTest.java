package com.foodbridge.auth.controller;

import com.foodbridge.auth.dto.LoginRequest;
import com.foodbridge.auth.dto.NgoRegistrationRequest;
import com.foodbridge.auth.dto.NgoVerifyRequest;
import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.AuthorizedNgo;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import com.foodbridge.auth.repository.AuthorizedNgoRepository;
import com.foodbridge.auth.security.JwtUtil;
import com.foodbridge.auth.security.RateLimiterService;
import com.foodbridge.auth.service.EmailService;
import com.foodbridge.auth.service.SmsService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class NgoVerificationAndApprovalTest {

    private AppUserRepository userRepository;
    private AuthorizedNgoRepository authorizedNgoRepository;
    private com.foodbridge.auth.repository.NgoVerificationAuditLogRepository auditLogRepository;
    private PasswordEncoder passwordEncoder;
    private NgoController ngoController;
    private AuthController authController;
    private JwtUtil jwtUtil;
    private RateLimiterService rateLimiterService;
    private HttpServletRequest httpRequest;
    private Authentication adminAuth;

    @BeforeEach
    void setUp() {
        userRepository = mock(AppUserRepository.class);
        authorizedNgoRepository = mock(AuthorizedNgoRepository.class);
        auditLogRepository = mock(com.foodbridge.auth.repository.NgoVerificationAuditLogRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        ngoController = new NgoController(userRepository, authorizedNgoRepository, passwordEncoder, auditLogRepository);

        jwtUtil = mock(JwtUtil.class);
        rateLimiterService = mock(RateLimiterService.class);
        httpRequest = mock(HttpServletRequest.class);
        EmailService emailService = mock(EmailService.class);
        SmsService smsService = mock(SmsService.class);
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);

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

        adminAuth = mock(Authentication.class);
        when(adminAuth.getName()).thenReturn("admin_user");
        doReturn(Collections.singletonList(new SimpleGrantedAuthority("ROLE_ADMIN")))
                .when(adminAuth).getAuthorities();
    }

    @Test
    @DisplayName("1. New active registration number verification succeeds and returns all authoritative details")
    void testActiveRegistrationNumberVerificationSucceeds() {
        AuthorizedNgo authNgo = new AuthorizedNgo(
                "NGO-10001",
                "Akshaya Patra Foundation",
                "Madhu Pandit Dasa",
                "akshaya@example.org",
                "9876543210",
                "Rajajinagar, Bengaluru",
                "ACTIVE"
        );

        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(false);
        when(userRepository.findByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(Optional.empty());
        when(authorizedNgoRepository.findByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(Optional.of(authNgo));

        NgoVerifyRequest request = new NgoVerifyRequest();
        request.setRegistrationNumber("NGO-10001");
        request.setNgoName("Akshaya Patra Foundation");
        request.setAuthorizedPersonName("Madhu Pandit Dasa");

        ResponseEntity<?> response = ngoController.verifyNgo(request);
        assertEquals(200, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals(true, body.get("verified"));
        assertEquals("NGO-10001", body.get("registrationNumber"));
        assertEquals("Akshaya Patra Foundation", body.get("ngoName"));
        assertEquals("Madhu Pandit Dasa", body.get("authorizedPersonName"));
        assertEquals("akshaya@example.org", body.get("registeredEmail"));
        assertEquals("9876543210", body.get("registeredPhone"));
        assertEquals("Rajajinagar, Bengaluru", body.get("address"));
        assertEquals("ACTIVE", body.get("registrationStatus"));
    }

    @Test
    @DisplayName("2. Authorized-person mismatch displays exact mismatched field without exposing expected private value")
    void testAuthorizedPersonMismatch() {
        AuthorizedNgo authNgo = new AuthorizedNgo(
                "NGO-10001",
                "Akshaya Patra Foundation",
                "Madhu Pandit Dasa",
                "akshaya@example.org",
                "9876543210",
                "Rajajinagar, Bengaluru",
                "ACTIVE"
        );

        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(false);
        when(userRepository.findByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(Optional.empty());
        when(authorizedNgoRepository.findByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(Optional.of(authNgo));

        NgoVerifyRequest request = new NgoVerifyRequest();
        request.setRegistrationNumber("NGO-10001");
        request.setNgoName("Akshaya Patra Foundation");
        request.setAuthorizedPersonName("Wrong Person Name");

        ResponseEntity<?> response = ngoController.verifyNgo(request);
        assertEquals(400, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals(false, body.get("verified"));
        String msg = (String) body.get("message");
        assertEquals("Submitted authorized person name does not match the authorized registry.", msg);
        // Ensure private expected name is NOT exposed in the message
        assertFalse(msg.contains("Madhu Pandit Dasa"));
    }

    @Test
    @DisplayName("3. Already-used registration number returns HTTP 409 Conflict with clear already registered message")
    void testDuplicateRegistrationNumberReturns409() {
        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(true);

        NgoVerifyRequest request = new NgoVerifyRequest();
        request.setRegistrationNumber("NGO-10001");

        ResponseEntity<?> response = ngoController.verifyNgo(request);
        assertEquals(409, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals(false, body.get("verified"));
        assertEquals("This NGO registration number is already registered. Please log in or use another authorized registration number.", body.get("message"));
    }

    @Test
    @DisplayName("4. Inactive registry record returns clear registration is inactive message")
    void testInactiveRegistryRecordReturnsClearMessage() {
        AuthorizedNgo inactiveNgo = new AuthorizedNgo(
                "NGO-10003",
                "Aahar Care Society",
                "Vikram Singh",
                "aahar@example.org",
                "9876543212",
                "Chennai",
                "INACTIVE"
        );

        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-10003")).thenReturn(false);
        when(userRepository.findByRegistrationNumberIgnoreCase("NGO-10003")).thenReturn(Optional.empty());
        when(authorizedNgoRepository.findByRegistrationNumberIgnoreCase("NGO-10003")).thenReturn(Optional.of(inactiveNgo));

        NgoVerifyRequest request = new NgoVerifyRequest();
        request.setRegistrationNumber("NGO-10003");

        ResponseEntity<?> response = ngoController.verifyNgo(request);
        assertEquals(400, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals(false, body.get("verified"));
        assertEquals("Authorized NGO registration record is currently INACTIVE.", body.get("message"));
    }

    @Test
    @DisplayName("5. Unknown registration number returns HTTP 404 with registration number not found message")
    void testUnknownRegistrationNumberReturns404() {
        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-99999")).thenReturn(false);
        when(userRepository.findByRegistrationNumberIgnoreCase("NGO-99999")).thenReturn(Optional.empty());
        when(authorizedNgoRepository.findByRegistrationNumberIgnoreCase("NGO-99999")).thenReturn(Optional.empty());

        NgoVerifyRequest request = new NgoVerifyRequest();
        request.setRegistrationNumber("NGO-99999");

        ResponseEntity<?> response = ngoController.verifyNgo(request);
        assertEquals(404, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals(false, body.get("verified"));
        assertEquals("NGO registration number was not found in the authorized NGO registry.", body.get("message"));
    }

    @Test
    @DisplayName("6. Database race/duplicate insertion returns HTTP 409 Conflict, not 500")
    void testDatabaseRaceDuplicateReturns409() {
        when(userRepository.existsByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(false);
        when(userRepository.findByRegistrationNumberIgnoreCase("NGO-10001")).thenReturn(Optional.empty());
        when(userRepository.existsByEmailIgnoreCase("akshaya@example.org")).thenReturn(false);
        when(userRepository.existsByUsernameIgnoreCase("akshaya_ngo")).thenReturn(false);

        // Simulate concurrent insertion triggering UNIQUE constraint violation on save
        when(userRepository.save(any(AppUser.class))).thenThrow(new DataIntegrityViolationException(
                "Duplicate entry 'NGO-10001' for key 'uk_fb_users_registration_number'"
        ));

        NgoRegistrationRequest request = new NgoRegistrationRequest();
        request.setUsername("akshaya_ngo");
        request.setEmail("akshaya@example.org");
        request.setPassword("StrongSecret123!");
        request.setRegistrationNumber("NGO-10001");

        ResponseEntity<?> response = ngoController.registerNgo(request);
        assertEquals(409, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals("This NGO registration number is already registered. Please log in or use another registration number.", body.get("message"));
    }

    @Test
    @DisplayName("7. NGO registration without registration number or certificate succeeds with ACTIVE account and PENDING verification")
    void testNgoRegistrationWithoutRegNumberSucceeds() {
        when(userRepository.existsByEmailIgnoreCase("community@example.org")).thenReturn(false);
        when(userRepository.existsByUsernameIgnoreCase("community_ngo")).thenReturn(false);
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> {
            AppUser u = inv.getArgument(0);
            u.setId(501L);
            return u;
        });

        NgoRegistrationRequest request = new NgoRegistrationRequest();
        request.setUsername("community_ngo");
        request.setEmail("community@example.org");
        request.setPassword("StrongPass123!");
        request.setFullName("Community Helpers NGO");
        request.setOrganizationName("Community Helpers");
        // registrationNumber and certificateUrl left null/empty intentionally

        ResponseEntity<?> response = ngoController.registerNgo(request);
        assertEquals(201, response.getStatusCode().value());

        Map<?, ?> body = (Map<?, ?>) response.getBody();
        assertNotNull(body);
        assertEquals("ACTIVE", body.get("accountStatus"));
        assertEquals("PENDING", body.get("ngoVerificationStatus"));
        assertEquals(Role.NGO, body.get("role"));
    }

    @Test
    @DisplayName("8. PENDING NGO account can log in immediately with role NGO and PENDING verification status in token")
    void testPendingNgoCanLogin() {
        AppUser pendingNgo = new AppUser();
        pendingNgo.setId(101L);
        pendingNgo.setUsername("pending_ngo");
        pendingNgo.setEmail("pending@example.org");
        pendingNgo.setPassword(passwordEncoder.encode("SecretPass123!"));
        pendingNgo.setRole(Role.NGO);
        pendingNgo.setStatus("ACTIVE");
        pendingNgo.setNgoVerificationStatus("PENDING");

        when(userRepository.findByEmailIgnoreCase("pending@example.org")).thenReturn(Optional.of(pendingNgo));
        when(jwtUtil.generateToken(eq("pending@example.org"), eq(101L), eq("NGO"), eq("ACTIVE"), any(), eq("PENDING")))
                .thenReturn("mocked_pending_jwt_token");

        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("pending@example.org");
        loginRequest.setPassword("SecretPass123!");

        ResponseEntity<?> response = authController.login(loginRequest, httpRequest);
        assertEquals(200, response.getStatusCode().value());

        assertTrue(response.getBody() instanceof com.foodbridge.auth.dto.AuthResponse);
        com.foodbridge.auth.dto.AuthResponse authResp = (com.foodbridge.auth.dto.AuthResponse) response.getBody();
        assertEquals("mocked_pending_jwt_token", authResp.getToken());
        assertEquals("PENDING", authResp.getUser().getNgoVerificationStatus());
        assertEquals("ACTIVE", authResp.getUser().getStatus());
    }

    @Test
    @DisplayName("9. Admin review-list endpoint returns complete directory of NGOs with certificate and audit info")
    void testAdminReviewList() {
        AppUser ngo1 = new AppUser();
        ngo1.setId(201L);
        ngo1.setUsername("ngo_one");
        ngo1.setEmail("ngo1@example.org");
        ngo1.setRole(Role.NGO);
        ngo1.setStatus("ACTIVE");
        ngo1.setNgoVerificationStatus("PENDING");
        ngo1.setCertificateUrl("https://foodbridge.org/certs/ngo1.pdf");

        when(userRepository.findAll()).thenReturn(List.of(ngo1));
        when(auditLogRepository.findByNgoIdOrderByCreatedAtDesc(201L)).thenReturn(Collections.emptyList());

        ResponseEntity<?> response = ngoController.getNgoReviewList(adminAuth);
        assertEquals(200, response.getStatusCode().value());

        List<?> list = (List<?>) response.getBody();
        assertNotNull(list);
        assertEquals(1, list.size());
        Map<?, ?> first = (Map<?, ?>) list.get(0);
        assertEquals(201L, first.get("id"));
        assertEquals("https://foodbridge.org/certs/ngo1.pdf", first.get("certificateUrl"));
        assertEquals("PENDING", first.get("ngoVerificationStatus"));
    }

    @Test
    @DisplayName("10. Admin verifies NGO, updating status to VERIFIED and recording audit log")
    void testAdminVerificationAction() {
        AppUser pendingNgo = new AppUser();
        pendingNgo.setId(102L);
        pendingNgo.setUsername("review_ngo");
        pendingNgo.setEmail("review@example.org");
        pendingNgo.setRole(Role.NGO);
        pendingNgo.setStatus("ACTIVE");
        pendingNgo.setNgoVerificationStatus("PENDING");

        when(userRepository.findById(102L)).thenReturn(Optional.of(pendingNgo));
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, Object> body = Map.of(
                "action", "VERIFY",
                "reason", "Official government documentation verified by compliance officer."
        );

        ResponseEntity<?> response = ngoController.updateVerificationStatus(102L, body, adminAuth);
        assertEquals(200, response.getStatusCode().value());
        assertEquals("VERIFIED", pendingNgo.getNgoVerificationStatus());
        assertEquals("ACTIVE", pendingNgo.getStatus());

        verify(auditLogRepository, times(1)).save(argThat(log ->
                log.getNgoId().equals(102L) &&
                "PENDING".equals(log.getOldStatus()) &&
                "VERIFIED".equals(log.getNewStatus()) &&
                "VERIFY".equals(log.getAction()) &&
                log.getReason().contains("compliance officer")
        ));
    }

    @Test
    @DisplayName("11. Admin suspends NGO, updating accountStatus to SUSPENDED, incrementing tokenVersion, and blocking login")
    void testAdminSuspendsNgoAndBlocksLogin() {
        AppUser activeNgo = new AppUser();
        activeNgo.setId(103L);
        activeNgo.setUsername("bad_ngo");
        activeNgo.setEmail("bad@example.org");
        activeNgo.setPassword(passwordEncoder.encode("Pass1234!"));
        activeNgo.setRole(Role.NGO);
        activeNgo.setStatus("ACTIVE");
        activeNgo.setNgoVerificationStatus("VERIFIED");
        activeNgo.setTokenVersion(1);

        when(userRepository.findById(103L)).thenReturn(Optional.of(activeNgo));
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        Map<String, Object> suspendAction = Map.of(
                "action", "SUSPEND",
                "reason", "Multiple complaints of food mishandling."
        );

        ResponseEntity<?> suspendResp = ngoController.updateVerificationStatus(103L, suspendAction, adminAuth);
        assertEquals(200, suspendResp.getStatusCode().value());
        assertEquals("SUSPENDED", activeNgo.getStatus());
        assertEquals("SUSPENDED", activeNgo.getNgoVerificationStatus());
        assertEquals(2, activeNgo.getTokenVersion());

        // Subsequent login attempt must be rejected with 403
        when(userRepository.findByEmailIgnoreCase("bad@example.org")).thenReturn(Optional.of(activeNgo));
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setEmail("bad@example.org");
        loginRequest.setPassword("Pass1234!");

        ResponseEntity<?> loginResp = authController.login(loginRequest, httpRequest);
        assertEquals(403, loginResp.getStatusCode().value());
        Map<?, ?> respBody = (Map<?, ?>) loginResp.getBody();
        assertNotNull(respBody);
        assertTrue(String.valueOf(respBody.get("message")).contains("suspended"));
    }
}
