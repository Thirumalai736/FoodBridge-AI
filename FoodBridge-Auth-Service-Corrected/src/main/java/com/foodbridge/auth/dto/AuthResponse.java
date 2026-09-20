package com.foodbridge.auth.dto;

public class AuthResponse {
	private final String token;
	private final String tokenType = "Bearer";
	private final UserResponse user;

	public AuthResponse(String token, UserResponse user) {
		this.token = token;
		this.user = user;
	}

	public String getToken() {
		return token;
	}

	public String getAccessToken() {
		return token;
	}

	public String getTokenType() {
		return tokenType;
	}

	public UserResponse getUser() {
		return user;
	}

	public Long getUserId() {
		return user.getId();
	}

	public String getEmail() {
		return user.getEmail();
	}

	public String getRole() {
		return user.getRole();
	}

	public String getName() {
		return user.getFullName() != null && !user.getFullName().isBlank() ? user.getFullName() : user.getUsername();
	}
}
