package com.foodbridge.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ForgotPasswordRequest {

    private String method;
    private String value;
    private String email;
    private String identifier;

    public String getMethod() {
        return method;
    }

    public void setMethod(String method) {
        this.method = method;
    }

    public String getValue() {
        return value;
    }

    public void setValue(String value) {
        this.value = value;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getIdentifier() {
        return identifier;
    }

    public void setIdentifier(String identifier) {
        this.identifier = identifier;
    }

    public String getResolvedValue() {
        if (value != null && !value.isBlank()) return value.trim();
        if (email != null && !email.isBlank()) return email.trim();
        if (identifier != null && !identifier.isBlank()) return identifier.trim();
        return null;
    }
}