package com.foodbridge.ai.dto;

import java.util.List;

public class AiFoodSafetyDTOs {

    public static class ImageAnalysisRequest {
        private String foodName;
        private String category;
        private String imageUrl;
        private String storageCondition;
        private String preparedTime;

        public ImageAnalysisRequest() {}

        public String getFoodName() { return foodName; }
        public void setFoodName(String foodName) { this.foodName = foodName; }

        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }

        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

        public String getStorageCondition() { return storageCondition; }
        public void setStorageCondition(String storageCondition) { this.storageCondition = storageCondition; }

        public String getPreparedTime() { return preparedTime; }
        public void setPreparedTime(String preparedTime) { this.preparedTime = preparedTime; }
    }

    public static class ImageAnalysisResponse {
        private boolean modelAvailable;
        private String assessmentStatus; // NOT_ANALYZED, ANALYZED, MODEL_UNAVAILABLE
        private String reason;
        private Double confidenceScore; // null when model not available
        private String recommendedAction; // USE_DETERMINISTIC_RULES, REVIEW_REQUIRED, SAFE
        private List<String> detectedFeatures;

        public ImageAnalysisResponse() {}

        public ImageAnalysisResponse(boolean modelAvailable, String assessmentStatus, String reason,
                                     Double confidenceScore, String recommendedAction, List<String> detectedFeatures) {
            this.modelAvailable = modelAvailable;
            this.assessmentStatus = assessmentStatus;
            this.reason = reason;
            this.confidenceScore = confidenceScore;
            this.recommendedAction = recommendedAction;
            this.detectedFeatures = detectedFeatures;
        }

        public boolean isModelAvailable() { return modelAvailable; }
        public void setModelAvailable(boolean modelAvailable) { this.modelAvailable = modelAvailable; }

        public String getAssessmentStatus() { return assessmentStatus; }
        public void setAssessmentStatus(String assessmentStatus) { this.assessmentStatus = assessmentStatus; }

        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }

        public Double getConfidenceScore() { return confidenceScore; }
        public void setConfidenceScore(Double confidenceScore) { this.confidenceScore = confidenceScore; }

        public String getRecommendedAction() { return recommendedAction; }
        public void setRecommendedAction(String recommendedAction) { this.recommendedAction = recommendedAction; }

        public List<String> getDetectedFeatures() { return detectedFeatures; }
        public void setDetectedFeatures(List<String> detectedFeatures) { this.detectedFeatures = detectedFeatures; }
    }
}
