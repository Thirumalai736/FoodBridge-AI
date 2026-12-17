package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiPredictionDTOs.*;
import com.foodbridge.ai.entity.TrainingOutcome;
import com.foodbridge.ai.ml.SurplusRegressionModel;
import com.foodbridge.ai.repository.TrainingOutcomeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class SurplusPredictionServiceTest {

    private SurplusRegressionModel model;
    private TrainingOutcomeRepository outcomeRepository;
    private SurplusPredictionService service;
    private List<TrainingOutcome> storedOutcomes;

    @BeforeEach
    void setUp() {
        model = new SurplusRegressionModel();
        outcomeRepository = Mockito.mock(TrainingOutcomeRepository.class);
        storedOutcomes = new ArrayList<>();

        when(outcomeRepository.count()).thenAnswer(inv -> (long) storedOutcomes.size());
        when(outcomeRepository.findAll()).thenAnswer(inv -> new ArrayList<>(storedOutcomes));
        when(outcomeRepository.existsByOutcomeReference(any())).thenAnswer(inv -> {
            String ref = inv.getArgument(0);
            return storedOutcomes.stream().anyMatch(o -> ref != null && ref.equals(o.getOutcomeReference()));
        });
        when(outcomeRepository.findByOutcomeReference(any())).thenAnswer(inv -> {
            String ref = inv.getArgument(0);
            return storedOutcomes.stream().filter(o -> ref != null && ref.equals(o.getOutcomeReference())).findFirst();
        });
        when(outcomeRepository.save(any(TrainingOutcome.class))).thenAnswer(inv -> {
            TrainingOutcome toSave = inv.getArgument(0);
            storedOutcomes.add(toSave);
            return toSave;
        });

        service = new SurplusPredictionService(model, outcomeRepository);
    }

    @Test
    @DisplayName("Model evaluates R2, MAE, and RMSE on independent test split using Smile ML")
    void testModelMetricsEvaluation() {
        ModelMetricsDTO metrics = service.getMetrics();
        assertNotNull(metrics);
        assertEquals("DEMO_BOOTSTRAP", metrics.getModelStatus());
        assertEquals("SMILE_RIDGE_REGRESSION", metrics.getAlgorithm());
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
    @DisplayName("Surplus prediction computes realistic leftover and returns honest null confidence for demo bootstrap")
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
        assertNull(res.getConfidenceScore(), "Demo bootstrap must not fabricate artificial confidence");
        assertFalse(res.isConfidenceAvailable());
        assertEquals("DEMO_BOOTSTRAP", res.getModelStatus());
        assertEquals("SYNTHETIC_DEMO_DATA", res.getModelSource());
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
    @DisplayName("Idempotent outcome recording ignores duplicate outcomeReference")
    void testIdempotentOutcomeRecording() {
        ActualOutcomeRequest req = new ActualOutcomeRequest();
        req.setOutcomeReference("DONATION_123");
        req.setEventType("CORPORATE");
        req.setQuantityPreparedKg(60.0);
        req.setGuestCount(120);
        req.setActualSurplusKg(10.0);

        ActualOutcomeResponse res1 = service.recordOutcome(req);
        assertTrue(res1.isRecorded());
        assertEquals(1, res1.getTotalOutcomesCount());

        // Duplicate submission with same outcomeReference
        ActualOutcomeResponse res2 = service.recordOutcome(req);
        assertFalse(res2.isRecorded());
        assertEquals(1, res2.getTotalOutcomesCount());
        assertTrue(res2.getMessage().contains("already recorded"));
    }

    @Test
    @DisplayName("Retraining requires at least 50 real outcomes before transitioning from DEMO_BOOTSTRAP")
    void testRetrainingRequires50Outcomes() {
        assertEquals("DEMO_BOOTSTRAP", model.getModelStatus());

        // Record 10 outcomes (< 50)
        for (int i = 1; i <= 10; i++) {
            ActualOutcomeRequest req = new ActualOutcomeRequest();
            req.setOutcomeReference("DONATION_" + i);
            req.setEventType("CORPORATE");
            req.setQuantityPreparedKg(50.0 + i * 2.0);
            req.setGuestCount(100 + i * 5);
            req.setMealType("LUNCH");
            req.setDayOfWeek("WEDNESDAY");
            req.setActualSurplusKg(8.0 + i * 0.5);
            service.recordOutcome(req);
        }

        java.util.Map<String, Object> underThreshold = service.retrainModel();
        assertFalse((Boolean) underThreshold.get("success"));
        assertEquals("INSUFFICIENT_REAL_DATA", underThreshold.get("modelStatus"));
        assertEquals("DEMO_BOOTSTRAP", model.getModelStatus());

        // Now record up to 60 outcomes (>= 50) with diverse event types
        String[] events = {"WEDDING", "CORPORATE", "COLLEGE_FEST", "BUFFET"};
        for (int i = 11; i <= 60; i++) {
            ActualOutcomeRequest req = new ActualOutcomeRequest();
            req.setOutcomeReference("DONATION_" + i);
            req.setEventType(events[i % events.length]);
            req.setQuantityPreparedKg(40.0 + (i % 30) * 3.0);
            req.setGuestCount(80 + (i % 30) * 8);
            req.setMealType(i % 2 == 0 ? "DINNER" : "LUNCH");
            req.setDayOfWeek(i % 3 == 0 ? "SATURDAY" : "SUNDAY");
            req.setActualSurplusKg(5.0 + (i % 30) * 0.7);
            service.recordOutcome(req);
        }

        java.util.Map<String, Object> overThreshold = service.retrainModel();
        assertTrue((Boolean) overThreshold.get("success"));
        assertEquals("TRAINED_REAL_DATA", overThreshold.get("modelStatus"));
        assertEquals("TRAINED_REAL_DATA", model.getModelStatus());
    }
}
