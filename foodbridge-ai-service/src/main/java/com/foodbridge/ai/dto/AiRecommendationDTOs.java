package com.foodbridge.ai.dto;

import java.util.List;

public class AiRecommendationDTOs {

    public static class NgoRecommendationRequest {
        private Double donorLatitude;
        private Double donorLongitude;
        private Double quantityKg;
        private String foodCategory;
        private List<CandidateNgoDTO> candidateNgos;

        public NgoRecommendationRequest() {}

        public Double getDonorLatitude() { return donorLatitude; }
        public void setDonorLatitude(Double donorLatitude) { this.donorLatitude = donorLatitude; }

        public Double getDonorLongitude() { return donorLongitude; }
        public void setDonorLongitude(Double donorLongitude) { this.donorLongitude = donorLongitude; }

        public Double getQuantityKg() { return quantityKg; }
        public void setQuantityKg(Double quantityKg) { this.quantityKg = quantityKg; }

        public String getFoodCategory() { return foodCategory; }
        public void setFoodCategory(String foodCategory) { this.foodCategory = foodCategory; }

        public List<CandidateNgoDTO> getCandidateNgos() { return candidateNgos; }
        public void setCandidateNgos(List<CandidateNgoDTO> candidateNgos) { this.candidateNgos = candidateNgos; }
    }

    public static class CandidateNgoDTO {
        private Long ngoId;
        private String ngoName;
        private String address;
        private String phone;
        private Double latitude;
        private Double longitude;
        private Double capacityKg;
        private List<String> acceptedFoodTypes;
        private String verificationStatus; // VERIFIED, PENDING, REJECTED
        private String accountStatus; // ACTIVE, INACTIVE, SUSPENDED
        private Boolean active;
        private Integer completedPickups;

        public CandidateNgoDTO() {}

        public Long getNgoId() { return ngoId; }
        public void setNgoId(Long ngoId) { this.ngoId = ngoId; }

        public String getNgoName() { return ngoName; }
        public void setNgoName(String ngoName) { this.ngoName = ngoName; }

        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }

        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }

        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }

        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }

        public Double getCapacityKg() { return capacityKg; }
        public void setCapacityKg(Double capacityKg) { this.capacityKg = capacityKg; }

        public List<String> getAcceptedFoodTypes() { return acceptedFoodTypes; }
        public void setAcceptedFoodTypes(List<String> acceptedFoodTypes) { this.acceptedFoodTypes = acceptedFoodTypes; }

        public String getVerificationStatus() { return verificationStatus; }
        public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }

        public String getAccountStatus() { return accountStatus; }
        public void setAccountStatus(String accountStatus) { this.accountStatus = accountStatus; }

        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }

        public Integer getCompletedPickups() { return completedPickups; }
        public void setCompletedPickups(Integer completedPickups) { this.completedPickups = completedPickups; }
    }

    public static class ScoredNgoRecommendationDTO {
        private Long ngoId;
        private String ngoName;
        private String address;
        private String phone;
        private Integer capacityKg;
        private Double distanceKm;
        private Double matchScore; // 0 - 100
        private String matchReason;
        private List<String> preferredCategories;
        private String algorithm;
        private boolean isMachineLearning;

        public ScoredNgoRecommendationDTO() {}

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

        public String getMatchReason() { return matchReason; }
        public void setMatchReason(String matchReason) { this.matchReason = matchReason; }

        public List<String> getPreferredCategories() { return preferredCategories; }
        public void setPreferredCategories(List<String> preferredCategories) { this.preferredCategories = preferredCategories; }

        public String getAlgorithm() { return algorithm; }
        public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

        public boolean isMachineLearning() { return isMachineLearning; }
        public void setMachineLearning(boolean machineLearning) { isMachineLearning = machineLearning; }
    }
}
