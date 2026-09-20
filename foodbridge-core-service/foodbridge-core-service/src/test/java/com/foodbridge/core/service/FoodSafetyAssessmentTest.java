package com.foodbridge.core.service;

import com.foodbridge.core.dto.FoodSafetyDTOs.FoodSafetyAssessmentRequest;
import com.foodbridge.core.dto.FoodSafetyDTOs.FoodSafetyAssessmentResponse;
import com.foodbridge.core.exception.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class FoodSafetyAssessmentTest {

    private FoodSafetyAssessmentService safetyService;

    @BeforeEach
    void setUp() {
        safetyService = new FoodSafetyAssessmentService();
    }

    @Test
    @DisplayName("Fresh cooked meal prepared 1 hour ago under refrigeration returns SAFE with rule-based contract")
    void testFreshMealRefrigerated() {
        LocalDateTime oneHourAgo = LocalDateTime.now().minusHours(1);
        FoodSafetyAssessmentRequest req = new FoodSafetyAssessmentRequest(
                "Vegetable Biryani",
                "COOKED_MEALS",
                null,
                null,
                oneHourAgo.toString(),
                "REFRIGERATED",
                "http://example.com/biryani.jpg"
        );

        FoodSafetyAssessmentResponse resp = safetyService.assessSafety(req);

        assertNotNull(resp);
        assertEquals("SAFE", resp.getSafetyStatus());
        assertTrue(resp.getFreshnessScore() >= 80.0, "Freshness score should be high for fresh refrigerated food");
        assertNull(resp.getConfidenceScore(), "Rule-based engine must return null confidenceScore (no fabrication)");
        assertTrue(resp.getSafeWindowHours() > 20.0, "Refrigerated cooked meal shelf life is ~24 hrs, ~23 hrs remaining");
        assertNotNull(resp.getEstimatedSafeUntil());
        assertNotNull(resp.getRecommendation());
        assertEquals("RULE_BASED_SAFETY_ENGINE", resp.getAssessmentType());
        assertNull(resp.getModelVersion());
        assertFalse(resp.getReasons().isEmpty());
    }

    @Test
    @DisplayName("Ambient food prepared 5 hours ago exceeds 4-hour danger zone window and returns UNSAFE")
    void testAmbientFoodExceededShelfLife() {
        LocalDateTime fiveHoursAgo = LocalDateTime.now().minusHours(5);
        FoodSafetyAssessmentRequest req = new FoodSafetyAssessmentRequest(
                "Chicken Curry",
                "NON_VEG_MEALS",
                null,
                null,
                fiveHoursAgo.toString(),
                "ROOM_TEMPERATURE",
                null
        );

        FoodSafetyAssessmentResponse resp = safetyService.assessSafety(req);

        assertNotNull(resp);
        assertEquals("UNSAFE", resp.getSafetyStatus());
        assertEquals(0.0, resp.getSafeWindowHours());
        assertTrue(resp.getFreshnessScore() <= 15.0);
        assertNull(resp.getConfidenceScore());
        assertEquals("RULE_BASED_SAFETY_ENGINE", resp.getAssessmentType());
        assertTrue(resp.getRecommendation().toLowerCase().contains("exceeded") || resp.getRecommendation().toLowerCase().contains("risk"));
    }

    @Test
    @DisplayName("Food with less than 2 hours safe window returns REVIEW_REQUIRED")
    void testFoodNearExpiration() {
        // Cooked meals at room temperature has 4 hrs shelf life. Prepared 2.8 hours ago -> 1.2 hrs remaining.
        LocalDateTime almostExpired = LocalDateTime.now().minusHours(2).minusMinutes(50);
        FoodSafetyAssessmentRequest req = new FoodSafetyAssessmentRequest(
                "Fried Rice",
                "COOKED_FOOD",
                null,
                null,
                almostExpired.toString(),
                "ROOM_TEMPERATURE",
                null
        );

        FoodSafetyAssessmentResponse resp = safetyService.assessSafety(req);

        assertNotNull(resp);
        assertEquals("REVIEW_REQUIRED", resp.getSafetyStatus());
        assertTrue(resp.getSafeWindowHours() <= 2.0 && resp.getSafeWindowHours() > 0.0);
        assertNull(resp.getConfidenceScore());
        assertTrue(resp.getRecommendation().toLowerCase().contains("expedite") || resp.getRecommendation().toLowerCase().contains("urgent"));
    }

    @Test
    @DisplayName("Missing required fields throw BadRequestException with explicit messages")
    void testValidationFailure() {
        // Missing food name
        assertThrows(BadRequestException.class, () ->
                safetyService.assessSafety(new FoodSafetyAssessmentRequest("", "COOKED_MEALS", "2026-09-20", "12:00", null, "REFRIGERATED", null))
        );

        // Missing category
        assertThrows(BadRequestException.class, () ->
                safetyService.assessSafety(new FoodSafetyAssessmentRequest("Rice", "", "2026-09-20", "12:00", null, "REFRIGERATED", null))
        );

        // Missing storage condition
        assertThrows(BadRequestException.class, () ->
                safetyService.assessSafety(new FoodSafetyAssessmentRequest("Rice", "COOKED_MEALS", "2026-09-20", "12:00", null, "", null))
        );

        // Missing prep time and date
        assertThrows(BadRequestException.class, () ->
                safetyService.assessSafety(new FoodSafetyAssessmentRequest("Rice", "COOKED_MEALS", null, null, null, "REFRIGERATED", null))
        );
    }
}
