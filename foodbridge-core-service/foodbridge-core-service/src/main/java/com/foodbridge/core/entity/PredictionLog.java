package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "prediction_logs")
public class PredictionLog {

    @Id
    private Long id;

    private Long donorId;
    private String eventType;
    private Integer guestCount;
    private Double quantityPreparedKg;
    private String foodCategory;
    private String mealType;
    private String dayOfWeek;

    private Double predictedLeftoverQuantityKg;
    private Double wasteRiskScore;
    private Double confidenceScore;
    private String recommendation;
    private String modelVersion;

    private LocalDateTime createdAt;

    public PredictionLog() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getDonorId() { return donorId; }
    public void setDonorId(Long donorId) { this.donorId = donorId; }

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

    public Double getPredictedLeftoverQuantityKg() { return predictedLeftoverQuantityKg; }
    public void setPredictedLeftoverQuantityKg(Double predictedLeftoverQuantityKg) { this.predictedLeftoverQuantityKg = predictedLeftoverQuantityKg; }

    public Double getWasteRiskScore() { return wasteRiskScore; }
    public void setWasteRiskScore(Double wasteRiskScore) { this.wasteRiskScore = wasteRiskScore; }

    public Double getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(Double confidenceScore) { this.confidenceScore = confidenceScore; }

    public String getRecommendation() { return recommendation; }
    public void setRecommendation(String recommendation) { this.recommendation = recommendation; }

    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
