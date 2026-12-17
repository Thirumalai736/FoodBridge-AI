package com.foodbridge.core.client;

import com.foodbridge.core.exception.ServiceUnavailableException;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Map;

@Component
public class AuthServiceClient {

    private static final Logger logger = LoggerFactory.getLogger(AuthServiceClient.class);

    private final String authServiceUrl;
    private final String internalSecret;
    private final RestTemplate restTemplate;

    @Autowired
    public AuthServiceClient(
            @Value("${foodbridge.auth-service.url:http://localhost:8081}") String authServiceUrl,
            @Value("${foodbridge.internal.secret}") String internalSecret) {
        this(authServiceUrl, internalSecret, createDefaultRestTemplate(3000, 5000));
    }

    @jakarta.annotation.PostConstruct
    public void validateSecret() {
        if (internalSecret == null || internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: INTERNAL_SERVICE_SECRET is missing or shorter than 32 bytes (256 bits)!");
        }
    }

    // Package-private constructor for unit tests (e.g., injecting mock RestTemplate)
    AuthServiceClient(String authServiceUrl, String internalSecret, RestTemplate restTemplate) {
        this.authServiceUrl = (authServiceUrl != null && !authServiceUrl.isBlank())
                ? authServiceUrl.replaceAll("/+$", "")
                : "http://localhost:8081";
        this.internalSecret = internalSecret;
        this.restTemplate = restTemplate != null ? restTemplate : createDefaultRestTemplate(3000, 5000);
    }

    // Package-private constructor for testing convenience
    AuthServiceClient(String authServiceUrl) {
        this(authServiceUrl, "fb_internal_secret_default_key_2026_secure", createDefaultRestTemplate(3000, 5000));
    }

    private static RestTemplate createDefaultRestTemplate(int connectTimeoutMs, int readTimeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        return new RestTemplate(factory);
    }

    public String getAuthServiceUrl() {
        return authServiceUrl;
    }

    public String getInternalSecret() {
        return internalSecret;
    }

    public RestTemplate getRestTemplate() {
        return restTemplate;
    }

    private HttpHeaders createHeaders() {
        HttpHeaders headers = new HttpHeaders();
        if (internalSecret != null && !internalSecret.isBlank()) {
            headers.set("X-Internal-Service-Key", internalSecret);
        }
        try {
            ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                HttpServletRequest request = attrs.getRequest();
                String authHeader = request.getHeader("Authorization");
                if (authHeader != null && !authHeader.isBlank()) {
                    headers.set("Authorization", authHeader);
                }
            }
        } catch (Exception e) {
            logger.debug("Failed to extract Authorization header from current request context", e);
        }
        return headers;
    }

    public TokenIntrospectionResult introspectToken(Long userId, Integer tokenVersion) {
        String url = authServiceUrl + "/api/internal/auth/introspect";
        HttpHeaders headers = new HttpHeaders();
        headers.set("Content-Type", "application/json");
        if (internalSecret != null) {
            headers.set("X-Internal-Service-Key", internalSecret);
        }
        Map<String, Object> body = Map.of(
                "userId", userId,
                "tokenVersion", tokenVersion != null ? tokenVersion : 1
        );
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        int maxAttempts = 2;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                org.springframework.http.ResponseEntity<Map> resp = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
                Map<?, ?> respBody = resp.getBody();
                if (respBody == null) {
                    logger.error("Introspection response body is null for userId {}", userId);
                    return TokenIntrospectionResult.serviceUnavailable("Empty introspection response");
                }
                TokenIntrospectionResult result = new TokenIntrospectionResult();
                result.setValid(Boolean.TRUE.equals(respBody.get("valid")));
                result.setActive(Boolean.TRUE.equals(respBody.get("active")));

                String rawStatus = (String) respBody.get("status");
                String rawAccStatus = (String) respBody.get("accountStatus");
                String resolvedStatus = rawAccStatus != null && !rawAccStatus.isBlank()
                        ? rawAccStatus.trim().toUpperCase()
                        : (rawStatus != null && !rawStatus.isBlank() ? rawStatus.trim().toUpperCase() : null);

                result.setStatus(resolvedStatus);
                result.setAccountStatus(resolvedStatus);
                result.setNgoVerificationStatus((String) respBody.get("ngoVerificationStatus"));
                result.setRole((String) respBody.get("role"));
                result.setTokenVersionValid(Boolean.TRUE.equals(respBody.get("tokenVersionValid")));
                Object verObj = respBody.get("tokenVersion");
                if (verObj instanceof Number num) {
                    result.setTokenVersion(num.intValue());
                }
                result.setEmail((String) respBody.get("email"));
                return result;
            } catch (HttpClientErrorException.NotFound e) {
                logger.info("User {} not found during token introspection", userId);
                return TokenIntrospectionResult.notFound();
            } catch (HttpClientErrorException.Forbidden e) {
                logger.error("Internal service authentication failed (403 Forbidden) during introspection for userId {}: {}", userId, e.getMessage());
                return TokenIntrospectionResult.internalAuthFailure("Internal service authentication failed: 403 Forbidden");
            } catch (HttpClientErrorException.Unauthorized e) {
                logger.error("Unauthorized call during introspection for userId {}: {}", userId, e.getMessage());
                return TokenIntrospectionResult.internalAuthFailure("Internal service call unauthorized: 401 Unauthorized");
            } catch (HttpClientErrorException e) {
                logger.error("Client error {} during introspection for userId {}: {}", e.getStatusCode(), userId, e.getMessage());
                return TokenIntrospectionResult.clientError(e.getStatusCode().value(), "Client error: " + e.getStatusCode());
            } catch (ResourceAccessException | HttpServerErrorException e) {
                logger.warn("Introspection attempt {} failed for userId {}: {}", attempt, userId, e.getMessage());
                if (attempt == maxAttempts) {
                    logger.error("All {} introspection attempts failed for userId {}", maxAttempts, userId);
                    return TokenIntrospectionResult.serviceUnavailable("Auth service unavailable for introspection");
                }
                try {
                    Thread.sleep(100);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                }
            } catch (Exception e) {
                logger.error("Unexpected error in introspection for userId {}", userId, e);
                return TokenIntrospectionResult.serviceUnavailable(e.getMessage());
            }
        }
        return TokenIntrospectionResult.serviceUnavailable("Introspection failed");
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> getUserProfile(Long userId) {
        String internalUrl = authServiceUrl + "/api/internal/auth/users/" + userId;
        HttpHeaders internalHeaders = new HttpHeaders();
        if (internalSecret != null && !internalSecret.isBlank()) {
            internalHeaders.set("X-Internal-Service-Key", internalSecret);
        }
        try {
            return restTemplate.exchange(internalUrl, HttpMethod.GET, new HttpEntity<>(internalHeaders), Map.class).getBody();
        } catch (HttpClientErrorException.NotFound e) {
            return null;
        } catch (Exception e) {
            logger.debug("Internal profile lookup failed, falling back: {}", e.getMessage());
        }

        String url = authServiceUrl + "/api/users/" + userId;
        HttpEntity<Void> entity = new HttpEntity<>(createHeaders());
        try {
            return restTemplate.exchange(url, HttpMethod.GET, entity, Map.class).getBody();
        } catch (HttpClientErrorException e) {
            throw e;
        } catch (HttpServerErrorException | ResourceAccessException e) {
            logger.error("Auth service error when fetching profile for userId {}", userId, e);
            throw new ServiceUnavailableException("Auth Service is currently unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Unexpected error contacting Auth service for userId {}", userId, e);
            throw new ServiceUnavailableException("Auth Service communication failure: " + e.getMessage(), e);
        }
    }

    @SuppressWarnings("unchecked")
    public java.util.List<Map<String, Object>> getUsersByRole(String role) {
        String internalUrl = authServiceUrl + "/api/internal/users/by-role/" + role;
        HttpHeaders internalHeaders = new HttpHeaders();
        if (internalSecret != null && !internalSecret.isBlank()) {
            internalHeaders.set("X-Internal-Service-Key", internalSecret);
        }
        try {
            java.util.List<Map<String, Object>> list = restTemplate.exchange(internalUrl, HttpMethod.GET, new HttpEntity<>(internalHeaders), java.util.List.class).getBody();
            if (list != null) return list;
        } catch (Exception e) {
            logger.debug("Internal by-role lookup failed, trying legacy internal path: {}", e.getMessage());
        }

        try {
            String legacyInternalUrl = authServiceUrl + "/api/internal/auth/users/role/" + role;
            java.util.List<Map<String, Object>> list = restTemplate.exchange(legacyInternalUrl, HttpMethod.GET, new HttpEntity<>(internalHeaders), java.util.List.class).getBody();
            if (list != null) return list;
        } catch (Exception e) {
            logger.debug("Internal role lookup failed, falling back: {}", e.getMessage());
        }

        String url = authServiceUrl + "/api/users/role/" + role;
        HttpEntity<Void> entity = new HttpEntity<>(createHeaders());
        try {
            return restTemplate.exchange(url, HttpMethod.GET, entity, java.util.List.class).getBody();
        } catch (HttpClientErrorException e) {
            throw e;
        } catch (HttpServerErrorException | ResourceAccessException e) {
            logger.error("Auth service error when fetching users for role {}", role, e);
            throw new ServiceUnavailableException("Auth Service is currently unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Unexpected error contacting Auth service for role {}", role, e);
            throw new ServiceUnavailableException("Auth Service communication failure: " + e.getMessage(), e);
        }
    }

    @SuppressWarnings("unchecked")
    public java.util.List<Map<String, Object>> getAllUsers() {
        String url = authServiceUrl + "/api/users";
        HttpEntity<Void> entity = new HttpEntity<>(createHeaders());
        try {
            return restTemplate.exchange(url, HttpMethod.GET, entity, java.util.List.class).getBody();
        } catch (HttpClientErrorException e) {
            throw e;
        } catch (HttpServerErrorException | ResourceAccessException e) {
            logger.error("Auth service error when fetching all users", e);
            throw new ServiceUnavailableException("Auth Service is currently unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Unexpected error contacting Auth service for all users", e);
            throw new ServiceUnavailableException("Auth Service communication failure: " + e.getMessage(), e);
        }
    }

    public boolean updateUserStatus(Long userId, String status) {
        String url = authServiceUrl + "/api/users/" + userId + "/status";
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(Map.of("status", status), createHeaders());
        try {
            restTemplate.exchange(url, HttpMethod.PUT, entity, Void.class);
            return true;
        } catch (HttpClientErrorException e) {
            throw e;
        } catch (HttpServerErrorException | ResourceAccessException e) {
            logger.error("Auth service error when updating status for userId {}", userId, e);
            throw new ServiceUnavailableException("Auth Service is currently unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Unexpected error contacting Auth service for updating status", e);
            throw new ServiceUnavailableException("Auth Service communication failure: " + e.getMessage(), e);
        }
    }

    public boolean approveNgo(Long ngoId, String action) {
        String url = authServiceUrl + "/api/ngos/" + ngoId + "/approve";
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(Map.of("action", action), createHeaders());
        try {
            restTemplate.exchange(url, HttpMethod.PUT, entity, Void.class);
            return true;
        } catch (HttpClientErrorException e) {
            throw e;
        } catch (HttpServerErrorException | ResourceAccessException e) {
            logger.error("Auth service error when approving NGO {}", ngoId, e);
            throw new ServiceUnavailableException("Auth Service is currently unavailable. Please try again later.", e);
        } catch (Exception e) {
            logger.error("Unexpected error contacting Auth service for NGO approval", e);
            throw new ServiceUnavailableException("Auth Service communication failure: " + e.getMessage(), e);
        }
    }

    public boolean updateVolunteerAvailability(Long userId, Boolean isAvailable) {
        if (userId == null) return false;
        String internalUrl = authServiceUrl + "/api/internal/users/" + userId + "/availability";
        HttpHeaders internalHeaders = new HttpHeaders();
        internalHeaders.set("Content-Type", "application/json");
        if (internalSecret != null && !internalSecret.isBlank()) {
            internalHeaders.set("X-Internal-Service-Key", internalSecret);
        }
        try {
            restTemplate.exchange(
                    internalUrl,
                    HttpMethod.PUT,
                    new HttpEntity<>(Map.of("isAvailable", Boolean.TRUE.equals(isAvailable)), internalHeaders),
                    Map.class
            );
            return true;
        } catch (Exception e) {
            logger.debug("Failed to sync volunteer availability to Auth service for user {}: {}", userId, e.getMessage());
            return false;
        }
    }
}

