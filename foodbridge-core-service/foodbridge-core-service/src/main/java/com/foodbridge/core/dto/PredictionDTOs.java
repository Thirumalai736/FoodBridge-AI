package com.foodbridge.core.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class PredictionDTOs {

    public static class PredictionRequestDTO {
        private String eventType; // WEDDING, CORPORATE, BANQUET, COLLEGE_FEST, BIRTHDAY, RELIGIOUS, OTHER
        private Integer guestCount;
        private Double quantityPreparedKg;
        private String foodCategory; // COOKED_FOOD, VEG_MEALS, NON_VEG_MEALS, BAKERY, GROCERIES
        private String mealType; // LUNCH, DINNER, BREAKFAST
        private String dayOfWeek; // MONDAY..SUNDAY
        private Long donorId;

        public PredictionRequestDTO() {}

        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }

        public Integer getGuestCount() { return guestCount; }
        public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }

        public Double getQuantityPreparedKg() { return quantityPreparedKg; }
        public void setQuantityPreparedKg(Double quantityPreparedKg) { this.quantityPreparedKg = quantityPreparedKg; }

        public String getFoodCategory() { return foodCategory; }
        public void setFoodCategory(String foodCategory) { this.foodCategory = foodCategory; }

        public String getMealType() { return mealType; }
        public void setMealType(String mealType) { this.mealType = mealType; }

        public String getDayOfWeek() { return dayOfWeek; }
        public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }

        public Long getDonorId() { return donorId; }
        public void setDonorId(Long donorId) { this.donorId = donorId; }
    }

    public static class PredictionResponseDTO {
        private Double predictedLeftoverQuantityKg;
        private Double wasteRiskScore; // 0 - 100
        private Double confidenceScore; // 0 - 100
        private String recommendation;
        private String modelVersion;
        private String modelStatus;
        private String modelSource;
        private Boolean fallbackUsed;
        private Boolean confidenceAvailable;
        private ModelMetricsDTO modelMetrics;
        private LocalDateTime predictedAt;

        public PredictionResponseDTO() {}

        public Double getPredictedLeftoverQuantityKg() { return predictedLeftoverQuantityKg; }
        public void setPredictedLeftoverQuantityKg(Double predictedLeftoverQuantityKg) { this.predictedLeftoverQuantityKg = predictedLeftoverQuantityKg; }

        public Double getWasteRiskScore() { return wasteRiskScore; }
        public void setWasteRiskScore(Double wasteRiskScore) { this.wasteRiskScore = wasteRiskScore; }

        public Double getConfidenceScore() { return confidenceScore; }
        public void setConfidenceScore(Double confidenceScore) { this.confidenceScore = confidenceScore; }

        public Boolean getConfidenceAvailable() { return confidenceAvailable; }
        public void setConfidenceAvailable(Boolean confidenceAvailable) { this.confidenceAvailable = confidenceAvailable; }

        public String getModelStatus() { return modelStatus; }
        public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

        public String getModelSource() { return modelSource; }
        public void setModelSource(String modelSource) { this.modelSource = modelSource; }

        public Boolean getFallbackUsed() { return fallbackUsed; }
        public void setFallbackUsed(Boolean fallbackUsed) { this.fallbackUsed = fallbackUsed; }

        public String getRecommendation() { return recommendation; }
        public void setRecommendation(String recommendation) { this.recommendation = recommendation; }

        public String getModelVersion() { return modelVersion; }
        public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

        public ModelMetricsDTO getModelMetrics() { return modelMetrics; }
        public void setModelMetrics(ModelMetricsDTO modelMetrics) { this.modelMetrics = modelMetrics; }

        public LocalDateTime getPredictedAt() { return predictedAt; }
        public void setPredictedAt(LocalDateTime predictedAt) { this.predictedAt = predictedAt; }
    }

    public static class ModelMetricsDTO {
        private String modelVersion;
        private Double rSquared;
        private Double maeKg;
        private Double rmseKg;
        private Integer trainingSampleSize;
        private LocalDateTime trainedAt;
        private List<String> featuresUsed;
        private Map<String, Double> featureCoefficients;

        public ModelMetricsDTO() {}

        public String getModelVersion() { return modelVersion; }
        public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

        public Double getRSquared() { return rSquared; }
        public void setRSquared(Double rSquared) { this.rSquared = rSquared; }

        public Double getMaeKg() { return maeKg; }
        public void setMaeKg(Double maeKg) { this.maeKg = maeKg; }

        public Double getRmseKg() { return rmseKg; }
        public void setRmseKg(Double rmseKg) { this.rmseKg = rmseKg; }

        public Integer getTrainingSampleSize() { return trainingSampleSize; }
        public void setTrainingSampleSize(Integer trainingSampleSize) { this.trainingSampleSize = trainingSampleSize; }

        public LocalDateTime getTrainedAt() { return trainedAt; }
        public void setTrainedAt(LocalDateTime trainedAt) { this.trainedAt = trainedAt; }

        public List<String> getFeaturesUsed() { return featuresUsed; }
        public void setFeaturesUsed(List<String> featuresUsed) { this.featuresUsed = featuresUsed; }

        public Map<String, Double> getFeatureCoefficients() { return featureCoefficients; }
        public void setFeatureCoefficients(Map<String, Double> featureCoefficients) { this.featureCoefficients = featureCoefficients; }
    }

    public static class DonorPatternAnalysisDTO {
        private Long donorId;
        private Integer totalDonations;
        private Double totalFoodSavedKg;
        private Double averageDonationKg;
        private Double estimatedSurplusNextWeekKg;
        private Double confidenceScore;
        private String optimalPickupWindow;
        private String topCategory;
        private List<DayTrendDTO> predictedTrends;
        private List<String> actionableInsights;

        public DonorPatternAnalysisDTO() {}

        public Long getDonorId() { return donorId; }
        public void setDonorId(Long donorId) { this.donorId = donorId; }

        public Integer getTotalDonations() { return totalDonations; }
        public void setTotalDonations(Integer totalDonations) { this.totalDonations = totalDonations; }

        public Double getTotalFoodSavedKg() { return totalFoodSavedKg; }
        public void setTotalFoodSavedKg(Double totalFoodSavedKg) { this.totalFoodSavedKg = totalFoodSavedKg; }

        public Double getAverageDonationKg() { return averageDonationKg; }
        public void setAverageDonationKg(Double averageDonationKg) { this.averageDonationKg = averageDonationKg; }

        public Double getEstimatedSurplusNextWeekKg() { return estimatedSurplusNextWeekKg; }
        public void setEstimatedSurplusNextWeekKg(Double estimatedSurplusNextWeekKg) { this.estimatedSurplusNextWeekKg = estimatedSurplusNextWeekKg; }

        public Double getConfidenceScore() { return confidenceScore; }
        public void setConfidenceScore(Double confidenceScore) { this.confidenceScore = confidenceScore; }

        public String getOptimalPickupWindow() { return optimalPickupWindow; }
        public void setOptimalPickupWindow(String optimalPickupWindow) { this.optimalPickupWindow = optimalPickupWindow; }

        public String getTopCategory() { return topCategory; }
        public void setTopCategory(String topCategory) { this.topCategory = topCategory; }

        public List<DayTrendDTO> getPredictedTrends() { return predictedTrends; }
        public void setPredictedTrends(List<DayTrendDTO> predictedTrends) { this.predictedTrends = predictedTrends; }

        public List<String> getActionableInsights() { return actionableInsights; }
        public void setActionableInsights(List<String> actionableInsights) { this.actionableInsights = actionableInsights; }
    }

    public static class DayTrendDTO {
        private String day;
        private Double expectedLeftoverKg;
        private Double divertedSurplusKg;

        public DayTrendDTO() {}

        public DayTrendDTO(String day, Double expectedLeftoverKg, Double divertedSurplusKg) {
            this.day = day;
            this.expectedLeftoverKg = expectedLeftoverKg;
            this.divertedSurplusKg = divertedSurplusKg;
        }

        public String getDay() { return day; }
        public void setDay(String day) { this.day = day; }

        public Double getExpectedLeftoverKg() { return expectedLeftoverKg; }
        public void setExpectedLeftoverKg(Double expectedLeftoverKg) { this.expectedLeftoverKg = expectedLeftoverKg; }

        public Double getDivertedSurplusKg() { return divertedSurplusKg; }
        public void setDivertedSurplusKg(Double divertedSurplusKg) { this.divertedSurplusKg = divertedSurplusKg; }
    }
}
