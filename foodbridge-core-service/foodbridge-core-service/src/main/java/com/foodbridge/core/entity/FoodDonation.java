package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "food_donations")
public class FoodDonation {

    @Id
    private Long id;

    private Long donorId;
    private String donorName;
    private String foodName;


    private String category;
    private String foodType;
    private String mealType;
    private String packagingType;
    private String foodCondition;

    private Double quantityKg;
    private Integer numberOfMeals;
    private String unit;

    private String pickupAddress;
    private Double latitude;
    private Double longitude;

    private String preparedTime;
    private Integer expiryHours;
    private String storageCondition;

    private String imageUrl;
    private Double freshnessScore;
    private Double safetyScore;
    private String aiAnalysisResult;

    private String safetyStatus;
    private String assessmentStatus;
    private String assessmentType;
    private Double confidenceScore;
    private Double safeWindowHours;
    private String recommendation;
    private String estimatedSafeUntil;
    private String safetyNotes;
    private Double tempCelsius;
    private Double phLevel;
    private Integer odorGrade;
    private Integer visualAppearanceGrade;
    private java.util.Map<String, Object> aiInputs;

    private String status; // CREATED, NGO_ACCEPTED, ASSIGNED, PICKED_UP, DELIVERED, REJECTED, EXPIRED

    private Long claimedNgoId;
    private String claimedNgoName;
    private LocalDateTime claimedAt;

    private LocalDateTime scheduledPickupTime;
    private LocalDateTime pickupWindowStart;
    private LocalDateTime pickupWindowEnd;
    private String routingNotes;

    private LocalDateTime volunteerAssignedAt;
    private LocalDateTime volunteerAcceptedAt;
    private LocalDateTime enRouteAt;
    private LocalDateTime atDonorAt;
    private LocalDateTime pickedUpAt;
    private LocalDateTime inTransitAt;
    private LocalDateTime atNgoAt;
    private LocalDateTime deliveredAt;
    private LocalDateTime completedAt;

    private Boolean outcomeRecorded = false;
    private Double actualLeftoverKg;
    private Double rating;
    private Double averageRating;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public FoodDonation() {
    }

    public FoodDonation(Long id, Long donorId, String donorName, String foodName, String category, String foodType, String mealType, String packagingType, String foodCondition, Double quantityKg, Integer numberOfMeals, String unit, String pickupAddress, Double latitude, Double longitude, String preparedTime, Integer expiryHours, String storageCondition, String imageUrl, Double freshnessScore, Double safetyScore, String aiAnalysisResult, String status, Long claimedNgoId, String claimedNgoName, LocalDateTime createdAt) {
        this.id = id;
        this.donorId = donorId;
        this.donorName = donorName;
        this.foodName = foodName;
        this.category = category;
        this.foodType = foodType;
        this.mealType = mealType;
        this.packagingType = packagingType;
        this.foodCondition = foodCondition;
        this.quantityKg = quantityKg;
        this.numberOfMeals = numberOfMeals;
        this.unit = unit;
        this.pickupAddress = pickupAddress;
        this.latitude = latitude;
        this.longitude = longitude;
        this.preparedTime = preparedTime;
        this.expiryHours = expiryHours;
        this.storageCondition = storageCondition;
        this.imageUrl = imageUrl;
        this.freshnessScore = freshnessScore;
        this.safetyScore = safetyScore;
        this.aiAnalysisResult = aiAnalysisResult;
        this.status = status;
        this.claimedNgoId = claimedNgoId;
        this.claimedNgoName = claimedNgoName;
        this.createdAt = createdAt;
    }

    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
        if (status == null) {
            status = "CREATED";
        }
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

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getFoodType() {
        return foodType;
    }

    public void setFoodType(String foodType) {
        this.foodType = foodType;
    }

    public String getMealType() {
        return mealType;
    }

    public void setMealType(String mealType) {
        this.mealType = mealType;
    }

    public String getPackagingType() {
        return packagingType;
    }

    public void setPackagingType(String packagingType) {
        this.packagingType = packagingType;
    }

    public String getFoodCondition() {
        return foodCondition;
    }

    public void setFoodCondition(String foodCondition) {
        this.foodCondition = foodCondition;
    }

    public Double getQuantityKg() {
        return quantityKg;
    }

    public void setQuantityKg(Double quantityKg) {
        this.quantityKg = quantityKg;
    }

    public Integer getNumberOfMeals() {
        return numberOfMeals;
    }

    public void setNumberOfMeals(Integer numberOfMeals) {
        this.numberOfMeals = numberOfMeals;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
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

    @com.fasterxml.jackson.annotation.JsonProperty("lat")
    public void setLat(Double lat) {
        if (this.latitude == null) {
            this.latitude = lat;
        }
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("lon")
    public void setLon(Double lon) {
        if (this.longitude == null) {
            this.longitude = lon;
        }
    }

    public String getPreparedTime() {
        return preparedTime;
    }

    public void setPreparedTime(String preparedTime) {
        this.preparedTime = preparedTime;
    }

    public Integer getExpiryHours() {
        return expiryHours;
    }

    public void setExpiryHours(Integer expiryHours) {
        this.expiryHours = expiryHours;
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

    public Double getFreshnessScore() {
        return freshnessScore;
    }

    public void setFreshnessScore(Double freshnessScore) {
        this.freshnessScore = freshnessScore;
    }

    public Double getSafetyScore() {
        return safetyScore;
    }

    public void setSafetyScore(Double safetyScore) {
        this.safetyScore = safetyScore;
    }

    public String getAiAnalysisResult() {
        return aiAnalysisResult;
    }

    public void setAiAnalysisResult(String aiAnalysisResult) {
        this.aiAnalysisResult = aiAnalysisResult;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getClaimedNgoId() {
        return claimedNgoId;
    }

    public void setClaimedNgoId(Long claimedNgoId) {
        this.claimedNgoId = claimedNgoId;
    }

    public String getClaimedNgoName() {
        return claimedNgoName;
    }

    public void setClaimedNgoName(String claimedNgoName) {
        this.claimedNgoName = claimedNgoName;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getClaimedAt() {
        return claimedAt;
    }

    public void setClaimedAt(LocalDateTime claimedAt) {
        this.claimedAt = claimedAt;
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

    public Boolean getOutcomeRecorded() {
        return outcomeRecorded != null ? outcomeRecorded : false;
    }

    public void setOutcomeRecorded(Boolean outcomeRecorded) {
        this.outcomeRecorded = outcomeRecorded;
    }

    public Double getActualLeftoverKg() {
        return actualLeftoverKg;
    }

    public void setActualLeftoverKg(Double actualLeftoverKg) {
        this.actualLeftoverKg = actualLeftoverKg;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(Double averageRating) {
        this.averageRating = averageRating;
    }

    public LocalDateTime getVolunteerAssignedAt() {
        return volunteerAssignedAt;
    }

    public void setVolunteerAssignedAt(LocalDateTime volunteerAssignedAt) {
        this.volunteerAssignedAt = volunteerAssignedAt;
    }

    public LocalDateTime getVolunteerAcceptedAt() {
        return volunteerAcceptedAt;
    }

    public void setVolunteerAcceptedAt(LocalDateTime volunteerAcceptedAt) {
        this.volunteerAcceptedAt = volunteerAcceptedAt;
    }

    public LocalDateTime getEnRouteAt() {
        return enRouteAt;
    }

    public void setEnRouteAt(LocalDateTime enRouteAt) {
        this.enRouteAt = enRouteAt;
    }

    public LocalDateTime getAtDonorAt() {
        return atDonorAt;
    }

    public void setAtDonorAt(LocalDateTime atDonorAt) {
        this.atDonorAt = atDonorAt;
    }

    public LocalDateTime getPickedUpAt() {
        return pickedUpAt;
    }

    public void setPickedUpAt(LocalDateTime pickedUpAt) {
        this.pickedUpAt = pickedUpAt;
    }

    public LocalDateTime getInTransitAt() {
        return inTransitAt;
    }

    public void setInTransitAt(LocalDateTime inTransitAt) {
        this.inTransitAt = inTransitAt;
    }

    public LocalDateTime getAtNgoAt() {
        return atNgoAt;
    }

    public void setAtNgoAt(LocalDateTime atNgoAt) {
        this.atNgoAt = atNgoAt;
    }

    public LocalDateTime getDeliveredAt() {
        return deliveredAt;
    }

    public void setDeliveredAt(LocalDateTime deliveredAt) {
        this.deliveredAt = deliveredAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getSafetyStatus() {
        return safetyStatus;
    }

    public void setSafetyStatus(String safetyStatus) {
        this.safetyStatus = safetyStatus;
    }

    public String getAssessmentStatus() {
        return assessmentStatus;
    }

    public void setAssessmentStatus(String assessmentStatus) {
        this.assessmentStatus = assessmentStatus;
    }

    public String getAssessmentType() {
        return assessmentType;
    }

    public void setAssessmentType(String assessmentType) {
        this.assessmentType = assessmentType;
    }

    public Double getConfidenceScore() {
        return confidenceScore;
    }

    public void setConfidenceScore(Double confidenceScore) {
        this.confidenceScore = confidenceScore;
    }

    public Double getSafeWindowHours() {
        return safeWindowHours;
    }

    public void setSafeWindowHours(Double safeWindowHours) {
        this.safeWindowHours = safeWindowHours;
    }

    public String getRecommendation() {
        return recommendation;
    }

    public void setRecommendation(String recommendation) {
        this.recommendation = recommendation;
    }

    public String getEstimatedSafeUntil() {
        return estimatedSafeUntil;
    }

    public void setEstimatedSafeUntil(String estimatedSafeUntil) {
        this.estimatedSafeUntil = estimatedSafeUntil;
    }

    public String getSafetyNotes() {
        return safetyNotes;
    }

    public void setSafetyNotes(String safetyNotes) {
        this.safetyNotes = safetyNotes;
    }

    public Double getTempCelsius() {
        return tempCelsius;
    }

    public void setTempCelsius(Double tempCelsius) {
        this.tempCelsius = tempCelsius;
    }

    public Double getPhLevel() {
        return phLevel;
    }

    public void setPhLevel(Double phLevel) {
        this.phLevel = phLevel;
    }

    public Integer getOdorGrade() {
        return odorGrade;
    }

    public void setOdorGrade(Integer odorGrade) {
        this.odorGrade = odorGrade;
    }

    public Integer getVisualAppearanceGrade() {
        return visualAppearanceGrade;
    }

    public void setVisualAppearanceGrade(Integer visualAppearanceGrade) {
        this.visualAppearanceGrade = visualAppearanceGrade;
    }

    public java.util.Map<String, Object> getAiInputs() {
        return aiInputs;
    }

    public void setAiInputs(java.util.Map<String, Object> aiInputs) {
        this.aiInputs = aiInputs;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long donorId;
        private String donorName;
        private String foodName;
        private String category;
        private String foodType;
        private String mealType;
        private String packagingType;
        private String foodCondition;
        private Double quantityKg;
        private Integer numberOfMeals;
        private String unit;
        private String pickupAddress;
        private Double latitude;
        private Double longitude;
        private String preparedTime;
        private Integer expiryHours;
        private String storageCondition;
        private String imageUrl;
        private Double freshnessScore;
        private Double safetyScore;
        private String aiAnalysisResult;
        private String status;
        private Long claimedNgoId;
        private String claimedNgoName;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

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

        public Builder category(String category) {
            this.category = category;
            return this;
        }

        public Builder foodType(String foodType) {
            this.foodType = foodType;
            return this;
        }

        public Builder mealType(String mealType) {
            this.mealType = mealType;
            return this;
        }

        public Builder packagingType(String packagingType) {
            this.packagingType = packagingType;
            return this;
        }

        public Builder foodCondition(String foodCondition) {
            this.foodCondition = foodCondition;
            return this;
        }

        public Builder quantityKg(Double quantityKg) {
            this.quantityKg = quantityKg;
            return this;
        }

        public Builder numberOfMeals(Integer numberOfMeals) {
            this.numberOfMeals = numberOfMeals;
            return this;
        }

        public Builder unit(String unit) {
            this.unit = unit;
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

        public Builder preparedTime(String preparedTime) {
            this.preparedTime = preparedTime;
            return this;
        }

        public Builder expiryHours(Integer expiryHours) {
            this.expiryHours = expiryHours;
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

        public Builder freshnessScore(Double freshnessScore) {
            this.freshnessScore = freshnessScore;
            return this;
        }

        public Builder safetyScore(Double safetyScore) {
            this.safetyScore = safetyScore;
            return this;
        }

        public Builder aiAnalysisResult(String aiAnalysisResult) {
            this.aiAnalysisResult = aiAnalysisResult;
            return this;
        }

        public Builder status(String status) {
            this.status = status;
            return this;
        }

        public Builder claimedNgoId(Long claimedNgoId) {
            this.claimedNgoId = claimedNgoId;
            return this;
        }

        public Builder claimedNgoName(String claimedNgoName) {
            this.claimedNgoName = claimedNgoName;
            return this;
        }

        public Builder createdAt(LocalDateTime createdAt) {
            this.createdAt = createdAt;
            return this;
        }

        public Builder updatedAt(LocalDateTime updatedAt) {
            this.updatedAt = updatedAt;
            return this;
        }

        public FoodDonation build() {
            FoodDonation donation = new FoodDonation(id, donorId, donorName, foodName, category, foodType, mealType, packagingType, foodCondition, quantityKg, numberOfMeals, unit, pickupAddress, latitude, longitude, preparedTime, expiryHours, storageCondition, imageUrl, freshnessScore, safetyScore, aiAnalysisResult, status, claimedNgoId, claimedNgoName, createdAt);
            donation.setUpdatedAt(this.updatedAt);
            return donation;
        }
    }
}
