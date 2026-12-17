package com.foodbridge.auth.entity;

import java.util.Locale;

public enum Role {
    DONOR,
    NGO,
    VOLUNTEER,
    ADMIN;

    public static Role fromValue(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        String normalized = value.trim();
        if (normalized.startsWith("ROLE_")) {
            normalized = normalized.substring(5);
        }

        try {
            return Role.valueOf(normalized.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
