package com.foodbridge.auth.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtUtil {
    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration-ms}")
    private long expirationMs;

    @jakarta.annotation.PostConstruct
    public void validateSecret() {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: JWT_SECRET environment variable is missing or less than 32 bytes (256 bits)!");
        }
    }

    private SecretKey key() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(String email, Long userId, String role) {
        return generateToken(email, userId, role, "ACTIVE");
    }

    public String generateToken(String email, Long userId, String role, String status) {
        return generateToken(email, userId, role, status, 1);
    }

    public String generateToken(String email, Long userId, String role, String status, Integer tokenVersion) {
        return generateToken(email, userId, role, status, tokenVersion, null);
    }

    public String generateToken(String email, Long userId, String role, String status, Integer tokenVersion, String ngoVerificationStatus) {
        Date now = new Date();
        String normalizedStatus = (status != null && !status.isBlank()) ? status.trim().toUpperCase() : "ACTIVE";
        String normalizedRole = (role != null && !role.isBlank()) ? role.trim().toUpperCase() : "DONOR";
        JwtBuilder builder = Jwts.builder()
                .subject(email)
                .claim("userId", userId)
                .claim("role", normalizedRole)
                .claim("accountStatus", normalizedStatus)
                .claim("status", normalizedStatus)
                .claim("tokenVersion", tokenVersion != null ? tokenVersion : 1);
        if (ngoVerificationStatus != null && !ngoVerificationStatus.isBlank()) {
            builder.claim("ngoVerificationStatus", ngoVerificationStatus.trim().toUpperCase());
        }
        return builder.issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key())
                .compact();
    }

    public Integer extractTokenVersion(String token) {
        try {
            Object ver = claims(token).get("tokenVersion");
            if (ver instanceof Number num) {
                return num.intValue();
            }
        } catch (Exception ignored) {}
        return 1;
    }

    public String extractUsername(String token) {
        return claims(token).getSubject();
    }

    public boolean isTokenValid(String token, String expectedEmail) {
        try {
            Claims c = claims(token);
            return expectedEmail.equalsIgnoreCase(c.getSubject()) && c.getExpiration().after(new Date());
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public Claims claims(String token) {
        return Jwts.parser().verifyWith(key()).build().parseSignedClaims(token).getPayload();
    }
}
