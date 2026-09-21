package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiPredictionDTOs.*;
import com.foodbridge.ai.ml.SurplusRegressionModel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SurplusPredictionServiceTest {

    private SurplusRegressionModel model;
    private SurplusPredictionService service;

    @BeforeEach
    void setUp() {
        model = new SurplusRegressionModel();
        service = new SurplusPredictionService(model);
    }

    @Test
    @DisplayName("Model evaluates R2, MAE, and RMSE on independent test split")
    void testModelMetricsEvaluation() {
        ModelMetricsDTO metrics = service.getMetrics();
        assertNotNull(metrics);
        assertEquals("DEMO_BOOTSTRAP", metrics.getModelStatus());
        assertEquals("RIDGE_REGRESSION_OLS", metrics.getAlgorithm());
        assertNotNull(metrics.getRSquared());
        assertTrue(metrics.getRSquared() > 0.70, "Model R2 on test set should exceed 0.70, got: " + metrics.getRSquared());
        assertNotNull(metrics.getMaeKg());
        assertTrue(metrics.getMaeKg() > 0.0);
        assertNotNull(metrics.getRmseKg());
        assertTrue(metrics.getRmseKg() > 0.0);
        assertTrue(metrics.getTrainingSampleSize() > 300);
        assertTrue(metrics.getTestSampleSize() > 50);
        assertNotNull(metrics.getFeaturesUsed());
        assertTrue(metrics.getFeaturesUsed().contains("quantityPreparedKg"));
    }

    @Test
    @DisplayName("Unit normalization correctly scales input units to kilograms")
    void testUnitNormalization() {
        assertEquals(10.0, service.normalizeToKg(50.0, "Pieces"), 0.01);
        assertEquals(25.0, service.normalizeToKg(25.0, "Litres"), 0.01);
        assertEquals(10.0, service.normalizeToKg(20.0, "Packets"), 0.01);
        assertEquals(30.0, service.normalizeToKg(30.0, "KG"), 0.01);
        assertEquals(40.0, service.normalizeToKg(40.0, null), 0.01);
    }

    @Test
    @DisplayName("Surplus prediction computes realistic leftover and calibrated confidence")
    void testPredictSurplus() {
        SurplusPredictionRequest req = new SurplusPredictionRequest();
        req.setEventType("WEDDING");
        req.setQuantityPreparedKg(120.0);
        req.setGuestCount(300);
        req.setFoodCategory("COOKED_FOOD");
        req.setMealType("DINNER");
        req.setDayOfWeek("SATURDAY");

        SurplusPredictionResponse res = service.predictSurplus(req);
        assertNotNull(res);
        assertNotNull(res.getPredictedLeftoverQuantityKg());
        assertTrue(res.getPredictedLeftoverQuantityKg() > 10.0, "120kg wedding surplus should predict > 10kg");
        assertTrue(res.getWasteRiskScore() >= 10.0 && res.getWasteRiskScore() <= 100.0);
        assertTrue(res.getConfidenceScore() >= 70.0 && res.getConfidenceScore() <= 100.0);
        assertEquals("DEMO_BOOTSTRAP", res.getModelStatus());
        assertNotNull(res.getRecommendation());
        assertTrue(res.getRecommendation().contains("ML Forecast"));
    }

    @Test
    @DisplayName("Prediction rejects invalid or non-positive quantity")
    void testInvalidQuantityRejection() {
        SurplusPredictionRequest req = new SurplusPredictionRequest();
        req.setQuantityPreparedKg(-10.0);

        assertThrows(IllegalArgumentException.class, () -> service.predictSurplus(req));
        assertThrows(IllegalArgumentException.class, () -> service.predictSurplus(null));
    }

    @Test
    @DisplayName("Recording actual outcomes transitions model status to TRAINED after threshold")
    void testRecordOutcomeAndRetrain() {
        assertEquals("DEMO_BOOTSTRAP", model.getModelStatus());

        for (int i = 1; i <= 10; i++) {
            ActualOutcomeRequest req = new ActualOutcomeRequest();
            req.setEventType("CORPORATE");
            req.setQuantityPreparedKg(50.0 + i * 5.0);
            req.setGuestCount(100 + i * 10);
            req.setMealType("LUNCH");
            req.setDayOfWeek("WEDNESDAY");
            req.setActualSurplusKg(8.0 + i * 0.5);

            ActualOutcomeResponse res = service.recordOutcome(req);
            assertTrue(res.isRecorded());
            assertEquals(i, res.getTotalOutcomesCount());
        }

        // After 10 real outcomes, model status should transition to TRAINED
        assertEquals("TRAINED", model.getModelStatus());
        ModelMetricsDTO metrics = service.getMetrics();
        assertEquals("TRAINED", metrics.getModelStatus());
    }
}
