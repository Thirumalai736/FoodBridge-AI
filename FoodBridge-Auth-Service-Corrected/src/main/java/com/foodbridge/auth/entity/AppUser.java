package com.foodbridge.auth.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "fb_users", uniqueConstraints = {
	@UniqueConstraint(columnNames = "email"),
	@UniqueConstraint(name = "uk_fb_users_registration_number", columnNames = "registrationNumber")
})
public class AppUser {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 100)
	private String username;

	@Column(length = 120)
	private String fullName;

	@Column(nullable = false, unique = true, length = 160)
	private String email;

	@Column(nullable = false, length = 255)
	private String password;

	@Convert(converter = RoleAttributeConverter.class)
	@Column(nullable = false, length = 20)
	private Role role;

	@Column(length = 20)
	private String phone;

	@Column(length = 30)
	private String vehicleType;

	@Column(length = 30)
	private String vehicleNumber;

	@Column(length = 100)
	private String organizationName;

	@Column(length = 100)
	private String contactPerson;

	@Column(length = 40)
	private String donorType;

	@Column(length = 140)
	private String ngoName;

	@Column(unique = true, length = 100)
	private String registrationNumber;

	@Column(length = 120)
	private String authorizedPersonName;

	private Integer capacityKg;

	@Column(length = 500)
	private String address;

	private Double latitude;
	private Double longitude;

	@Column(columnDefinition = "LONGTEXT")
	private String profilePhoto;

	@Column(length = 80)
	private String idNumber;

	@Column(nullable = false, length = 20)
	private String status = "ACTIVE";

	@Column(name = "ngo_verification_status", length = 30)
	private String ngoVerificationStatus;

	@Column(name = "certificate_url", length = 500)
	private String certificateUrl;

	@Column(name = "created_at")
	private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();
	
	@Column(name = "otp_hash", length = 120)
	private String otpHash;

	private java.time.LocalDateTime otpExpiry;

	private Integer otpAttempts = 0;

	@Column(name = "reset_token_hash", length = 100)
	private String resetTokenHash;

	private java.time.LocalDateTime resetTokenExpiry;

	@Column(name = "token_version", nullable = false)
	private Integer tokenVersion = 1;

	@Column(name = "is_available")
	private Boolean isAvailable = true;

	public Boolean getIsAvailable() {
		return isAvailable != null ? isAvailable : true;
	}

	public void setIsAvailable(Boolean isAvailable) {
		this.isAvailable = isAvailable;
	}

	public Long getId() {
		return id;
	}

	public void setId(Long id) {
		this.id = id;
	}

	public String getUsername() {
		return username;
	}

	public void setUsername(String username) {
		this.username = username;
	}

	public String getFullName() {
		return fullName;
	}

	public void setFullName(String fullName) {
		this.fullName = fullName;
	}

	public String getEmail() {
		return email;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public String getPassword() {
		return password;
	}

	public void setPassword(String password) {
		this.password = password;
	}

	public Role getRole() {
		return role;
	}

	public void setRole(Role role) {
		this.role = role;
	}

	public String getPhone() {
		return phone;
	}

	public void setPhone(String phone) {
		this.phone = phone;
	}

	public String getVehicleType() {
		return vehicleType;
	}

	public void setVehicleType(String vehicleType) {
		this.vehicleType = vehicleType;
	}

	public String getVehicleNumber() {
		return vehicleNumber;
	}

	public void setVehicleNumber(String vehicleNumber) {
		this.vehicleNumber = vehicleNumber;
	}

	public String getOrganizationName() {
		return organizationName;
	}

	public void setOrganizationName(String organizationName) {
		this.organizationName = organizationName;
	}

	public String getContactPerson() {
		return contactPerson;
	}

	public void setContactPerson(String contactPerson) {
		this.contactPerson = contactPerson;
	}

	public String getDonorType() {
		return donorType;
	}

	public void setDonorType(String donorType) {
		this.donorType = donorType;
	}

	public String getNgoName() {
		return ngoName;
	}

	public void setNgoName(String ngoName) {
		this.ngoName = ngoName;
	}

	public String getRegistrationNumber() {
		return registrationNumber;
	}

	public void setRegistrationNumber(String registrationNumber) {
		this.registrationNumber = (registrationNumber != null && !registrationNumber.trim().isEmpty())
				? registrationNumber.trim().toUpperCase()
				: null;
	}

	public String getAuthorizedPersonName() {
		return authorizedPersonName;
	}

	public void setAuthorizedPersonName(String authorizedPersonName) {
		this.authorizedPersonName = authorizedPersonName;
	}

	public Integer getCapacityKg() {
		return capacityKg;
	}

	public void setCapacityKg(Integer capacityKg) {
		this.capacityKg = capacityKg;
	}

	public String getAddress() {
		return address;
	}

	public void setAddress(String address) {
		this.address = address;
	}

	public Double getLatitude() {
		return latitude;
	}

	public void setLatitude(Double latitude) {
		this.latitude = latitude;
	}

	public Double getLongitude() {
		return longitude;
	}

	public void setLongitude(Double longitude) {
		this.longitude = longitude;
	}

	public String getProfilePhoto() {
		return profilePhoto;
	}

	public void setProfilePhoto(String profilePhoto) {
		this.profilePhoto = profilePhoto;
	}

	public String getIdNumber() {
		return idNumber;
	}

	public void setIdNumber(String idNumber) {
		this.idNumber = idNumber;
	}

	public String getStatus() {
		return status;
	}

	public void setStatus(String status) {
		this.status = status;
	}
	public String getOtpHash() {
	    return otpHash;
	}

	public void setOtpHash(String otpHash) {
	    this.otpHash = otpHash;
	}

	public String getOtp() {
	    return otpHash;
	}

	public void setOtp(String otp) {
	    this.otpHash = otp;
	}

	public java.time.LocalDateTime getOtpExpiry() {
	    return otpExpiry;
	}

	public void setOtpExpiry(java.time.LocalDateTime otpExpiry) {
	    this.otpExpiry = otpExpiry;
	}

	public Integer getOtpAttempts() {
		return otpAttempts;
	}

	public void setOtpAttempts(Integer otpAttempts) {
		this.otpAttempts = otpAttempts;
	}

	public String getResetTokenHash() {
	    return resetTokenHash;
	}

	public void setResetTokenHash(String resetTokenHash) {
	    this.resetTokenHash = resetTokenHash;
	}

	public String getResetToken() {
	    return resetTokenHash;
	}

	public void setResetToken(String resetToken) {
	    this.resetTokenHash = resetToken;
	}

	public java.time.LocalDateTime getResetTokenExpiry() {
	    return resetTokenExpiry;
	}

	public void setResetTokenExpiry(java.time.LocalDateTime resetTokenExpiry) {
	    this.resetTokenExpiry = resetTokenExpiry;
	}

	public Integer getTokenVersion() {
		return tokenVersion != null ? tokenVersion : 1;
	}

	public void setTokenVersion(Integer tokenVersion) {
		this.tokenVersion = tokenVersion;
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

	public String getAccountStatus() {
		return status;
	}

	public void setAccountStatus(String accountStatus) {
		this.status = accountStatus;
	}
	
}
