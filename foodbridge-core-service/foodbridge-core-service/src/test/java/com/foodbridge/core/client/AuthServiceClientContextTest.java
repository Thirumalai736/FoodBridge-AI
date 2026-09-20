package com.foodbridge.core.client;

import com.foodbridge.core.security.JwtAuthenticationFilter;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
public class AuthServiceClientContextTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private AuthServiceClient authServiceClient;

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Test
    @DisplayName("Verify Spring application context loads without requiring no-arg constructor")
    void applicationContextLoadsSuccessfully() {
        assertNotNull(applicationContext, "ApplicationContext should load successfully");
    }

    @Test
    @DisplayName("Verify AuthServiceClient bean is created with injected configuration")
    void authServiceClientBeanIsCreatedWithProperties() {
        assertNotNull(authServiceClient, "AuthServiceClient bean must be created by Spring");
        assertNotNull(authServiceClient.getAuthServiceUrl(), "authServiceUrl must not be null");
        assertNotNull(authServiceClient.getInternalSecret(), "internalSecret must not be null");
        assertNotNull(authServiceClient.getRestTemplate(), "restTemplate must not be null");
        assertFalse(authServiceClient.getAuthServiceUrl().isBlank(), "authServiceUrl must not be blank");
        assertFalse(authServiceClient.getInternalSecret().isBlank(), "internalSecret must not be blank");
    }

    @Test
    @DisplayName("Verify JwtAuthenticationFilter receives the injected AuthServiceClient")
    void jwtAuthenticationFilterReceivesAuthServiceClient() {
        assertNotNull(jwtAuthenticationFilter, "JwtAuthenticationFilter bean must be created");
        Object injectedClient = ReflectionTestUtils.getField(jwtAuthenticationFilter, "authServiceClient");
        assertSame(authServiceClient, injectedClient, "JwtAuthenticationFilter must receive the exact AuthServiceClient bean");
    }

    @Test
    @DisplayName("Verify AuthServiceClient has no default no-argument constructor")
    void authServiceClientHasNoDefaultConstructor() {
        assertThrows(NoSuchMethodException.class, () -> AuthServiceClient.class.getDeclaredConstructor(),
                "AuthServiceClient must NOT define an empty no-argument constructor");
    }
}
