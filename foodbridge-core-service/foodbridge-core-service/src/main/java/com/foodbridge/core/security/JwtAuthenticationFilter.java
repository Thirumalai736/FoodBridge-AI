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
                if ("NOT_FOUND".equalsIgnoreCase(intro.getStatus())) {
                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Unauthorized: Account not found\"}");
                    return;
                }
                if (!intro.isActive() || "SUSPENDED".equalsIgnoreCase(intro.getStatus()) || "REJECTED".equalsIgnoreCase(intro.getStatus())) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"message\":\"Forbidden: Account status is " + (intro.getStatus() != null ? intro.getStatus() : "INACTIVE") + "\"}");
                    return;
                }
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
