package com.foodbridge.core.client;

public class TokenIntrospectionResult {
    private boolean valid;
    private boolean active;
    private String status;
    private String accountStatus;
    private String ngoVerificationStatus;
    private String role;
    private boolean tokenVersionValid = true;
    private Integer tokenVersion;
    private String email;
    private String error;

    public static TokenIntrospectionResult notFound() {
        TokenIntrospectionResult r = new TokenIntrospectionResult();
        r.valid = false;
        r.active = false;
        r.status = "NOT_FOUND";
        r.error = "User not found";
        return r;
    }

    public static TokenIntrospectionResult serviceUnavailable(String error) {
        TokenIntrospectionResult r = new TokenIntrospectionResult();
        r.valid = false;
        r.active = false;
        r.status = "SERVICE_UNAVAILABLE";
        r.error = error;
        return r;
    }

    public static TokenIntrospectionResult internalAuthFailure(String error) {
        TokenIntrospectionResult r = new TokenIntrospectionResult();
        r.valid = false;
        r.active = false;
        r.status = "INTERNAL_AUTH_FAILURE";
        r.error = error;
        return r;
    }

    public static TokenIntrospectionResult clientError(int statusCode, String error) {
        TokenIntrospectionResult r = new TokenIntrospectionResult();
        r.valid = false;
        r.active = false;
        r.status = "CLIENT_ERROR_" + statusCode;
        r.error = error;
        return r;
    }

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAccountStatus() {
        return accountStatus;
    }

    public void setAccountStatus(String accountStatus) {
        this.accountStatus = accountStatus;
    }

    public String getNgoVerificationStatus() {
        return ngoVerificationStatus;
    }

    public void setNgoVerificationStatus(String ngoVerificationStatus) {
        this.ngoVerificationStatus = ngoVerificationStatus;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public boolean isTokenVersionValid() {
        return tokenVersionValid;
    }

    public void setTokenVersionValid(boolean tokenVersionValid) {
        this.tokenVersionValid = tokenVersionValid;
    }

    public Integer getTokenVersion() {
        return tokenVersion;
    }

    public void setTokenVersion(Integer tokenVersion) {
        this.tokenVersion = tokenVersion;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getError() {
        return error;
    }

    public void setError(String error) {
        this.error = error;
    }
}
