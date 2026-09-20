package com.foodbridge.core.security;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.client.TokenIntrospectionResult;
import com.foodbridge.core.controller.AnalyticsController;
import com.foodbridge.core.controller.DonationController;
import com.foodbridge.core.controller.VolunteerController;
import com.foodbridge.core.dto.AdminDTOs.AnalyticsSummaryDTO;
import com.foodbridge.core.service.AdminService;
import com.foodbridge.core.service.DonationService;
import com.foodbridge.core.service.VolunteerService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Date;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

public class CrossServiceLoginAndRoleWorkflowIntegrationTest {

    private static final String SHARED_JWT_SECRET = "FoodBridgeSuperSecretJwtKey2026WithSufficientEntropyAndLength!";
    private SecretKey signingKey;

    private AuthServiceClient authServiceClient;
    private DonationService donationService;
    private VolunteerService volunteerService;
    private AdminService adminService;

    private MockMvc mockMvc;
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @BeforeEach
    void setUp() throws Exception {
        signingKey = Keys.hmacShaKeyFor(SHARED_JWT_SECRET.getBytes(StandardCharsets.UTF_8));

        authServiceClient = mock(AuthServiceClient.class);
        donationService = mock(DonationService.class);
        volunteerService = mock(VolunteerService.class);
        adminService = mock(AdminService.class);

        jwtAuthenticationFilter = new JwtAuthenticationFilter(authServiceClient);
        ReflectionTestUtils.setField(jwtAuthenticationFilter, "jwtSecret", SHARED_JWT_SECRET);

        DonationController donationController = new DonationController(donationService);
        VolunteerController volunteerController = new VolunteerController(volunteerService);
        AnalyticsController analyticsController = new AnalyticsController(adminService);

        org.springframework.security.web.servletapi.SecurityContextHolderAwareRequestFilter securityContextFilter =
                new org.springframework.security.web.servletapi.SecurityContextHolderAwareRequestFilter();
        securityContextFilter.afterPropertiesSet();

        mockMvc = MockMvcBuilders.standaloneSetup(donationController, volunteerController, analyticsController)
                .addFilters(jwtAuthenticationFilter, securityContextFilter)
                .build();
    }

    private String generateTestJwt(String email, Long userId, String role, String status, int tokenVersion) {
        Date now = new Date();
        return Jwts.builder()
                .subject(email)
                .claim("userId", userId)
                .claim("role", role)
                .claim("status", status)
                .claim("tokenVersion", tokenVersion)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + 3600000))
                .signWith(signingKey)
                .compact();
    }

    private TokenIntrospectionResult mockActiveIntrospection(Long userId, String role, int tokenVersion) {
        TokenIntrospectionResult r = new TokenIntrospectionResult();
        r.setValid(true);
        r.setActive(true);
        r.setStatus("ACTIVE");
        r.setRole(role);
        r.setTokenVersionValid(true);
        r.setTokenVersion(tokenVersion);
        r.setEmail("user" + userId + "@foodbridge.org");
        return r;
    }

    @Test
    @DisplayName("1. DONOR login token verified by Core filter and accesses donor dashboard endpoint")
    void testDonorLoginAndProtectedRequest() throws Exception {
        Long donorId = 101L;
        String token = generateTestJwt("donor@foodbridge.org", donorId, "DONOR", "ACTIVE", 1);
        when(authServiceClient.introspectToken(donorId, 1)).thenReturn(mockActiveIntrospection(donorId, "DONOR", 1));
        when(donationService.getDonationsByDonor(donorId)).thenReturn(Collections.emptyList());

        mockMvc.perform(get("/api/donations/donor/" + donorId)
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("2. NGO login token verified by Core filter and accesses available donations")
    void testNgoLoginAndProtectedRequest() throws Exception {
        Long ngoUserId = 202L;
        String token = generateTestJwt("ngo@foodbridge.org", ngoUserId, "NGO", "ACTIVE", 1);
        when(authServiceClient.introspectToken(ngoUserId, 1)).thenReturn(mockActiveIntrospection(ngoUserId, "NGO", 1));
        when(donationService.getAvailableDonationsSanitized()).thenReturn(Collections.emptyList());

        mockMvc.perform(get("/api/donations/available")
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("3. VOLUNTEER login token verified by Core filter and accesses pending assignment endpoint")
    void testVolunteerLoginAndProtectedRequest() throws Exception {
        Long volUserId = 303L;
        String token = generateTestJwt("volunteer@foodbridge.org", volUserId, "VOLUNTEER", "ACTIVE", 1);
        when(authServiceClient.introspectToken(volUserId, 1)).thenReturn(mockActiveIntrospection(volUserId, "VOLUNTEER", 1));
        when(volunteerService.getPendingAssignment(volUserId)).thenReturn(java.util.Optional.empty());

        mockMvc.perform(get("/api/volunteer-assignments/my-pending")
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("4. ADMIN login token verified by Core filter and accesses admin analytics endpoint")
    void testAdminLoginAndProtectedRequest() throws Exception {
        Long adminUserId = 1L;
        String token = generateTestJwt("admin@foodbridge.org", adminUserId, "ADMIN", "ACTIVE", 1);
        when(authServiceClient.introspectToken(adminUserId, 1)).thenReturn(mockActiveIntrospection(adminUserId, "ADMIN", 1));
        when(adminService.getAnalyticsSummary()).thenReturn(new AnalyticsSummaryDTO());

        mockMvc.perform(get("/api/analytics")
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("5. Suspended user account returns 403 Forbidden without redirect loop")
    void testSuspendedAccountBlocked() throws Exception {
        Long userId = 404L;
        String token = generateTestJwt("suspended@foodbridge.org", userId, "DONOR", "SUSPENDED", 1);
        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(false);
        intro.setActive(false);
        intro.setStatus("SUSPENDED");
        intro.setRole("DONOR");
        intro.setTokenVersionValid(true);
        intro.setTokenVersion(1);
        when(authServiceClient.introspectToken(userId, 1)).thenReturn(intro);

        mockMvc.perform(get("/api/donations/donor/" + userId)
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Forbidden: Account status is SUSPENDED"));
    }

    @Test
    @DisplayName("6. Revoked token version returns 401 Unauthorized with explanatory message")
    void testRevokedTokenVersionBlocked() throws Exception {
        Long userId = 505L;
        String token = generateTestJwt("user@foodbridge.org", userId, "DONOR", "ACTIVE", 1);
        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(false);
        intro.setActive(true);
        intro.setStatus("ACTIVE");
        intro.setRole("DONOR");
        intro.setTokenVersionValid(false);
        intro.setTokenVersion(2); // user incremented token version on password reset
        when(authServiceClient.introspectToken(userId, 1)).thenReturn(intro);

        mockMvc.perform(get("/api/donations/donor/" + userId)
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Unauthorized: Token has been revoked"));
    }

    @Test
    @DisplayName("7. Donor attempting to access other donor history returns 403 Forbidden")
    void testCrossDonorAccessForbidden() throws Exception {
        Long myId = 101L;
        Long otherId = 999L;
        String token = generateTestJwt("donor1@foodbridge.org", myId, "DONOR", "ACTIVE", 1);
        when(authServiceClient.introspectToken(myId, 1)).thenReturn(mockActiveIntrospection(myId, "DONOR", 1));

        mockMvc.perform(get("/api/donations/donor/" + otherId)
                        .header("Authorization", "Bearer " + token)
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }
}
