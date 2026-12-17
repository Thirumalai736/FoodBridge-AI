package com.foodbridge.core.security;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.client.TokenIntrospectionResult;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class JwtAuthenticationFilterTest {

    private static final String TEST_SECRET = "super_secret_jwt_key_that_is_at_least_32_bytes_long_foodbridge_test!";

    private AuthServiceClient authServiceClient;
    private JwtAuthenticationFilter filter;
    private HttpServletRequest request;
    private HttpServletResponse response;
    private FilterChain filterChain;
    private StringWriter responseWriter;

    @BeforeEach
    void setUp() throws Exception {
        SecurityContextHolder.clearContext();
        authServiceClient = mock(AuthServiceClient.class);
        filter = new JwtAuthenticationFilter(authServiceClient);
        ReflectionTestUtils.setField(filter, "jwtSecret", TEST_SECRET);

        request = mock(HttpServletRequest.class);
        response = mock(HttpServletResponse.class);
        filterChain = mock(FilterChain.class);

        responseWriter = new StringWriter();
        when(response.getWriter()).thenReturn(new PrintWriter(responseWriter));
    }

    private String createTestToken(Long userId, String email, String role, String status, Integer tokenVersion, long expiryMs) {
        return Jwts.builder()
                .subject(email)
                .claim("userId", userId)
                .claim("role", role)
                .claim("status", status)
                .claim("tokenVersion", tokenVersion)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expiryMs))
                .signWith(Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();
    }

    @Test
    @DisplayName("1. Active user with valid token version is authenticated successfully")
    void testActiveUserAuthenticated() throws Exception {
        String token = createTestToken(101L, "active@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(true);
        intro.setActive(true);
        intro.setStatus("ACTIVE");
        intro.setRole("DONOR");
        intro.setTokenVersionValid(true);
        when(authServiceClient.introspectToken(101L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(filterChain).doFilter(request, response);
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals("active@foodbridge.com", SecurityContextHolder.getContext().getAuthentication().getName());
        assertEquals(101L, SecurityContextHolder.getContext().getAuthentication().getDetails());
    }

    @Test
    @DisplayName("2. Suspended user request is immediately rejected with 403 Forbidden")
    void testSuspendedUserImmediatelyRejectedWith403() throws Exception {
        // Token was issued when user was ACTIVE
        String token = createTestToken(102L, "suspended@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        // Introspection reveals user is now SUSPENDED in Auth Service
        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(false);
        intro.setActive(false);
        intro.setStatus("SUSPENDED");
        intro.setRole("DONOR");
        intro.setTokenVersionValid(true);
        when(authServiceClient.introspectToken(102L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_FORBIDDEN);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(responseWriter.toString().contains("SUSPENDED"));
    }

    @Test
    @DisplayName("3. Revoked token version is immediately rejected with 401 Unauthorized")
    void testRevokedTokenVersionRejectedWith401() throws Exception {
        // Token has tokenVersion = 1, but user changed password and tokenVersion is now 2
        String token = createTestToken(103L, "pwreset@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(false);
        intro.setActive(true);
        intro.setStatus("ACTIVE");
        intro.setTokenVersionValid(false); // Version mismatch!
        when(authServiceClient.introspectToken(103L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(responseWriter.toString().contains("revoked"));
    }

    @Test
    @DisplayName("4. Non-existent account is rejected with 401 Unauthorized")
    void testDeletedUserAccountRejectedWith401() throws Exception {
        String token = createTestToken(999L, "deleted@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        when(authServiceClient.introspectToken(999L, 1)).thenReturn(TokenIntrospectionResult.notFound());

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("5. Expired or invalid token signature is rejected with 401 Unauthorized")
    void testExpiredTokenRejectedWith401() throws Exception {
        // Expired 10 seconds ago
        String expiredToken = createTestToken(105L, "exp@foodbridge.com", "DONOR", "ACTIVE", 1, -10000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + expiredToken);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    @DisplayName("6. Auth service unavailable or timeout returns 503 and fails closed without allowing bypass")
    void testAuthServiceUnavailableReturns503() throws Exception {
        String token = createTestToken(106L, "timeout@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        when(authServiceClient.introspectToken(106L, 1)).thenReturn(
                TokenIntrospectionResult.serviceUnavailable("Auth service connection timed out")
        );

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(responseWriter.toString().contains("temporarily unavailable"));
        assertFalse(responseWriter.toString().contains("REJECTED"));
    }

    @Test
    @DisplayName("7. Internal auth communication failure returns 503 Service Unavailable")
    void testInternalAuthFailureReturns503() throws Exception {
        String token = createTestToken(107L, "internal@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        when(authServiceClient.introspectToken(107L, 1)).thenReturn(
                TokenIntrospectionResult.internalAuthFailure("Internal service communication failed: 403 Forbidden")
        );

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertFalse(responseWriter.toString().contains("REJECTED"));
    }

    @Test
    @DisplayName("8. Client error from Auth service returns 401 Unauthorized without labeling user REJECTED")
    void testClientErrorReturns401NotRejected() throws Exception {
        String token = createTestToken(108L, "clienterr@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        when(authServiceClient.introspectToken(108L, 1)).thenReturn(
                TokenIntrospectionResult.clientError(400, "Bad Request")
        );

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertFalse(responseWriter.toString().contains("REJECTED"));
    }

    @Test
    @DisplayName("9. Canonical accountStatus claim is supported and works seamlessly")
    void testCanonicalAccountStatusClaim() throws Exception {
        String token = Jwts.builder()
                .subject("canonical@foodbridge.org")
                .claim("userId", 109L)
                .claim("role", "VOLUNTEER")
                .claim("accountStatus", "ACTIVE")
                .claim("tokenVersion", 1)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60000))
                .signWith(Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();

        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(true);
        intro.setActive(true);
        intro.setStatus("ACTIVE");
        intro.setAccountStatus("ACTIVE");
        intro.setRole("VOLUNTEER");
        intro.setTokenVersionValid(true);
        when(authServiceClient.introspectToken(109L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(filterChain).doFilter(request, response);
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals("canonical@foodbridge.org", SecurityContextHolder.getContext().getAuthentication().getName());
    }

    @Test
    @DisplayName("10. Missing status claims in token do NOT default to REJECTED and rely on authoritative introspection")
    void testMissingStatusClaimsDoNotBecomeRejected() throws Exception {
        // Token has NO status or accountStatus claims
        String token = Jwts.builder()
                .subject("nostatus@foodbridge.org")
                .claim("userId", 110L)
                .claim("role", "NGO")
                .claim("tokenVersion", 1)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60000))
                .signWith(Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8)))
                .compact();

        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(true);
        intro.setActive(true);
        intro.setStatus("ACTIVE");
        intro.setAccountStatus("ACTIVE");
        intro.setRole("NGO");
        intro.setTokenVersionValid(true);
        when(authServiceClient.introspectToken(110L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(filterChain).doFilter(request, response);
        assertNotNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals("nostatus@foodbridge.org", SecurityContextHolder.getContext().getAuthentication().getName());
    }

    @Test
    @DisplayName("11. Real REJECTED account in Auth returns 403 Forbidden even if token claims ACTIVE")
    void testAuthoritativeRejectedStatusOverridesActiveToken() throws Exception {
        // Token was issued earlier with ACTIVE
        String token = createTestToken(111L, "nowrejected@foodbridge.com", "DONOR", "ACTIVE", 1, 60000);
        when(request.getHeader("Authorization")).thenReturn("Bearer " + token);

        TokenIntrospectionResult intro = new TokenIntrospectionResult();
        intro.setValid(false);
        intro.setActive(false);
        intro.setStatus("REJECTED");
        intro.setAccountStatus("REJECTED");
        intro.setRole("DONOR");
        intro.setTokenVersionValid(true);
        when(authServiceClient.introspectToken(111L, 1)).thenReturn(intro);

        filter.doFilterInternal(request, response, filterChain);

        verify(response).setStatus(HttpServletResponse.SC_FORBIDDEN);
        verify(filterChain, never()).doFilter(request, response);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertTrue(responseWriter.toString().contains("Account status is REJECTED"));
    }
}
