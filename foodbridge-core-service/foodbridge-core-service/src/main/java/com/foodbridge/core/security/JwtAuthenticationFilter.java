package com.foodbridge.core.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Value("${foodbridge.jwt.secret}")
    private String jwtSecret;

    private final com.foodbridge.core.client.AuthServiceClient authServiceClient;

    public JwtAuthenticationFilter(com.foodbridge.core.client.AuthServiceClient authServiceClient) {
        this.authServiceClient = authServiceClient;
    }

    @jakarta.annotation.PostConstruct
    public void validateSecret() {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: JWT_SECRET environment variable is missing or less than 32 bytes (256 bits)!");
        }
    }

    private SecretKey getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (StringUtils.hasText(authHeader) && authHeader.startsWith("Bearer ")) {
            String jwt = authHeader.substring(7);
            Claims claims;
            try {
                claims = Jwts.parser()
                        .verifyWith(getSigningKey())
                        .build()
                        .parseSignedClaims(jwt)
                        .getPayload();
            } catch (Exception e) {
                logger.warn("Invalid or expired JWT: " + e.getMessage());
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write("{\"message\":\"Unauthorized: Invalid or expired token\"}");
                return;
            }

            String username = claims.getSubject();
            String role = claims.get("role", String.class);
            Object userIdObj = claims.get("userId");
            if (userIdObj == null) {
                userIdObj = claims.get("id");
            }
            Long userId = null;
            if (userIdObj instanceof Number num) {
                userId = num.longValue();
            } else if (userIdObj instanceof String str && !str.isBlank()) {
                try {
                    userId = Long.parseLong(str.trim());
                } catch (NumberFormatException ignored) {}
            }

            // Extract accountStatus claim first, status claim second
            String tokenAccStatus = claims.get("accountStatus", String.class);
            if (tokenAccStatus == null || tokenAccStatus.isBlank()) {
                tokenAccStatus = claims.get("status", String.class);
            }
            String normalizedTokenStatus = (tokenAccStatus != null && !tokenAccStatus.isBlank())
                    ? tokenAccStatus.trim().toUpperCase()
                    : null;

            // If token itself carries explicit REJECTED or SUSPENDED, reject immediately with 403
            if ("REJECTED".equalsIgnoreCase(normalizedTokenStatus) || "SUSPENDED".equalsIgnoreCase(normalizedTokenStatus)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"message\":\"Forbidden: Account status is " + normalizedTokenStatus + "\"}");
                return;
            }

            Integer tokenVersion = null;
            Object verObj = claims.get("tokenVersion");
            if (verObj instanceof Number num) {
                tokenVersion = num.intValue();
            } else if (verObj instanceof String str && !str.isBlank()) {
                try {
                    tokenVersion = Integer.parseInt(str.trim());
                } catch (NumberFormatException ignored) {}
            }
            if (tokenVersion == null) {
                tokenVersion = 1;
            }

            if (userId != null && authServiceClient != null) {
                com.foodbridge.core.client.TokenIntrospectionResult intro = authServiceClient.introspectToken(userId, tokenVersion);

                String introStatus = intro.getStatus() != null ? intro.getStatus().trim().toUpperCase() : null;

                // 1. Account not found -> 401 Unauthorized
                if ("NOT_FOUND".equalsIgnoreCase(introStatus)) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Unauthorized: Account not found\"}");
                    return;
                }

                // 2. Auth service unavailable, timeout, or 5xx -> 503 Service Unavailable (fail closed)
                if ("SERVICE_UNAVAILABLE".equalsIgnoreCase(introStatus)) {
                    response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Service Unavailable: Authentication service temporarily unavailable\"}");
                    return;
                }

                // 3. Internal service authentication failure (e.g. 401/403 between Core & Auth) -> 503 Service Unavailable
                if ("INTERNAL_AUTH_FAILURE".equalsIgnoreCase(introStatus)) {
                    logger.error("Internal service authentication failed when introspecting user " + userId);
                    response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Service Unavailable: Authentication service communication error\"}");
                    return;
                }

                // 4. Client error from Auth -> fail closed with 401 Unauthorized and precise diagnostic message
                if (introStatus != null && introStatus.startsWith("CLIENT_ERROR_")) {
                    logger.warn("Auth service returned " + introStatus + " during introspection for user " + userId);
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Unauthorized: Token introspection failed\"}");
                    return;
                }

                // 5. Authoritative account status check: REJECTED or SUSPENDED confirmed by Auth -> 403 Forbidden
                if ("REJECTED".equalsIgnoreCase(introStatus) || "SUSPENDED".equalsIgnoreCase(introStatus)) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Forbidden: Account status is " + introStatus + "\"}");
                    return;
                }

                // 6. Account inactive or invalid
                if (!intro.isActive()) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Forbidden: Account status is " + (introStatus != null ? introStatus : "INACTIVE") + "\"}");
                    return;
                }

                // 7. Token version revoked -> 401 Unauthorized
                if (!intro.isTokenVersionValid()) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Unauthorized: Token has been revoked\"}");
                    return;
                }

                if (intro.getRole() != null && !intro.getRole().isBlank()) {
                    role = intro.getRole();
                }
            }

            if (username != null) {
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        username, null, Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + (role != null ? role.toUpperCase() : "USER"))));
                if (userId != null) {
                    authentication.setDetails(userId);
                }
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        }

        filterChain.doFilter(request, response);
    }

    private String parseJwt(HttpServletRequest request) {
        String headerAuth = request.getHeader("Authorization");
        if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
            return headerAuth.substring(7);
        }
        return null;
    }
}
