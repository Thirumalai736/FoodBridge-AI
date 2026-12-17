package com.foodbridge.core.dto;

import java.util.List;

public class RecommendationDTOs {

    public static class RecommendationRequestDTO {
        private String category; // COOKED_FOOD, VEG_MEALS, NON_VEG_MEALS, etc.
        private Double quantityKg;
        private Double latitude;
        private Double longitude;
        private String pickupAddress;

        public RecommendationRequestDTO() {}

        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }

        public Double getQuantityKg() { return quantityKg; }
        public void setQuantityKg(Double quantityKg) { this.quantityKg = quantityKg; }

        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }

        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }

        public Double getDonorLatitude() { return latitude; }
        public void setDonorLatitude(Double donorLatitude) { this.latitude = donorLatitude; }

        public Double getDonorLongitude() { return longitude; }
        public void setDonorLongitude(Double donorLongitude) { this.longitude = donorLongitude; }

        public String getPickupAddress() { return pickupAddress; }
        public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
    }

    public static class NgoRecommendationDTO {
        private Long ngoId;
        private String ngoName;
        private String address;
        private String phone;
        private Integer capacityKg;
        private Double distanceKm;
        private Double matchScore; // 0 - 100
        private List<String> preferredCategories;
        private String matchReason;

        public NgoRecommendationDTO() {}

        public Long getNgoId() { return ngoId; }
        public void setNgoId(Long ngoId) { this.ngoId = ngoId; }

        public String getNgoName() { return ngoName; }
        public void setNgoName(String ngoName) { this.ngoName = ngoName; }

        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }

        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }

        public Integer getCapacityKg() { return capacityKg; }
        public void setCapacityKg(Integer capacityKg) { this.capacityKg = capacityKg; }

        public Double getDistanceKm() { return distanceKm; }
        public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }

        public Double getMatchScore() { return matchScore; }
        public void setMatchScore(Double matchScore) { this.matchScore = matchScore; }

        public List<String> getPreferredCategories() { return preferredCategories; }
        public void setPreferredCategories(List<String> preferredCategories) { this.preferredCategories = preferredCategories; }

        public String getMatchReason() { return matchReason; }
        public void setMatchReason(String matchReason) { this.matchReason = matchReason; }

        private String algorithm;
        private boolean isMachineLearning;

        public String getAlgorithm() { return algorithm; }
        public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

        public boolean isMachineLearning() { return isMachineLearning; }
        public void setMachineLearning(boolean machineLearning) { isMachineLearning = machineLearning; }
    }
}
