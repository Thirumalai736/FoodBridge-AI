package com.foodbridge.auth.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public class VerifyOtpRequest {

    private String value;
    private String email;
    private String otp;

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

    public String getOtp() {
        return otp;
    }

    public void setOtp(String otp) {
        this.otp = otp;
    }

    public String getResolvedValue() {
        if (value != null && !value.isBlank()) return value.trim();
        if (email != null && !email.isBlank()) return email.trim();
        return null;
    }
}