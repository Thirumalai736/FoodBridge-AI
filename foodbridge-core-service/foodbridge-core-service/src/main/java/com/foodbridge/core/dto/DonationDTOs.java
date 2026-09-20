package com.foodbridge.core.dto;

public class DonationDTOs {

    public static class DonationRequest {
        private String foodName;
        private Double quantityKg;
        private Integer estimatedServings;
        private String category;
        private String expiryTime;
        private String preparedTime;
        private String pickupAddress;
        private Double latitude;
        private Double longitude;
        private String storageCondition;
        private String imageUrl;

        public DonationRequest() {
        }

        public DonationRequest(String foodName, Double quantityKg, Integer estimatedServings, String category, String expiryTime, String preparedTime, String pickupAddress, Double latitude, Double longitude, String storageCondition, String imageUrl) {
            this.foodName = foodName;
            this.quantityKg = quantityKg;
            this.estimatedServings = estimatedServings;
            this.category = category;
            this.expiryTime = expiryTime;
            this.preparedTime = preparedTime;
            this.pickupAddress = pickupAddress;
            this.latitude = latitude;
            this.longitude = longitude;
            this.storageCondition = storageCondition;
            this.imageUrl = imageUrl;
        }

        public String getFoodName() {
            return foodName;
        }

        public void setFoodName(String foodName) {
            this.foodName = foodName;
        }

        public Double getQuantityKg() {
            return quantityKg;
        }

        public void setQuantityKg(Double quantityKg) {
            this.quantityKg = quantityKg;
        }

        public Integer getEstimatedServings() {
            return estimatedServings;
        }

        public void setEstimatedServings(Integer estimatedServings) {
            this.estimatedServings = estimatedServings;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public String getExpiryTime() {
            return expiryTime;
        }

        public void setExpiryTime(String expiryTime) {
            this.expiryTime = expiryTime;
        }

        public String getPreparedTime() {
            return preparedTime;
        }

        public void setPreparedTime(String preparedTime) {
            this.preparedTime = preparedTime;
        }

        public String getPickupAddress() {
            return pickupAddress;
        }

        public void setPickupAddress(String pickupAddress) {
            this.pickupAddress = pickupAddress;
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

        public String getStorageCondition() {
            return storageCondition;
        }

        public void setStorageCondition(String storageCondition) {
            this.storageCondition = storageCondition;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public void setImageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
        }

        public static Builder builder() {
            return new Builder();
        }

        public static class Builder {
            private String foodName;
            private Double quantityKg;
            private Integer estimatedServings;
            private String category;
            private String expiryTime;
            private String preparedTime;
            private String pickupAddress;
            private Double latitude;
            private Double longitude;
            private String storageCondition;
            private String imageUrl;

            public Builder foodName(String foodName) {
                this.foodName = foodName;
                return this;
            }

            public Builder quantityKg(Double quantityKg) {
                this.quantityKg = quantityKg;
                return this;
            }

            public Builder estimatedServings(Integer estimatedServings) {
                this.estimatedServings = estimatedServings;
                return this;
            }

            public Builder category(String category) {
                this.category = category;
                return this;
            }

            public Builder expiryTime(String expiryTime) {
                this.expiryTime = expiryTime;
                return this;
            }

            public Builder preparedTime(String preparedTime) {
                this.preparedTime = preparedTime;
                return this;
            }

            public Builder pickupAddress(String pickupAddress) {
                this.pickupAddress = pickupAddress;
                return this;
            }

            public Builder latitude(Double latitude) {
                this.latitude = latitude;
                return this;
            }

            public Builder longitude(Double longitude) {
                this.longitude = longitude;
                return this;
            }

            public Builder storageCondition(String storageCondition) {
                this.storageCondition = storageCondition;
                return this;
            }

            public Builder imageUrl(String imageUrl) {
                this.imageUrl = imageUrl;
                return this;
            }

            public DonationRequest build() {
                return new DonationRequest(foodName, quantityKg, estimatedServings, category, expiryTime, preparedTime, pickupAddress, latitude, longitude, storageCondition, imageUrl);
            }
        }
    }

    public static class DonationResponse {
        private Long id;
        private Long donorId;
        private String donorName;
        private String foodName;
        private Double quantityKg;
        private Integer estimatedServings;
        private String category;
        private String expiryTime;
        private String preparedTime;
        private String pickupAddress;
        private Double latitude;
        private Double longitude;
        private String status;
        private Integer freshnessScore;
        private String storageCondition;
        private Long claimedByNgoId;
        private String claimedByNgoName;
        private String imageUrl;

        public DonationResponse() {
        }

        public DonationResponse(Long id, Long donorId, String donorName, String foodName, Double quantityKg, Integer estimatedServings, String category, String expiryTime, String preparedTime, String pickupAddress, Double latitude, Double longitude, String status, Integer freshnessScore, String storageCondition, Long claimedByNgoId, String claimedByNgoName, String imageUrl) {
            this.id = id;
            this.donorId = donorId;
            this.donorName = donorName;
            this.foodName = foodName;
            this.quantityKg = quantityKg;
            this.estimatedServings = estimatedServings;
            this.category = category;
            this.expiryTime = expiryTime;
            this.preparedTime = preparedTime;
            this.pickupAddress = pickupAddress;
            this.latitude = latitude;
            this.longitude = longitude;
            this.status = status;
            this.freshnessScore = freshnessScore;
            this.storageCondition = storageCondition;
            this.claimedByNgoId = claimedByNgoId;
            this.claimedByNgoName = claimedByNgoName;
            this.imageUrl = imageUrl;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public Long getDonorId() {
            return donorId;
        }

        public void setDonorId(Long donorId) {
            this.donorId = donorId;
        }

        public String getDonorName() {
            return donorName;
        }

        public void setDonorName(String donorName) {
            this.donorName = donorName;
        }

        public String getFoodName() {
            return foodName;
        }

        public void setFoodName(String foodName) {
            this.foodName = foodName;
        }

        public Double getQuantityKg() {
            return quantityKg;
        }

        public void setQuantityKg(Double quantityKg) {
            this.quantityKg = quantityKg;
        }

        public Integer getEstimatedServings() {
            return estimatedServings;
        }

        public void setEstimatedServings(Integer estimatedServings) {
            this.estimatedServings = estimatedServings;
        }

        public String getCategory() {
            return category;
        }

        public void setCategory(String category) {
            this.category = category;
        }

        public String getExpiryTime() {
            return expiryTime;
        }

        public void setExpiryTime(String expiryTime) {
            this.expiryTime = expiryTime;
        }

        public String getPreparedTime() {
            return preparedTime;
        }

        public void setPreparedTime(String preparedTime) {
            this.preparedTime = preparedTime;
        }

        public String getPickupAddress() {
            return pickupAddress;
        }

        public void setPickupAddress(String pickupAddress) {
            this.pickupAddress = pickupAddress;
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

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public Integer getFreshnessScore() {
            return freshnessScore;
        }

        public void setFreshnessScore(Integer freshnessScore) {
            this.freshnessScore = freshnessScore;
        }

        public String getStorageCondition() {
            return storageCondition;
        }

        public void setStorageCondition(String storageCondition) {
            this.storageCondition = storageCondition;
        }

        public Long getClaimedByNgoId() {
            return claimedByNgoId;
        }

        public void setClaimedByNgoId(Long claimedByNgoId) {
            this.claimedByNgoId = claimedByNgoId;
        }

        public String getClaimedByNgoName() {
            return claimedByNgoName;
        }

        public void setClaimedByNgoName(String claimedByNgoName) {
            this.claimedByNgoName = claimedByNgoName;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public void setImageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
        }

        public static Builder builder() {
            return new Builder();
        }

        public static class Builder {
            private Long id;
            private Long donorId;
            private String donorName;
            private String foodName;
            private Double quantityKg;
            private Integer estimatedServings;
            private String category;
            private String expiryTime;
            private String preparedTime;
            private String pickupAddress;
            private Double latitude;
            private Double longitude;
            private String status;
            private Integer freshnessScore;
            private String storageCondition;
            private Long claimedByNgoId;
            private String claimedByNgoName;
            private String imageUrl;

            public Builder id(Long id) {
                this.id = id;
                return this;
            }

            public Builder donorId(Long donorId) {
                this.donorId = donorId;
                return this;
            }

            public Builder donorName(String donorName) {
                this.donorName = donorName;
                return this;
            }

            public Builder foodName(String foodName) {
                this.foodName = foodName;
                return this;
            }

            public Builder quantityKg(Double quantityKg) {
                this.quantityKg = quantityKg;
                return this;
            }

            public Builder estimatedServings(Integer estimatedServings) {
                this.estimatedServings = estimatedServings;
                return this;
            }

            public Builder category(String category) {
                this.category = category;
                return this;
            }

            public Builder expiryTime(String expiryTime) {
                this.expiryTime = expiryTime;
                return this;
            }

            public Builder preparedTime(String preparedTime) {
                this.preparedTime = preparedTime;
                return this;
            }

            public Builder pickupAddress(String pickupAddress) {
                this.pickupAddress = pickupAddress;
                return this;
            }

            public Builder latitude(Double latitude) {
                this.latitude = latitude;
                return this;
            }

            public Builder longitude(Double longitude) {
                this.longitude = longitude;
                return this;
            }

            public Builder status(String status) {
                this.status = status;
                return this;
            }

            public Builder freshnessScore(Integer freshnessScore) {
                this.freshnessScore = freshnessScore;
                return this;
            }

            public Builder storageCondition(String storageCondition) {
                this.storageCondition = storageCondition;
                return this;
            }

            public Builder claimedByNgoId(Long claimedByNgoId) {
                this.claimedByNgoId = claimedByNgoId;
                return this;
            }

            public Builder claimedByNgoName(String claimedByNgoName) {
                this.claimedByNgoName = claimedByNgoName;
                return this;
            }

            public Builder imageUrl(String imageUrl) {
                this.imageUrl = imageUrl;
                return this;
            }

            public DonationResponse build() {
                return new DonationResponse(id, donorId, donorName, foodName, quantityKg, estimatedServings, category, expiryTime, preparedTime, pickupAddress, latitude, longitude, status, freshnessScore, storageCondition, claimedByNgoId, claimedByNgoName, imageUrl);
            }
        }
    }

    public static class NgoClaimRequest {
        private Long ngoId;

        public NgoClaimRequest() {
        }

        public NgoClaimRequest(Long ngoId) {
            this.ngoId = ngoId;
        }

        public Long getNgoId() {
            return ngoId;
        }

        public void setNgoId(Long ngoId) {
            this.ngoId = ngoId;
        }
    }
}
