package com.foodbridge.ai.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Anonymized completed donation outcome for real-world ML surplus model training.
 * Persists ONLY statistical features required for training.
 * Strictly excludes PII, passwords, JWTs, and exact private coordinates.
 */
@Document(collection = "training_outcomes")
public class TrainingOutcome {

    @Id
    private String id;

    @Indexed(unique = true)
    private String outcomeReference; // Donation ID or unique event reference for idempotency

    private double preparedQuantityKg;
    private int expectedAttendees;
    private Integer actualAttendees;
    private String eventType;
    private String mealType;
    private String foodCategory;
    private String dayOfWeek;
    private double actualLeftoverKg;
    private LocalDateTime completionTimestamp;

    public TrainingOutcome() {}

    public TrainingOutcome(String outcomeReference, double preparedQuantityKg, int expectedAttendees,
                           Integer actualAttendees, String eventType, String mealType,
                           String foodCategory, String dayOfWeek, double actualLeftoverKg,
                           LocalDateTime completionTimestamp) {
        this.outcomeReference = outcomeReference;
        this.preparedQuantityKg = preparedQuantityKg;
        this.expectedAttendees = expectedAttendees;
        this.actualAttendees = actualAttendees;
        this.eventType = eventType;
        this.mealType = mealType;
        this.foodCategory = foodCategory;
        this.dayOfWeek = dayOfWeek;
        this.actualLeftoverKg = actualLeftoverKg;
        this.completionTimestamp = completionTimestamp != null ? completionTimestamp : LocalDateTime.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOutcomeReference() { return outcomeReference; }
    public void setOutcomeReference(String outcomeReference) { this.outcomeReference = outcomeReference; }

    public double getPreparedQuantityKg() { return preparedQuantityKg; }
    public void setPreparedQuantityKg(double preparedQuantityKg) { this.preparedQuantityKg = preparedQuantityKg; }

    public int getExpectedAttendees() { return expectedAttendees; }
    public void setExpectedAttendees(int expectedAttendees) { this.expectedAttendees = expectedAttendees; }

    public Integer getActualAttendees() { return actualAttendees; }
    public void setActualAttendees(Integer actualAttendees) { this.actualAttendees = actualAttendees; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public String getMealType() { return mealType; }
    public void setMealType(String mealType) { this.mealType = mealType; }

    public String getFoodCategory() { return foodCategory; }
    public void setFoodCategory(String foodCategory) { this.foodCategory = foodCategory; }

    public String getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }

    public double getActualLeftoverKg() { return actualLeftoverKg; }
    public void setActualLeftoverKg(double actualLeftoverKg) { this.actualLeftoverKg = actualLeftoverKg; }

    public LocalDateTime getCompletionTimestamp() { return completionTimestamp; }
    public void setCompletionTimestamp(LocalDateTime completionTimestamp) { this.completionTimestamp = completionTimestamp; }
}
