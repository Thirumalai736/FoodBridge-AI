package com.foodbridge.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class ResendOtpRequest {

    private String value;
    private String email;
    private String method;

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

    public String getMethod() {
        return method;
    }

    public void setMethod(String method) {
        this.method = method;
    }

    public String getResolvedValue() {
        if (value != null && !value.isBlank()) return value.trim();
        if (email != null && !email.isBlank()) return email.trim();
        return null;
    }
}