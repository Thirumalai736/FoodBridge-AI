package com.foodbridge.auth.controller;

import com.foodbridge.auth.entity.AppUser;
import com.foodbridge.auth.entity.Role;
import com.foodbridge.auth.repository.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class InternalUserControllerTest {

    private AppUserRepository userRepository;
    private InternalUserController controller;
    private final String testSecret = "test_internal_secret_key_32bytes_long_minimum!";

    @BeforeEach
    void setUp() {
        userRepository = mock(AppUserRepository.class);
        controller = new InternalUserController(userRepository);
        ReflectionTestUtils.setField(controller, "internalSecret", testSecret);
    }

    @Test
    @DisplayName("Internal volunteer lookup rejects missing or invalid secret with 403")
    void testRejectsUnauthorizedInternalCall() {
        ResponseEntity<?> noSecret = controller.getUsersByRole(null, "VOLUNTEER");
        assertEquals(403, noSecret.getStatusCode().value());

        ResponseEntity<?> wrongSecret = controller.getUsersByRole("wrong-secret-value", "VOLUNTEER");
        assertEquals(403, wrongSecret.getStatusCode().value());
    }

    @Test
    @DisplayName("Internal volunteer lookup returns only ACTIVE volunteers and sanitizes sensitive fields")
    void testReturnsActiveVolunteersSanitized() {
        AppUser activeVolunteer = new AppUser();
        activeVolunteer.setId(10L);
        activeVolunteer.setUsername("courier1");
        activeVolunteer.setFullName("Active Courier");
        activeVolunteer.setEmail("courier1@test.com");
        activeVolunteer.setPhone("9876543210");
        activeVolunteer.setRole(Role.VOLUNTEER);
        activeVolunteer.setStatus("ACTIVE");
        activeVolunteer.setPassword("encryptedPassword");
        activeVolunteer.setOtpHash("secretHash");
        activeVolunteer.setLatitude(12.9716);
        activeVolunteer.setLongitude(77.5946);

        AppUser inactiveVolunteer = new AppUser();
        inactiveVolunteer.setId(11L);
        inactiveVolunteer.setUsername("courier2");
        inactiveVolunteer.setRole(Role.VOLUNTEER);
        inactiveVolunteer.setStatus("INACTIVE");

        AppUser donor = new AppUser();
        donor.setId(12L);
        donor.setUsername("donor1");
        donor.setRole(Role.DONOR);
        donor.setStatus("ACTIVE");

        when(userRepository.findAll()).thenReturn(List.of(activeVolunteer, inactiveVolunteer, donor));

        ResponseEntity<?> response = controller.getUsersByRole(testSecret, "VOLUNTEER");
        assertEquals(200, response.getStatusCode().value());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> list = (List<Map<String, Object>>) response.getBody();
        assertNotNull(list);
        assertEquals(1, list.size());

        Map<String, Object> vol = list.get(0);
        assertEquals(10L, vol.get("id"));
        assertEquals("Active Courier", vol.get("fullName"));
        assertEquals("ACTIVE", vol.get("status"));
        assertEquals(12.9716, vol.get("latitude"));
        assertEquals(77.5946, vol.get("longitude"));

        // Sensitive credentials must NOT be exposed
        assertFalse(vol.containsKey("password"));
        assertFalse(vol.containsKey("otp"));
        assertFalse(vol.containsKey("otpHash"));
        assertFalse(vol.containsKey("resetToken"));
        assertFalse(vol.containsKey("resetTokenHash"));
    }

    @Test
    @DisplayName("Internal profile lookup by ID returns sanitized user DTO")
    void testGetUserByIdSanitized() {
        AppUser user = new AppUser();
        user.setId(25L);
        user.setUsername("ngo_user");
        user.setFullName("Seva Foundation");
        user.setRole(Role.NGO);
        user.setStatus("ACTIVE");
        user.setNgoVerificationStatus("VERIFIED");
        user.setPassword("secretPass");

        when(userRepository.findById(25L)).thenReturn(Optional.of(user));

        ResponseEntity<?> response = controller.getUserById(testSecret, 25L);
        assertEquals(200, response.getStatusCode().value());

        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) response.getBody();
        assertNotNull(body);
        assertEquals(25L, body.get("id"));
        assertEquals("Seva Foundation", body.get("fullName"));
        assertEquals("VERIFIED", body.get("ngoVerificationStatus"));
        assertFalse(body.containsKey("password"));
    }
}
