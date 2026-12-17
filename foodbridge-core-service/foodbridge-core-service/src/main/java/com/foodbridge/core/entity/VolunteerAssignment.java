package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "volunteer_assignments")
public class VolunteerAssignment {

    @Id
    private Long id;


    private Long pickupId;
    private Long donationId;
    private Long ngoId;
    private Long volunteerId;
    private Long volunteerUserId;
    private String volunteerName;
    private String foodName;
    private String donorName;
    private String donorAddress;
    private String ngoName;
    private String ngoAddress;
    private Double distanceKm;
    private String eta;
    private String status; // PENDING, ACCEPTED, REJECTED, TIMED_OUT, COMPLETED
    private LocalDateTime assignedAt;
    private LocalDateTime expiresAt;
    private LocalDateTime scheduledPickupTime;
    private LocalDateTime pickupWindowStart;
    private LocalDateTime pickupWindowEnd;
    private String routingNotes;

    private Long donorId;
    private Double pickupLatitude;
    private Double pickupLongitude;
    private Double destinationLatitude;
    private Double destinationLongitude;
    private LocalDateTime responseAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime pickupAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime lastLocationUpdateAt;
    @org.springframework.data.annotation.Transient
    private Long remainingSeconds;

    public Long getRemainingSeconds() {
        if (remainingSeconds != null) {
            return remainingSeconds;
        }
        if (expiresAt != null) {
            long diff = java.time.Duration.between(LocalDateTime.now(), expiresAt).getSeconds();
            return Math.max(0, diff);
        }
        return null;
    }

    public void setRemainingSeconds(Long remainingSeconds) {
        this.remainingSeconds = remainingSeconds;
    }

    public Long getAssignmentId() {
        return this.id;
    }

    public void setAssignmentId(Long assignmentId) {
        this.id = assignmentId;
    }

    public LocalDateTime getOfferedAt() {
        return this.assignedAt;
    }

    public void setOfferedAt(LocalDateTime offeredAt) {
        this.assignedAt = offeredAt;
    }

    public VolunteerAssignment() {
    }

    public VolunteerAssignment(Long id, Long pickupId, Long donationId, Long ngoId, Long volunteerId, Long volunteerUserId, String volunteerName, String foodName, String donorName, String donorAddress, String ngoName, String ngoAddress, Double distanceKm, String eta, String status, LocalDateTime assignedAt, LocalDateTime expiresAt) {
        this.id = id;
        this.pickupId = pickupId;
        this.donationId = donationId;
        this.ngoId = ngoId;
        this.volunteerId = volunteerId;
        this.volunteerUserId = volunteerUserId;
        this.volunteerName = volunteerName;
        this.foodName = foodName;
        this.donorName = donorName;
        this.donorAddress = donorAddress;
        this.ngoName = ngoName;
        this.ngoAddress = ngoAddress;
        this.distanceKm = distanceKm;
        this.eta = eta;
        this.status = status;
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

    public String getVolunteerName() {
        return volunteerName;
    }

    public void setVolunteerName(String volunteerName) {
        this.volunteerName = volunteerName;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public LocalDateTime getScheduledPickupTime() {
        return scheduledPickupTime;
    }

    public void setScheduledPickupTime(LocalDateTime scheduledPickupTime) {
        this.scheduledPickupTime = scheduledPickupTime;
    }

    public LocalDateTime getPickupWindowStart() {
        return pickupWindowStart;
    }

    public void setPickupWindowStart(LocalDateTime pickupWindowStart) {
        this.pickupWindowStart = pickupWindowStart;
    }

    public LocalDateTime getPickupWindowEnd() {
        return pickupWindowEnd;
    }

    public void setPickupWindowEnd(LocalDateTime pickupWindowEnd) {
        this.pickupWindowEnd = pickupWindowEnd;
    }

    public String getRoutingNotes() {
        return routingNotes;
    }

    public void setRoutingNotes(String routingNotes) {
        this.routingNotes = routingNotes;
    }

    public Long getDonorId() {
        return donorId;
    }

    public void setDonorId(Long donorId) {
        this.donorId = donorId;
    }

    public Double getPickupLatitude() {
        return pickupLatitude;
    }

    public void setPickupLatitude(Double pickupLatitude) {
        this.pickupLatitude = pickupLatitude;
    }

    public Double getPickupLongitude() {
        return pickupLongitude;
    }

    public void setPickupLongitude(Double pickupLongitude) {
        this.pickupLongitude = pickupLongitude;
    }

    public Double getDestinationLatitude() {
        return destinationLatitude;
    }

    public void setDestinationLatitude(Double destinationLatitude) {
        this.destinationLatitude = destinationLatitude;
    }

    public Double getDestinationLongitude() {
        return destinationLongitude;
    }

    public void setDestinationLongitude(Double destinationLongitude) {
        this.destinationLongitude = destinationLongitude;
    }

    public LocalDateTime getResponseAt() {
        return responseAt;
    }

    public void setResponseAt(LocalDateTime responseAt) {
        this.responseAt = responseAt;
    }

    public LocalDateTime getAcceptedAt() {
        return acceptedAt;
    }

    public void setAcceptedAt(LocalDateTime acceptedAt) {
        this.acceptedAt = acceptedAt;
    }

    public LocalDateTime getPickupAt() {
        return pickupAt;
    }

    public void setPickupAt(LocalDateTime pickupAt) {
        this.pickupAt = pickupAt;
    }

    public LocalDateTime getDeliveredAt() {
        return deliveredAt;
    }

    public void setDeliveredAt(LocalDateTime deliveredAt) {
        this.deliveredAt = deliveredAt;
    }

    public LocalDateTime getLastLocationUpdateAt() {
        return lastLocationUpdateAt;
    }

    public void setLastLocationUpdateAt(LocalDateTime lastLocationUpdateAt) {
        this.lastLocationUpdateAt = lastLocationUpdateAt;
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
        private String volunteerName;
        private String foodName;
        private String donorName;
        private String donorAddress;
        private String ngoName;
        private String ngoAddress;
        private Double distanceKm;
        private String eta;
        private String status;
        private LocalDateTime assignedAt;
        private LocalDateTime expiresAt;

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

        public Builder volunteerName(String volunteerName) {
            this.volunteerName = volunteerName;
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

        public Builder status(String status) {
            this.status = status;
            return this;
        }

        public Builder assignedAt(LocalDateTime assignedAt) {
            this.assignedAt = assignedAt;
            return this;
        }

        public Builder expiresAt(LocalDateTime expiresAt) {
            this.expiresAt = expiresAt;
            return this;
        }

        public Builder scheduledPickupTime(LocalDateTime scheduledPickupTime) {
            this.scheduledPickupTime = scheduledPickupTime;
            return this;
        }

        public Builder pickupWindowStart(LocalDateTime pickupWindowStart) {
            this.pickupWindowStart = pickupWindowStart;
            return this;
        }

        public Builder pickupWindowEnd(LocalDateTime pickupWindowEnd) {
            this.pickupWindowEnd = pickupWindowEnd;
            return this;
        }

        public Builder routingNotes(String routingNotes) {
            this.routingNotes = routingNotes;
            return this;
        }

        public Builder donorId(Long donorId) {
            this.donorId = donorId;
            return this;
        }

        public Builder pickupLatitude(Double pickupLatitude) {
            this.pickupLatitude = pickupLatitude;
            return this;
        }

        public Builder pickupLongitude(Double pickupLongitude) {
            this.pickupLongitude = pickupLongitude;
            return this;
        }

        public Builder destinationLatitude(Double destinationLatitude) {
            this.destinationLatitude = destinationLatitude;
            return this;
        }

        public Builder destinationLongitude(Double destinationLongitude) {
            this.destinationLongitude = destinationLongitude;
            return this;
        }

        public Builder responseAt(LocalDateTime responseAt) {
            this.responseAt = responseAt;
            return this;
        }

        public Builder acceptedAt(LocalDateTime acceptedAt) {
            this.acceptedAt = acceptedAt;
            return this;
        }

        public Builder pickupAt(LocalDateTime pickupAt) {
            this.pickupAt = pickupAt;
            return this;
        }

        public Builder deliveredAt(LocalDateTime deliveredAt) {
            this.deliveredAt = deliveredAt;
            return this;
        }

        public Builder lastLocationUpdateAt(LocalDateTime lastLocationUpdateAt) {
            this.lastLocationUpdateAt = lastLocationUpdateAt;
            return this;
        }

        private LocalDateTime scheduledPickupTime;
        private LocalDateTime pickupWindowStart;
        private LocalDateTime pickupWindowEnd;
        private String routingNotes;
        private Long donorId;
        private Double pickupLatitude;
        private Double pickupLongitude;
        private Double destinationLatitude;
        private Double destinationLongitude;
        private LocalDateTime responseAt;
        private LocalDateTime acceptedAt;
        private LocalDateTime pickupAt;
        private LocalDateTime deliveredAt;
        private LocalDateTime lastLocationUpdateAt;

        public VolunteerAssignment build() {
            VolunteerAssignment va = new VolunteerAssignment(id, pickupId, donationId, ngoId, volunteerId, volunteerUserId, volunteerName, foodName, donorName, donorAddress, ngoName, ngoAddress, distanceKm, eta, status, assignedAt, expiresAt);
            va.setScheduledPickupTime(this.scheduledPickupTime);
            va.setPickupWindowStart(this.pickupWindowStart);
            va.setPickupWindowEnd(this.pickupWindowEnd);
            va.setRoutingNotes(this.routingNotes);
            va.setDonorId(this.donorId);
            va.setPickupLatitude(this.pickupLatitude);
            va.setPickupLongitude(this.pickupLongitude);
            va.setDestinationLatitude(this.destinationLatitude);
            va.setDestinationLongitude(this.destinationLongitude);
            va.setResponseAt(this.responseAt);
            va.setAcceptedAt(this.acceptedAt);
            va.setPickupAt(this.pickupAt);
            va.setDeliveredAt(this.deliveredAt);
            va.setLastLocationUpdateAt(this.lastLocationUpdateAt);
            return va;
        }
    }
}
