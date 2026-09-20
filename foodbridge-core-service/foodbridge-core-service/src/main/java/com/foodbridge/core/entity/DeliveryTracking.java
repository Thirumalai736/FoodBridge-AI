package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "delivery_tracking")
public class DeliveryTracking {

    @Id
    private Long id;


    private Long pickupId;
    private Long donationId;
    private Long volunteerId;
    private Double currentLatitude;
    private Double currentLongitude;
    private String status; // EN_ROUTE_TO_PICKUP, AT_PICKUP, EN_ROUTE_TO_NGO, DELIVERED
    private Double distanceRemainingKm;
    private Integer estimatedMinutesRemaining;
    private LocalDateTime updatedAt;

    public DeliveryTracking() {
    }

    public DeliveryTracking(Long id, Long pickupId, Long donationId, Long volunteerId, Double currentLatitude, Double currentLongitude, String status, Double distanceRemainingKm, Integer estimatedMinutesRemaining, LocalDateTime updatedAt) {
        this.id = id;
        this.pickupId = pickupId;
        this.donationId = donationId;
        this.volunteerId = volunteerId;
        this.currentLatitude = currentLatitude;
        this.currentLongitude = currentLongitude;
        this.status = status;
        this.distanceRemainingKm = distanceRemainingKm;
        this.estimatedMinutesRemaining = estimatedMinutesRemaining;
        this.updatedAt = updatedAt;
    }

    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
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

    public Long getVolunteerId() {
        return volunteerId;
    }

    public void setVolunteerId(Long volunteerId) {
        this.volunteerId = volunteerId;
    }

    public Double getCurrentLatitude() {
        return currentLatitude;
    }

    public void setCurrentLatitude(Double currentLatitude) {
        this.currentLatitude = currentLatitude;
    }

    public Double getCurrentLongitude() {
        return currentLongitude;
    }

    public void setCurrentLongitude(Double currentLongitude) {
        this.currentLongitude = currentLongitude;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Double getDistanceRemainingKm() {
        return distanceRemainingKm;
    }

    public void setDistanceRemainingKm(Double distanceRemainingKm) {
        this.distanceRemainingKm = distanceRemainingKm;
    }

    public Integer getEstimatedMinutesRemaining() {
        return estimatedMinutesRemaining;
    }

    public void setEstimatedMinutesRemaining(Integer estimatedMinutesRemaining) {
        this.estimatedMinutesRemaining = estimatedMinutesRemaining;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long pickupId;
        private Long donationId;
        private Long volunteerId;
        private Double currentLatitude;
        private Double currentLongitude;
        private String status;
        private Double distanceRemainingKm;
        private Integer estimatedMinutesRemaining;
        private LocalDateTime updatedAt;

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

        public Builder volunteerId(Long volunteerId) {
            this.volunteerId = volunteerId;
            return this;
        }

        public Builder currentLatitude(Double currentLatitude) {
            this.currentLatitude = currentLatitude;
            return this;
        }

        public Builder currentLongitude(Double currentLongitude) {
            this.currentLongitude = currentLongitude;
            return this;
        }

        public Builder status(String status) {
            this.status = status;
            return this;
        }

        public Builder distanceRemainingKm(Double distanceRemainingKm) {
            this.distanceRemainingKm = distanceRemainingKm;
            return this;
        }

        public Builder estimatedMinutesRemaining(Integer estimatedMinutesRemaining) {
            this.estimatedMinutesRemaining = estimatedMinutesRemaining;
            return this;
        }

        public Builder updatedAt(LocalDateTime updatedAt) {
            this.updatedAt = updatedAt;
            return this;
        }

        public DeliveryTracking build() {
            return new DeliveryTracking(id, pickupId, donationId, volunteerId, currentLatitude, currentLongitude, status, distanceRemainingKm, estimatedMinutesRemaining, updatedAt);
        }
    }
}
