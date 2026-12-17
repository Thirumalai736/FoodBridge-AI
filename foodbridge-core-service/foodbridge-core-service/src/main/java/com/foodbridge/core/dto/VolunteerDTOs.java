package com.foodbridge.core.dto;

public class VolunteerDTOs {

    public static class VolunteerAssignmentDTO {
        private Long id;
        private Long pickupId;
        private Long donationId;
        private Long ngoId;
        private Long volunteerId;
        private Long volunteerUserId;
        private String status;
        private String foodName;
        private String donorName;
        private String donorAddress;
        private String ngoName;
        private String ngoAddress;
        private Double distanceKm;
        private String eta;
        private String assignedAt;
        private String expiresAt;

        public VolunteerAssignmentDTO() {
        }

        public VolunteerAssignmentDTO(Long id, Long pickupId, Long donationId, Long ngoId, Long volunteerId, Long volunteerUserId, String status, String foodName, String donorName, String donorAddress, String ngoName, String ngoAddress, Double distanceKm, String eta, String assignedAt, String expiresAt) {
            this.id = id;
            this.pickupId = pickupId;
            this.donationId = donationId;
            this.ngoId = ngoId;
            this.volunteerId = volunteerId;
            this.volunteerUserId = volunteerUserId;
            this.status = status;
            this.foodName = foodName;
            this.donorName = donorName;
            this.donorAddress = donorAddress;
            this.ngoName = ngoName;
            this.ngoAddress = ngoAddress;
            this.distanceKm = distanceKm;
            this.eta = eta;
            this.assignedAt = assignedAt;
            this.expiresAt = expiresAt;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public Long getPickupId() {
            return pickupId;
        }

        public void setPickupId(Long pickupId) {
            this.pickupId = pickupId;
        }

        public Long getDonationId() {
            return donationId;
        }

        public void setDonationId(Long donationId) {
            this.donationId = donationId;
        }

        public Long getNgoId() {
            return ngoId;
        }

        public void setNgoId(Long ngoId) {
            this.ngoId = ngoId;
        }

        public Long getVolunteerId() {
            return volunteerId;
        }

        public void setVolunteerId(Long volunteerId) {
            this.volunteerId = volunteerId;
        }

        public Long getVolunteerUserId() {
            return volunteerUserId;
        }

        public void setVolunteerUserId(Long volunteerUserId) {
            this.volunteerUserId = volunteerUserId;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public String getPickupStatus() {
            return status;
        }

        public void setPickupStatus(String pickupStatus) {
            this.status = pickupStatus;
        }

        public String getAssignmentStatus() {
            return status;
        }

        public void setAssignmentStatus(String assignmentStatus) {
            this.status = assignmentStatus;
        }

        public String getFoodName() {
            return foodName;
        }

        public void setFoodName(String foodName) {
            this.foodName = foodName;
        }

        public String getDonorName() {
            return donorName;
        }

        public void setDonorName(String donorName) {
            this.donorName = donorName;
        }

        public String getDonorAddress() {
            return donorAddress;
        }

        public void setDonorAddress(String donorAddress) {
            this.donorAddress = donorAddress;
        }

        public String getNgoName() {
            return ngoName;
        }

        public void setNgoName(String ngoName) {
            this.ngoName = ngoName;
        }

        public String getNgoAddress() {
            return ngoAddress;
        }

        public void setNgoAddress(String ngoAddress) {
            this.ngoAddress = ngoAddress;
        }

        public Double getDistanceKm() {
            return distanceKm;
        }

        public void setDistanceKm(Double distanceKm) {
            this.distanceKm = distanceKm;
        }

        public String getEta() {
            return eta;
        }

        public void setEta(String eta) {
            this.eta = eta;
        }

        public String getAssignedAt() {
            return assignedAt;
        }

        public void setAssignedAt(String assignedAt) {
            this.assignedAt = assignedAt;
        }

        public String getExpiresAt() {
            return expiresAt;
        }

        public void setExpiresAt(String expiresAt) {
            this.expiresAt = expiresAt;
        }

        public static Builder builder() {
            return new Builder();
        }

        public static class Builder {
            private Long id;
            private Long pickupId;
            private Long donationId;
            private Long ngoId;
            private Long volunteerId;
            private Long volunteerUserId;
            private String status;
            private String foodName;
            private String donorName;
            private String donorAddress;
            private String ngoName;
            private String ngoAddress;
            private Double distanceKm;
            private String eta;
            private String assignedAt;
            private String expiresAt;

            public Builder id(Long id) {
                this.id = id;
                return this;
            }

            public Builder pickupId(Long pickupId) {
                this.pickupId = pickupId;
                return this;
            }

            public Builder donationId(Long donationId) {
                this.donationId = donationId;
                return this;
            }

            public Builder ngoId(Long ngoId) {
                this.ngoId = ngoId;
                return this;
            }

            public Builder volunteerId(Long volunteerId) {
                this.volunteerId = volunteerId;
                return this;
            }

            public Builder volunteerUserId(Long volunteerUserId) {
                this.volunteerUserId = volunteerUserId;
                return this;
            }

            public Builder status(String status) {
                this.status = status;
                return this;
            }

            public Builder foodName(String foodName) {
                this.foodName = foodName;
                return this;
            }

            public Builder donorName(String donorName) {
                this.donorName = donorName;
                return this;
            }

            public Builder donorAddress(String donorAddress) {
                this.donorAddress = donorAddress;
                return this;
            }

            public Builder ngoName(String ngoName) {
                this.ngoName = ngoName;
                return this;
            }

            public Builder ngoAddress(String ngoAddress) {
                this.ngoAddress = ngoAddress;
                return this;
            }

            public Builder distanceKm(Double distanceKm) {
                this.distanceKm = distanceKm;
                return this;
            }

            public Builder eta(String eta) {
                this.eta = eta;
                return this;
            }

            public Builder assignedAt(String assignedAt) {
                this.assignedAt = assignedAt;
                return this;
            }

            public Builder expiresAt(String expiresAt) {
                this.expiresAt = expiresAt;
                return this;
            }

            public VolunteerAssignmentDTO build() {
                return new VolunteerAssignmentDTO(id, pickupId, donationId, ngoId, volunteerId, volunteerUserId, status, foodName, donorName, donorAddress, ngoName, ngoAddress, distanceKm, eta, assignedAt, expiresAt);
            }
        }
    }

    public static class LocationUpdateDTO {
        private Double latitude;
        private Double longitude;

        public LocationUpdateDTO() {
        }

        public LocationUpdateDTO(Double latitude, Double longitude) {
            this.latitude = latitude;
            this.longitude = longitude;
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
    }

    public static class AvailableVolunteerDTO {
        private Long id;
        private Long userId;
        private String fullName;
        private String phone;
        private String email;
        private String vehicleType;
        private String vehicleNumber;
        private Double latitude;
        private Double longitude;
        private Double distanceKm;
        private String eta;
        private Double trustScore;
        private Boolean isAvailable;

        public AvailableVolunteerDTO() {}

        public AvailableVolunteerDTO(Long id, Long userId, String fullName, String phone, String email,
                                     String vehicleType, String vehicleNumber, Double latitude, Double longitude,
                                     Double distanceKm, String eta, Double trustScore, Boolean isAvailable) {
            this.id = id;
            this.userId = userId;
            this.fullName = fullName;
            this.phone = phone;
            this.email = email;
            this.vehicleType = vehicleType;
            this.vehicleNumber = vehicleNumber;
            this.latitude = latitude;
            this.longitude = longitude;
            this.distanceKm = distanceKm;
            this.eta = eta;
            this.trustScore = trustScore;
            this.isAvailable = isAvailable;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getVehicleType() { return vehicleType; }
        public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
        public String getVehicleNumber() { return vehicleNumber; }
        public void setVehicleNumber(String vehicleNumber) { this.vehicleNumber = vehicleNumber; }
        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }
        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }
        public Double getDistanceKm() { return distanceKm; }
        public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
        public String getEta() { return eta; }
        public void setEta(String eta) { this.eta = eta; }
        public Double getTrustScore() { return trustScore; }
        public void setTrustScore(Double trustScore) { this.trustScore = trustScore; }
        public Boolean getIsAvailable() { return isAvailable; }
        public void setIsAvailable(Boolean isAvailable) { this.isAvailable = isAvailable; }
    }
}

