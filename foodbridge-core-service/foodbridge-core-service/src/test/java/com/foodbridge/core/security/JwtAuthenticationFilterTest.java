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
}
