package com.foodbridge.ai.controller;

import com.foodbridge.ai.config.InternalSecurityFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class InternalSecurityFilterTest {

    private static final String SECRET = "foodbridge-local-internal-service-secret-2026";
    private InternalSecurityFilter filter;

    @BeforeEach
    void setUp() {
        filter = new InternalSecurityFilter(SECRET);
    }

    @Test
    @DisplayName("Request to /internal/ai without header is rejected with HTTP 401")
    void testMissingSecretRejected() throws ServletException, IOException {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/internal/ai/predict-surplus");
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(req, res, chain);

        assertEquals(401, res.getStatus());
        verify(chain, never()).doFilter(req, res);
    }

    @Test
    @DisplayName("Request to /internal/ai with invalid secret is rejected with HTTP 401")
    void testInvalidSecretRejected() throws ServletException, IOException {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/internal/ai/predict-surplus");
        req.addHeader("X-Internal-Service-Key", "wrong-secret");
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(req, res, chain);

        assertEquals(401, res.getStatus());
        verify(chain, never()).doFilter(req, res);
    }

    @Test
    @DisplayName("Request to /internal/ai with valid secret passes filter chain")
    void testValidSecretAccepted() throws ServletException, IOException {
        MockHttpServletRequest req = new MockHttpServletRequest("POST", "/internal/ai/predict-surplus");
        req.addHeader("X-Internal-Service-Key", SECRET);
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(req, res, chain);

        assertEquals(200, res.getStatus());
        verify(chain, times(1)).doFilter(req, res);
    }

    @Test
    @DisplayName("Health check request bypasses internal key check")
    void testHealthCheckBypassesFilter() throws ServletException, IOException {
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/health");
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = Mockito.mock(FilterChain.class);

        filter.doFilter(req, res, chain);

        verify(chain, times(1)).doFilter(req, res);
    }

    @Test
    @DisplayName("Startup throws IllegalStateException if INTERNAL_SERVICE_SECRET is missing or < 32 chars")
    void testStartupValidationFailsOnShortOrMissingSecret() {
        assertThrows(IllegalStateException.class, () -> new InternalSecurityFilter(null));
        assertThrows(IllegalStateException.class, () -> new InternalSecurityFilter(""));
        assertThrows(IllegalStateException.class, () -> new InternalSecurityFilter("   "));
        assertThrows(IllegalStateException.class, () -> new InternalSecurityFilter("short_key_12345"));
    }
}
