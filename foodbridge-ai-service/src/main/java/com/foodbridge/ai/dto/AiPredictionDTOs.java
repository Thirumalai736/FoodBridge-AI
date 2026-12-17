package com.foodbridge.ai.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class AiPredictionDTOs {

    public static class SurplusPredictionRequest {
        private String eventType;
        private Integer guestCount;
        private Double quantityPreparedKg;
        private String unit;
        private String foodCategory;
        private String mealType;
        private String dayOfWeek;
        private Long donorId;

        public SurplusPredictionRequest() {}

        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }

        public Integer getGuestCount() { return guestCount; }
        public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }

        public Double getQuantityPreparedKg() { return quantityPreparedKg; }
        public void setQuantityPreparedKg(Double quantityPreparedKg) { this.quantityPreparedKg = quantityPreparedKg; }

        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }

        public String getFoodCategory() { return foodCategory; }
        public void setFoodCategory(String foodCategory) { this.foodCategory = foodCategory; }

        public String getMealType() { return mealType; }
        public void setMealType(String mealType) { this.mealType = mealType; }

        public String getDayOfWeek() { return dayOfWeek; }
        public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }

        public Long getDonorId() { return donorId; }
        public void setDonorId(Long donorId) { this.donorId = donorId; }
    }

    public static class SurplusPredictionResponse {
        private Double predictedLeftoverQuantityKg;
        private Double wasteRiskScore;
        private Double confidenceScore;
        private Boolean confidenceAvailable;
        private String recommendation;
        private String modelVersion;
        private String modelStatus; // DEMO_BOOTSTRAP, TRAINED_REAL_DATA, INSUFFICIENT_REAL_DATA, RULE_BASED_FALLBACK
        private String modelSource; // SYNTHETIC_DEMO_DATA, REAL_COMPLETED_OUTCOMES, LOCAL_RULES
        private boolean fallbackUsed;
        private ModelMetricsDTO modelMetrics;
        private LocalDateTime predictedAt;

        public SurplusPredictionResponse() {}

        public Double getPredictedLeftoverQuantityKg() { return predictedLeftoverQuantityKg; }
        public void setPredictedLeftoverQuantityKg(Double predictedLeftoverQuantityKg) { this.predictedLeftoverQuantityKg = predictedLeftoverQuantityKg; }

        public Double getWasteRiskScore() { return wasteRiskScore; }
        public void setWasteRiskScore(Double wasteRiskScore) { this.wasteRiskScore = wasteRiskScore; }

        public Double getConfidenceScore() { return confidenceScore; }
        public void setConfidenceScore(Double confidenceScore) { this.confidenceScore = confidenceScore; }

        public Boolean getConfidenceAvailable() { return confidenceAvailable; }
        public Boolean isConfidenceAvailable() { return Boolean.TRUE.equals(confidenceAvailable); }
        public void setConfidenceAvailable(Boolean confidenceAvailable) { this.confidenceAvailable = confidenceAvailable; }

        public String getRecommendation() { return recommendation; }
        public void setRecommendation(String recommendation) { this.recommendation = recommendation; }

        public String getModelVersion() { return modelVersion; }
        public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

        public String getModelStatus() { return modelStatus; }
        public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

        public String getModelSource() { return modelSource; }
        public void setModelSource(String modelSource) { this.modelSource = modelSource; }

        public boolean isFallbackUsed() { return fallbackUsed; }
        public void setFallbackUsed(boolean fallbackUsed) { this.fallbackUsed = fallbackUsed; }

        public ModelMetricsDTO getModelMetrics() { return modelMetrics; }
        public void setModelMetrics(ModelMetricsDTO modelMetrics) { this.modelMetrics = modelMetrics; }

        public LocalDateTime getPredictedAt() { return predictedAt; }
        public void setPredictedAt(LocalDateTime predictedAt) { this.predictedAt = predictedAt; }
    }

    public static class ModelMetricsDTO {
        private String modelVersion;
        private String modelStatus;
        private String modelSource;
        private String metricsType; // DEMO_METRICS, TEST_SET_EVALUATION
        private String algorithm;
        private Double rSquared;
        private Double maeKg;
        private Double rmseKg;
        private Integer trainingSampleSize;
        private Integer validationSampleSize;
        private Integer testSampleSize;
        private LocalDateTime trainedAt;
        private List<String> featuresUsed;
        private Map<String, Double> featureCoefficients;
        private Double intercept;

        public ModelMetricsDTO() {}

        public String getModelVersion() { return modelVersion; }
        public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

        public String getModelStatus() { return modelStatus; }
        public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

        public String getModelSource() { return modelSource; }
        public void setModelSource(String modelSource) { this.modelSource = modelSource; }

        public String getMetricsType() { return metricsType; }
        public void setMetricsType(String metricsType) { this.metricsType = metricsType; }

        public String getAlgorithm() { return algorithm; }
        public void setAlgorithm(String algorithm) { this.algorithm = algorithm; }

        @com.fasterxml.jackson.annotation.JsonProperty("rSquared")
        public Double getRSquared() { return rSquared; }
        @com.fasterxml.jackson.annotation.JsonProperty("rSquared")
        public void setRSquared(Double rSquared) { this.rSquared = rSquared; }

        public Double getMaeKg() { return maeKg; }
        public void setMaeKg(Double maeKg) { this.maeKg = maeKg; }

        public Double getRmseKg() { return rmseKg; }
        public void setRmseKg(Double rmseKg) { this.rmseKg = rmseKg; }

        public Integer getTrainingSampleSize() { return trainingSampleSize; }
        public void setTrainingSampleSize(Integer trainingSampleSize) { this.trainingSampleSize = trainingSampleSize; }

        public Integer getValidationSampleSize() { return validationSampleSize; }
        public void setValidationSampleSize(Integer validationSampleSize) { this.validationSampleSize = validationSampleSize; }

        public Integer getTestSampleSize() { return testSampleSize; }
        public void setTestSampleSize(Integer testSampleSize) { this.testSampleSize = testSampleSize; }

        public LocalDateTime getTrainedAt() { return trainedAt; }
        public void setTrainedAt(LocalDateTime trainedAt) { this.trainedAt = trainedAt; }

        public List<String> getFeaturesUsed() { return featuresUsed; }
        public void setFeaturesUsed(List<String> featuresUsed) { this.featuresUsed = featuresUsed; }

        public Map<String, Double> getFeatureCoefficients() { return featureCoefficients; }
        public void setFeatureCoefficients(Map<String, Double> featureCoefficients) { this.featureCoefficients = featureCoefficients; }

        public Double getIntercept() { return intercept; }
        public void setIntercept(Double intercept) { this.intercept = intercept; }
    }

    public static class ActualOutcomeRequest {
        private String outcomeReference;
        private Long donationId;
        private String eventType;
        private Integer guestCount;
        private Integer expectedAttendees;
        private Integer actualAttendees;
        private Double quantityPreparedKg;
        private Double preparedQuantityKg;
        private String foodCategory;
        private String mealType;
        private String dayOfWeek;
        private Double actualSurplusKg;
        private Double actualLeftoverQuantity;
        private Double actualLeftoverKg;
        private Long donorId;
        private LocalDateTime completionTimestamp;

        public ActualOutcomeRequest() {}

        public String getOutcomeReference() {
            if (outcomeReference != null && !outcomeReference.isBlank()) return outcomeReference;
            if (donationId != null) return String.valueOf(donationId);
            return null;
        }
        public void setOutcomeReference(String outcomeReference) { this.outcomeReference = outcomeReference; }

        public Long getDonationId() { return donationId; }
        public void setDonationId(Long donationId) { this.donationId = donationId; }

        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }

        public Integer getGuestCount() {
            return guestCount != null ? guestCount : expectedAttendees;
        }
        public void setGuestCount(Integer guestCount) { this.guestCount = guestCount; }

        public Integer getExpectedAttendees() {
            return expectedAttendees != null ? expectedAttendees : guestCount;
        }
        public void setExpectedAttendees(Integer expectedAttendees) { this.expectedAttendees = expectedAttendees; }

        public Integer getActualAttendees() { return actualAttendees; }
        public void setActualAttendees(Integer actualAttendees) { this.actualAttendees = actualAttendees; }

        public Double getQuantityPreparedKg() {
            return quantityPreparedKg != null ? quantityPreparedKg : preparedQuantityKg;
        }
        public void setQuantityPreparedKg(Double quantityPreparedKg) { this.quantityPreparedKg = quantityPreparedKg; }

        public Double getPreparedQuantityKg() {
            return preparedQuantityKg != null ? preparedQuantityKg : quantityPreparedKg;
        }
        public void setPreparedQuantityKg(Double preparedQuantityKg) { this.preparedQuantityKg = preparedQuantityKg; }

        public String getFoodCategory() { return foodCategory; }
        public void setFoodCategory(String foodCategory) { this.foodCategory = foodCategory; }

        public String getMealType() { return mealType; }
        public void setMealType(String mealType) { this.mealType = mealType; }

        public String getDayOfWeek() { return dayOfWeek; }
        public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }

        public Double getActualSurplusKg() {
            if (actualSurplusKg != null) return actualSurplusKg;
            if (actualLeftoverKg != null) return actualLeftoverKg;
            return actualLeftoverQuantity;
        }
        public void setActualSurplusKg(Double actualSurplusKg) { this.actualSurplusKg = actualSurplusKg; }

        public Double getActualLeftoverQuantity() { return getActualSurplusKg(); }
        public void setActualLeftoverQuantity(Double actualLeftoverQuantity) { this.actualLeftoverQuantity = actualLeftoverQuantity; }

        public Double getActualLeftoverKg() { return getActualSurplusKg(); }
        public void setActualLeftoverKg(Double actualLeftoverKg) { this.actualLeftoverKg = actualLeftoverKg; }

        public Long getDonorId() { return donorId; }
        public void setDonorId(Long donorId) { this.donorId = donorId; }

        public LocalDateTime getCompletionTimestamp() { return completionTimestamp; }
        public void setCompletionTimestamp(LocalDateTime completionTimestamp) { this.completionTimestamp = completionTimestamp; }
    }

    public static class ActualOutcomeResponse {
        private boolean recorded;
        private int totalOutcomesCount;
        private String modelStatus;
        private String message;

        public ActualOutcomeResponse() {}

        public ActualOutcomeResponse(boolean recorded, int totalOutcomesCount, String modelStatus, String message) {
            this.recorded = recorded;
            this.totalOutcomesCount = totalOutcomesCount;
            this.modelStatus = modelStatus;
            this.message = message;
        }

        public boolean isRecorded() { return recorded; }
        public void setRecorded(boolean recorded) { this.recorded = recorded; }

        public int getTotalOutcomesCount() { return totalOutcomesCount; }
        public void setTotalOutcomesCount(int totalOutcomesCount) { this.totalOutcomesCount = totalOutcomesCount; }

        public String getModelStatus() { return modelStatus; }
        public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
