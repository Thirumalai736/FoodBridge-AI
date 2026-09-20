package com.foodbridge.core.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;

class FoodSafetyEngineTest {

    private FoodSafetyEngine engine;

    @BeforeEach
    void setUp() {
        engine = new FoodSafetyEngine();
    }

    @Test
    @DisplayName("1. Safe food assessment passes with high score")
    void testSafeConditionAssessment() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "EXCELLENT",
                "OPTIMAL",
                "SEALED",
                "FRESH",
                "FRESH",
                false,
                LocalDateTime.now().plusHours(12)
        );

        assertEquals(FoodSafetyEngine.STATUS_SAFE, result.getStatus());
        assertTrue(result.getScore() >= 75);
        assertFalse(result.isCriticalFailure());
        assertEquals(FoodSafetyEngine.ASSESSMENT_TYPE, result.getAssessmentType());
        assertFalse(result.getReasons().isEmpty());
    }

    @Test
    @DisplayName("2. Critical override: Visible spoilage forces UNSAFE regardless of packaging")
    void testCriticalFailureSpoiledAppearance() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "EXCELLENT",
                "OPTIMAL",
                "SEALED",
                "SPOILED",
                "FRESH",
                false,
                LocalDateTime.now().plusHours(6)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getScore() <= 30);
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("Visible food spoilage")));
    }

    @Test
    @DisplayName("3. Critical override: Foul smell forces UNSAFE")
    void testCriticalFailureFoulSmell() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "GOOD",
                "OPTIMAL",
                "SEALED",
                "FRESH",
                "FOUL",
                false,
                LocalDateTime.now().plusHours(4)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("Foul, rancid")));
    }

    @Test
    @DisplayName("4. Critical override: Foreign contamination forces UNSAFE")
    void testCriticalFailureContamination() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "GOOD",
                "OPTIMAL",
                "SEALED",
                "FRESH",
                "NORMAL",
                true,
                LocalDateTime.now().plusHours(4)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("contamination")));
    }

    @Test
    @DisplayName("5. Critical override: Broken packaging forces UNSAFE")
    void testCriticalFailureBrokenPackaging() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "BROKEN",
                "OPTIMAL",
                "SEALED",
                "FRESH",
                "NORMAL",
                false,
                LocalDateTime.now().plusHours(4)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("packaging is broken")));
    }

    @Test
    @DisplayName("6. Critical override: Unsafe temperature holding forces UNSAFE")
    void testCriticalFailureUnsafeTemperature() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "GOOD",
                "UNSAFE",
                "SEALED",
                "FRESH",
                "NORMAL",
                false,
                LocalDateTime.now().plusHours(4)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("danger-zone")));
    }

    @Test
    @DisplayName("7. Critical override: Expired deadline forces UNSAFE")
    void testCriticalFailureExpiredDeadline() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "GOOD",
                "OPTIMAL",
                "SEALED",
                "FRESH",
                "NORMAL",
                false,
                LocalDateTime.now().minusMinutes(10)
        );

        assertEquals(FoodSafetyEngine.STATUS_UNSAFE, result.getStatus());
        assertTrue(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("deadline has elapsed")));
    }

    @Test
    @DisplayName("8. Suspicious appearance or off-odor triggers REQUIRES_REVIEW")
    void testRequiresReviewBoundary() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                "GOOD",
                "WARM",
                "PROPER",
                "SUSPICIOUS",
                "NORMAL",
                false,
                LocalDateTime.now().plusHours(2)
        );

        assertEquals(FoodSafetyEngine.STATUS_REQUIRES_REVIEW, result.getStatus());
        assertFalse(result.isCriticalFailure());
        assertTrue(result.getReasons().stream().anyMatch(r -> r.contains("Requires manual safety review")));
    }

    @Test
    @DisplayName("9. Missing inputs gracefully evaluated without throwing NullPointerException")
    void testMissingInputHandling() {
        FoodSafetyEngine.SafetyAssessmentResult result = engine.evaluate(
                null,
                null,
                null,
                null,
                null,
                null,
                null
        );

        assertNotNull(result);
        assertNotNull(result.getStatus());
        assertNotNull(result.getReasons());
        assertFalse(result.getReasons().isEmpty());
    }
}