package com.foodbridge.core.dto;

import java.util.Collections;
import java.util.List;

public class FoodSafetyDTOs {

    public static class FoodSafetyAssessmentRequest {
        private String foodName;
        private String category;
        private String preparationDate;
        private String preparationTime;
        private String preparedTime;
        private String storageCondition;
        private String imageUrl;

        public FoodSafetyAssessmentRequest() {}

        public FoodSafetyAssessmentRequest(String foodName, String category, String preparationDate,
                                           String preparationTime, String preparedTime,
                                           String storageCondition, String imageUrl) {
            this.foodName = foodName;
            this.category = category;
            this.preparationDate = preparationDate;
            this.preparationTime = preparationTime;
            this.preparedTime = preparedTime;
            this.storageCondition = storageCondition;
            this.imageUrl = imageUrl;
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

        public String getPreparationDate() {
            return preparationDate;
        }

        public void setPreparationDate(String preparationDate) {
            this.preparationDate = preparationDate;
        }

        public String getPreparationTime() {
            return preparationTime;
        }

        public void setPreparationTime(String preparationTime) {
            this.preparationTime = preparationTime;
        }

        public String getPreparedTime() {
            return preparedTime;
        }

        public void setPreparedTime(String preparedTime) {
            this.preparedTime = preparedTime;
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
    }

    public static class FoodSafetyAssessmentResponse {
        private String safetyStatus;
        private Double freshnessScore;
        private Double confidenceScore;
        private Double safeWindowHours;
        private String estimatedSafeUntil;
        private String recommendation;
        private String assessmentType;
        private String modelVersion;
        private List<String> reasons;

        public FoodSafetyAssessmentResponse() {
            this.reasons = Collections.emptyList();
        }

        public FoodSafetyAssessmentResponse(String safetyStatus, Double freshnessScore, Double confidenceScore,
                                            Double safeWindowHours, String estimatedSafeUntil, String recommendation,
                                            String assessmentType, String modelVersion, List<String> reasons) {
            this.safetyStatus = safetyStatus;
            this.freshnessScore = freshnessScore;
            this.confidenceScore = confidenceScore;
            this.safeWindowHours = safeWindowHours;
            this.estimatedSafeUntil = estimatedSafeUntil;
            this.recommendation = recommendation;
            this.assessmentType = assessmentType;
            this.modelVersion = modelVersion;
            this.reasons = reasons != null ? reasons : Collections.emptyList();
        }

        public String getSafetyStatus() {
            return safetyStatus;
        }

        public void setSafetyStatus(String safetyStatus) {
            this.safetyStatus = safetyStatus;
        }

        public Double getFreshnessScore() {
            return freshnessScore;
        }

        public void setFreshnessScore(Double freshnessScore) {
            this.freshnessScore = freshnessScore;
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

        public String getEstimatedSafeUntil() {
            return estimatedSafeUntil;
        }

        public void setEstimatedSafeUntil(String estimatedSafeUntil) {
            this.estimatedSafeUntil = estimatedSafeUntil;
        }

        public String getRecommendation() {
            return recommendation;
        }

        public void setRecommendation(String recommendation) {
            this.recommendation = recommendation;
        }

        public String getAssessmentType() {
            return assessmentType;
        }

        public void setAssessmentType(String assessmentType) {
            this.assessmentType = assessmentType;
        }

        public String getModelVersion() {
            return modelVersion;
        }

        public void setModelVersion(String modelVersion) {
            this.modelVersion = modelVersion;
        }

        public List<String> getReasons() {
            return reasons;
        }

        public void setReasons(List<String> reasons) {
            this.reasons = reasons;
        }
    }
}
