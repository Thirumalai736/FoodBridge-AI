package com.foodbridge.ai.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class InternalSecurityFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(InternalSecurityFilter.class);
    private static final String HEADER_KEY = "X-Internal-Service-Key";

    private final String internalSecret;

    public InternalSecurityFilter(
            @Value("${app.internal.secret:${foodbridge.internal.secret:}}") String internalSecret) {
        if (internalSecret == null || internalSecret.trim().isEmpty() || internalSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: INTERNAL_SERVICE_SECRET configuration is missing or shorter than 32 bytes (256 bits)!");
        }
        this.internalSecret = internalSecret;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        // Allow public health endpoints and actuator
        return path.equals("/") ||
                path.equals("/health") ||
                path.startsWith("/actuator") ||
                path.equals("/error");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();

        // Only enforce internal key on internal endpoints
        if (path.startsWith("/internal/ai") || path.startsWith("/api/internal")) {
            String providedKey = request.getHeader(HEADER_KEY);

            if (providedKey == null || !constantTimeEquals(providedKey, internalSecret)) {
                log.warn("Unauthorized inter-service request to {} from IP {}. Key provided: {}",
                        path, request.getRemoteAddr(), (providedKey != null ? "INVALID" : "MISSING"));

                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                response.getWriter().write("{\"status\":401,\"error\":\"Unauthorized\",\"message\":\"Missing or invalid internal service key\"}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        byte[] aBytes = a.getBytes(StandardCharsets.UTF_8);
        byte[] bBytes = b.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(aBytes, bBytes);
    }
}
