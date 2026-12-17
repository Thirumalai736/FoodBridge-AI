package com.foodbridge.auth.dto;

import com.foodbridge.auth.entity.AppUser;

public class UserResponse {
	private Long id;
	private String username;
	private String fullName;
	private String email;
	private String role;
	private String phone;
	private String vehicleType;
	private String vehicleNumber;
	private String organizationName;
	private String contactPerson;
	private String donorType;
	private String ngoName;
	private String registrationNumber;
	private String authorizedPersonName;
	private Integer capacityKg;
	private String address;
	private Double latitude;
	private Double longitude;
	private String profilePhoto;
	private String idNumber;
	private String status;
	private String accountStatus;
	private String ngoVerificationStatus;
	private String certificateUrl;
	private java.time.LocalDateTime createdAt;

	public static UserResponse from(AppUser u) {
		UserResponse r = new UserResponse();
		r.id = u.getId();
		r.username = u.getUsername();
		r.fullName = u.getFullName();
		r.email = u.getEmail();
		r.role = u.getRole().name();
		r.phone = u.getPhone();
		r.vehicleType = u.getVehicleType();
		r.vehicleNumber = u.getVehicleNumber();
		r.organizationName = u.getOrganizationName();
		r.contactPerson = u.getContactPerson();
		r.donorType = u.getDonorType();
		r.ngoName = u.getNgoName();
		r.registrationNumber = u.getRegistrationNumber();
		r.authorizedPersonName = u.getAuthorizedPersonName();
		r.capacityKg = u.getCapacityKg();
		r.address = u.getAddress();
		r.latitude = u.getLatitude();
		r.longitude = u.getLongitude();
		r.profilePhoto = u.getProfilePhoto();
		r.idNumber = u.getIdNumber();
		r.status = u.getStatus();
		r.accountStatus = u.getStatus();
		r.ngoVerificationStatus = u.getNgoVerificationStatus();
		r.certificateUrl = u.getCertificateUrl();
		r.createdAt = u.getCreatedAt();
		r.isAvailable = u.getIsAvailable() != null ? u.getIsAvailable() : true;
		r.availability = r.isAvailable;
		return r;
	}

	private Boolean isAvailable;
	private Boolean availability;

	public Boolean getIsAvailable() {
		return isAvailable;
	}

	public void setIsAvailable(Boolean isAvailable) {
		this.isAvailable = isAvailable;
		this.availability = isAvailable;
	}

	public Boolean getAvailability() {
		return availability;
	}

	public void setAvailability(Boolean availability) {
		this.availability = availability;
		this.isAvailable = availability;
	}

	public Long getId() {
		return id;
	}

	public String getUsername() {
		return username;
	}

	public String getFullName() {
		return fullName;
	}

	public String getEmail() {
		return email;
	}

	public String getRole() {
		return role;
	}

	public String getPhone() {
		return phone;
	}

	public String getVehicleType() {
		return vehicleType;
	}

	public String getVehicleNumber() {
		return vehicleNumber;
	}

	public String getOrganizationName() {
		return organizationName;
	}

	public String getContactPerson() {
		return contactPerson;
	}

	public String getDonorType() {
		return donorType;
	}

	public String getNgoName() {
		return ngoName;
	}

	public String getRegistrationNumber() {
		return registrationNumber;
	}

	public String getAuthorizedPersonName() {
		return authorizedPersonName;
	}

	public Integer getCapacityKg() {
		return capacityKg;
	}

	public String getAddress() {
		return address;
	}

	public Double getLatitude() {
		return latitude;
	}

	public Double getLongitude() {
		return longitude;
	}

	public String getProfilePhoto() {
		return profilePhoto;
	}

	public String getIdNumber() {
		return idNumber;
	}

	public String getStatus() {
		return status;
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

	public String getCertificateUrl() {
		return certificateUrl;
	}

	public void setCertificateUrl(String certificateUrl) {
		this.certificateUrl = certificateUrl;
	}

	public java.time.LocalDateTime getCreatedAt() {
		return createdAt;
	}

	public void setCreatedAt(java.time.LocalDateTime createdAt) {
		this.createdAt = createdAt;
	}
}
