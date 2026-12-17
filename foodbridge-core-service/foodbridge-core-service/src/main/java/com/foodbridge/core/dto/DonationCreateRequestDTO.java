package com.foodbridge.core.dto;

import java.util.Map;

public class DonationCreateRequestDTO {

    private String foodName;
    private String category;
    private String foodType;
    private String mealType;
    private String packagingType;
    private String foodCondition;
    private Double quantityKg;
    private Integer numberOfMeals;
    private String unit;
    private String preparedTime;
    private String expiryTime;
    private String storageCondition;
    private String pickupAddress;
    private Double latitude;
    private Double longitude;
    private Double lat;
    private Double lon;
    private String imageUrl;
    private Double tempCelsius;
    private Double phLevel;
    private Integer odorGrade;
    private Integer visualAppearanceGrade;
    private String safetyNotes;
    private Double freshnessScore;
    private Double safetyScore;
    private Double confidenceScore;
    private Double safeWindowHours;
    private String recommendation;
    private String safetyStatus;
    private String assessmentType;
    private String estimatedSafeUntil;
    private Map<String, Object> aiInputs;
    private Long donorId;
    private String donorName;

    public DonationCreateRequestDTO() {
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

    public String getPreparedTime() {
        return preparedTime;
    }

    public void setPreparedTime(String preparedTime) {
        this.preparedTime = preparedTime;
    }

    public String getExpiryTime() {
        return expiryTime;
    }

    public void setExpiryTime(String expiryTime) {
        this.expiryTime = expiryTime;
    }

    public String getStorageCondition() {
        return storageCondition;
    }

    public void setStorageCondition(String storageCondition) {
        this.storageCondition = storageCondition;
    }

    public String getPickupAddress() {
        return pickupAddress;
    }

    public void setPickupAddress(String pickupAddress) {
        this.pickupAddress = pickupAddress;
    }

    public Double getLatitude() {
        return latitude != null ? latitude : lat;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude != null ? longitude : lon;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getLat() {
        return lat;
    }

    public void setLat(Double lat) {
        this.lat = lat;
    }

    public Double getLon() {
        return lon;
    }

    public void setLon(Double lon) {
        this.lon = lon;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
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

    public String getSafetyNotes() {
        return safetyNotes;
    }

    public void setSafetyNotes(String safetyNotes) {
        this.safetyNotes = safetyNotes;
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

    public String getSafetyStatus() {
        return safetyStatus;
    }

    public void setSafetyStatus(String safetyStatus) {
        this.safetyStatus = safetyStatus;
    }

    public String getAssessmentType() {
        return assessmentType;
    }

    public void setAssessmentType(String assessmentType) {
        this.assessmentType = assessmentType;
    }

    public String getEstimatedSafeUntil() {
        return estimatedSafeUntil;
    }

    public void setEstimatedSafeUntil(String estimatedSafeUntil) {
        this.estimatedSafeUntil = estimatedSafeUntil;
    }

    public Map<String, Object> getAiInputs() {
        return aiInputs;
    }

    public void setAiInputs(Map<String, Object> aiInputs) {
        this.aiInputs = aiInputs;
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
}
