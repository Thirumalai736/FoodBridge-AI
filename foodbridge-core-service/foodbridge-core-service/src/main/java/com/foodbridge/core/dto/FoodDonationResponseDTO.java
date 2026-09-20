package com.foodbridge.core.dto;

import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.service.DonationService;

import java.time.LocalDateTime;

public class FoodDonationResponseDTO {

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
    private boolean locationSanitized;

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
    private LocalDateTime claimedAt;

    private LocalDateTime scheduledPickupTime;
    private LocalDateTime pickupWindowStart;
    private LocalDateTime pickupWindowEnd;
    private String routingNotes;

    private LocalDateTime createdAt;

    public FoodDonationResponseDTO() {
    }

    public static FoodDonationResponseDTO fromEntity(FoodDonation donation, boolean authorizedForLocation) {
        if (donation == null) return null;
        FoodDonationResponseDTO dto = new FoodDonationResponseDTO();
        dto.setId(donation.getId());
        dto.setDonorId(donation.getDonorId());
        dto.setDonorName(donation.getDonorName());
        dto.setFoodName(donation.getFoodName());
        dto.setCategory(donation.getCategory());
        dto.setFoodType(donation.getFoodType());
        dto.setMealType(donation.getMealType());
        dto.setPackagingType(donation.getPackagingType());
        dto.setFoodCondition(donation.getFoodCondition());
        dto.setQuantityKg(donation.getQuantityKg());
        dto.setNumberOfMeals(donation.getNumberOfMeals());
        dto.setUnit(donation.getUnit());

        if (authorizedForLocation) {
            dto.setPickupAddress(donation.getPickupAddress());
            dto.setLatitude(donation.getLatitude());
            dto.setLongitude(donation.getLongitude());
            dto.setLocationSanitized(false);
        } else {
            dto.setPickupAddress(DonationService.sanitizeAddress(donation.getPickupAddress()));
            dto.setLatitude(null);
            dto.setLongitude(null);
            dto.setLocationSanitized(true);
        }

        dto.setPreparedTime(donation.getPreparedTime());
        dto.setExpiryHours(donation.getExpiryHours());
        dto.setStorageCondition(donation.getStorageCondition());
        dto.setImageUrl(donation.getImageUrl());
        dto.setFreshnessScore(donation.getFreshnessScore());
        dto.setSafetyScore(donation.getSafetyScore());
        dto.setAiAnalysisResult(donation.getAiAnalysisResult());
        dto.setStatus(donation.getStatus());

        dto.setClaimedNgoId(donation.getClaimedNgoId());
        dto.setClaimedNgoName(donation.getClaimedNgoName());
        dto.setClaimedAt(donation.getClaimedAt());

        dto.setScheduledPickupTime(donation.getScheduledPickupTime());
        dto.setPickupWindowStart(donation.getPickupWindowStart());
        dto.setPickupWindowEnd(donation.getPickupWindowEnd());
        dto.setRoutingNotes(donation.getRoutingNotes());

        dto.setCreatedAt(donation.getCreatedAt());
        return dto;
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

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public boolean isLocationSanitized() {
        return locationSanitized;
    }

    public void setLocationSanitized(boolean locationSanitized) {
        this.locationSanitized = locationSanitized;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
