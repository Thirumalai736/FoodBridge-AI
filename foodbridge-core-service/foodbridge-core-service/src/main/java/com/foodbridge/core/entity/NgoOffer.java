package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "ngo_offers")
public class NgoOffer {

    @Id
    private Long id;

    private Long donationId;
    private Long ngoId;
    private Long ngoUserId;
    private String ngoName;
    private Double distanceKm;
    private String status; // OFFERED, ACCEPTED, REJECTED, EXPIRED
    private LocalDateTime offeredAt;
    private LocalDateTime expiresAt;
    private LocalDateTime responseAt;

    public NgoOffer() {
    }

    public NgoOffer(Long id, Long donationId, Long ngoId, Long ngoUserId, String ngoName, Double distanceKm, String status, LocalDateTime offeredAt, LocalDateTime expiresAt, LocalDateTime responseAt) {
        this.id = id;
        this.donationId = donationId;
        this.ngoId = ngoId;
        this.ngoUserId = ngoUserId;
        this.ngoName = ngoName;
        this.distanceKm = distanceKm;
        this.status = status;
        this.offeredAt = offeredAt;
        this.expiresAt = expiresAt;
        this.responseAt = responseAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public Long getNgoUserId() {
        return ngoUserId;
    }

    public void setNgoUserId(Long ngoUserId) {
        this.ngoUserId = ngoUserId;
    }

    public String getNgoName() {
        return ngoName;
    }

    public void setNgoName(String ngoName) {
        this.ngoName = ngoName;
    }

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getOfferedAt() {
        return offeredAt;
    }

    public void setOfferedAt(LocalDateTime offeredAt) {
        this.offeredAt = offeredAt;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(LocalDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public LocalDateTime getResponseAt() {
        return responseAt;
    }

    public void setResponseAt(LocalDateTime responseAt) {
        this.responseAt = responseAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long donationId;
        private Long ngoId;
        private Long ngoUserId;
        private String ngoName;
        private Double distanceKm;
        private String status;
        private LocalDateTime offeredAt;
        private LocalDateTime expiresAt;
        private LocalDateTime responseAt;

        public Builder id(Long id) {
            this.id = id;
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

        public Builder ngoUserId(Long ngoUserId) {
            this.ngoUserId = ngoUserId;
            return this;
        }

        public Builder ngoName(String ngoName) {
            this.ngoName = ngoName;
            return this;
        }

        public Builder distanceKm(Double distanceKm) {
            this.distanceKm = distanceKm;
            return this;
        }

        public Builder status(String status) {
            this.status = status;
            return this;
        }

        public Builder offeredAt(LocalDateTime offeredAt) {
            this.offeredAt = offeredAt;
            return this;
        }

        public Builder expiresAt(LocalDateTime expiresAt) {
            this.expiresAt = expiresAt;
            return this;
        }

        public Builder responseAt(LocalDateTime responseAt) {
            this.responseAt = responseAt;
            return this;
        }

        public NgoOffer build() {
            return new NgoOffer(id, donationId, ngoId, ngoUserId, ngoName, distanceKm, status, offeredAt, expiresAt, responseAt);
        }
    }
}
