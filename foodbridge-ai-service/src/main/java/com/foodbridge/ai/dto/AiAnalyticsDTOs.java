package com.foodbridge.ai.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class AiAnalyticsDTOs {

    public static class ModelTransparencyDTO {
        private String modelVersion;
        private String modelStatus; // DEMO_BOOTSTRAP, TRAINED, INSUFFICIENT_DATA
        private String algorithm;
        @com.fasterxml.jackson.annotation.JsonProperty("rSquared")
        private Double rSquared;
        private Double maeKg;
        private Double rmseKg;
        private Integer trainingSampleSize;
        private Integer realOutcomesCount;
        private List<String> featuresUsed;
        private Map<String, Double> featureCoefficients;
        private Double intercept;
        private LocalDateTime trainedAt;
        private long totalPredictionsServed;
        private boolean isDemoBootstrap;

        public ModelTransparencyDTO() {}

        public String getModelVersion() { return modelVersion; }
        public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

        public String getModelStatus() { return modelStatus; }
        public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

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

        public Integer getRealOutcomesCount() { return realOutcomesCount; }
        public void setRealOutcomesCount(Integer realOutcomesCount) { this.realOutcomesCount = realOutcomesCount; }

        public List<String> getFeaturesUsed() { return featuresUsed; }
        public void setFeaturesUsed(List<String> featuresUsed) { this.featuresUsed = featuresUsed; }

        public Map<String, Double> getFeatureCoefficients() { return featureCoefficients; }
        public void setFeatureCoefficients(Map<String, Double> featureCoefficients) { this.featureCoefficients = featureCoefficients; }

        public Double getIntercept() { return intercept; }
        public void setIntercept(Double intercept) { this.intercept = intercept; }

        public LocalDateTime getTrainedAt() { return trainedAt; }
        public void setTrainedAt(LocalDateTime trainedAt) { this.trainedAt = trainedAt; }

        public long getTotalPredictionsServed() { return totalPredictionsServed; }
        public void setTotalPredictionsServed(long totalPredictionsServed) { this.totalPredictionsServed = totalPredictionsServed; }

        public boolean isDemoBootstrap() { return isDemoBootstrap; }
        public void setDemoBootstrap(boolean demoBootstrap) { isDemoBootstrap = demoBootstrap; }
    }
}
