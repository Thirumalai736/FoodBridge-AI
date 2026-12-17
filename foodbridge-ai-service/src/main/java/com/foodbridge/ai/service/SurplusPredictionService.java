package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiPredictionDTOs.*;
import com.foodbridge.ai.entity.TrainingOutcome;
import com.foodbridge.ai.ml.SurplusRegressionModel;
import com.foodbridge.ai.repository.TrainingOutcomeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class SurplusPredictionService {

    private static final Logger log = LoggerFactory.getLogger(SurplusPredictionService.class);
    private static final int MINIMUM_REAL_OUTCOMES_REQUIRED = 50;

    private final SurplusRegressionModel regressionModel;
    private final TrainingOutcomeRepository trainingOutcomeRepository;

    public SurplusPredictionService(SurplusRegressionModel regressionModel,
                                    TrainingOutcomeRepository trainingOutcomeRepository) {
        this.regressionModel = regressionModel;
        this.trainingOutcomeRepository = trainingOutcomeRepository;
    }

    /**
     * Standardize input quantity to kilograms.
     */
    public double normalizeToKg(Double quantity, String unit) {
        if (quantity == null || quantity <= 0) return 0.0;
        if (unit == null || unit.isBlank()) return quantity;

        String u = unit.trim().toUpperCase();
        return switch (u) {
            case "PIECES", "PIECE" -> Math.round((quantity * 0.20) * 10.0) / 10.0; // ~200g per piece
            case "LITRES", "LITRE", "L" -> quantity * 1.0; // 1 kg/L density approximation
            case "PACKETS", "PACKET", "PKT" -> Math.round((quantity * 0.50) * 10.0) / 10.0; // ~500g per packet
            default -> quantity; // Default assume KG
        };
    }

    public SurplusPredictionResponse predictSurplus(SurplusPredictionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Prediction request cannot be null.");
        }

        Double rawQty = request.getQuantityPreparedKg();
        if (rawQty == null || rawQty <= 0) {
            throw new IllegalArgumentException("Quantity prepared must be greater than zero.");
        }

        // Standardize to KG
        double normalizedQtyKg = normalizeToKg(rawQty, request.getUnit());
        if (normalizedQtyKg <= 0) normalizedQtyKg = rawQty;

        int guestCount = request.getGuestCount() != null && request.getGuestCount() > 0
                ? request.getGuestCount()
                : (int) Math.round(normalizedQtyKg * 2.5);

        String eventType = request.getEventType() != null ? request.getEventType().trim().toUpperCase() : "OTHER";
        String mealType = request.getMealType() != null ? request.getMealType().trim().toUpperCase() : "LUNCH";
        String dayOfWeek = request.getDayOfWeek() != null ? request.getDayOfWeek().trim().toUpperCase() : "MONDAY";

        // Feature vector extraction
        double[] featureVector = regressionModel.extractFeatureVector(normalizedQtyKg, guestCount, eventType, mealType, dayOfWeek);
        double rawPredictedSurplus = regressionModel.predictVector(featureVector);
        double predictedSurplusKg = Math.round(rawPredictedSurplus * 10.0) / 10.0;

        // Realistic bounds
        predictedSurplusKg = Math.min(predictedSurplusKg, normalizedQtyKg * 0.85);
        predictedSurplusKg = Math.max(0.5, predictedSurplusKg);

        // Waste risk calculation (0 - 100)
        double surplusRatio = predictedSurplusKg / normalizedQtyKg;
        double wasteRiskScore = Math.min(98.0, Math.max(8.0, Math.round(surplusRatio * 220.0)));

        // Transparent confidence handling:
        // When using synthetic demo bootstrap data, do not fabricate confidence percentages into 75-97.5% range.
        // Return confidenceAvailable: false and confidenceScore: null.
        boolean isRealModel = "TRAINED_REAL_DATA".equals(regressionModel.getModelStatus());
        Boolean confidenceAvailable = false;
        Double confidenceScore = null;

        ModelMetricsDTO metrics = regressionModel.getCurrentMetrics();

        boolean isWeekend = dayOfWeek.contains("SAT") || dayOfWeek.contains("SUN") || dayOfWeek.contains("FRI");
        String recommendation = String.format(
                "ML Forecast (%s [%s]): Expected surplus is %.1f kg. Recommend pre-dispatch notification to partner NGOs %s prior to event conclusion.",
                SurplusRegressionModel.MODEL_VERSION,
                regressionModel.getModelStatus(),
                predictedSurplusKg,
                isWeekend ? "1.5 hours" : "2 hours"
        );

        SurplusPredictionResponse response = new SurplusPredictionResponse();
        response.setPredictedLeftoverQuantityKg(predictedSurplusKg);
        response.setWasteRiskScore(wasteRiskScore);
        response.setConfidenceScore(confidenceScore);
        response.setConfidenceAvailable(confidenceAvailable);
        response.setRecommendation(recommendation);
        response.setModelVersion(SurplusRegressionModel.MODEL_VERSION);
        response.setModelStatus(regressionModel.getModelStatus());
        response.setModelSource(regressionModel.getModelSource());
        response.setFallbackUsed(false);
        response.setModelMetrics(metrics);
        response.setPredictedAt(LocalDateTime.now());

        return response;
    }

    public ModelMetricsDTO getMetrics() {
        return regressionModel.getCurrentMetrics();
    }

    /**
     * Persists real completed outcome idempotently in MongoDB.
     * Persists only statistical features.
     */
    public ActualOutcomeResponse recordOutcome(ActualOutcomeRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("ActualOutcomeRequest cannot be null.");
        }

        String ref = request.getOutcomeReference();
        if (ref == null || ref.isBlank()) {
            ref = "OUTCOME-" + UUID.randomUUID().toString().substring(0, 8);
        }

        // Idempotency check: if outcome reference already exists, do not duplicate
        if (trainingOutcomeRepository.existsByOutcomeReference(ref)) {
            long existingCount = trainingOutcomeRepository.count();
            String currentStatus = existingCount >= MINIMUM_REAL_OUTCOMES_REQUIRED ? regressionModel.getModelStatus() : "INSUFFICIENT_REAL_DATA";
            return new ActualOutcomeResponse(false, (int) existingCount, currentStatus,
                    "Outcome reference " + ref + " already recorded (idempotent no-op).");
        }

        double prepQty = request.getPreparedQuantityKg() != null ? request.getPreparedQuantityKg() : 20.0;
        int guests = request.getExpectedAttendees() != null ? request.getExpectedAttendees() : (int) Math.round(prepQty * 2.5);
        double actualLeftover = request.getActualLeftoverKg() != null ? request.getActualLeftoverKg() : 0.0;

        TrainingOutcome outcome = new TrainingOutcome(
                ref,
                prepQty,
                guests,
                request.getActualAttendees(),
                request.getEventType() != null ? request.getEventType() : "OTHER",
                request.getMealType() != null ? request.getMealType() : "LUNCH",
                request.getFoodCategory() != null ? request.getFoodCategory() : "COOKED_FOOD",
                request.getDayOfWeek() != null ? request.getDayOfWeek() : "MONDAY",
                actualLeftover,
                request.getCompletionTimestamp() != null ? request.getCompletionTimestamp() : LocalDateTime.now()
        );

        trainingOutcomeRepository.save(outcome);
        long currentCount = trainingOutcomeRepository.count();
        log.info("Persisted completed donation outcome into AI MongoDB: ref={}, count={}/{}", ref, currentCount, MINIMUM_REAL_OUTCOMES_REQUIRED);

        // Do not change the model to TRAINED_REAL_DATA until at least 50 valid real completed outcomes exist.
        // Before that, report INSUFFICIENT_REAL_DATA.
        String statusReport;
        if (currentCount < MINIMUM_REAL_OUTCOMES_REQUIRED) {
            statusReport = "INSUFFICIENT_REAL_DATA";
        } else {
            statusReport = regressionModel.getModelStatus();
        }

        return new ActualOutcomeResponse(
                true,
                (int) currentCount,
                statusReport,
                currentCount < MINIMUM_REAL_OUTCOMES_REQUIRED
                        ? String.format("Recorded outcome successfully. Currently %d/%d required real records to trigger real-data retraining (INSUFFICIENT_REAL_DATA).", currentCount, MINIMUM_REAL_OUTCOMES_REQUIRED)
                        : String.format("Recorded outcome successfully. %d real records accumulated. Model eligible for real-data retraining.", currentCount)
        );
    }

    /**
     * Retrain model using persistent real outcomes. Requires at least 50 real records.
     */
    public Map<String, Object> retrainModel() {
        List<TrainingOutcome> outcomes = trainingOutcomeRepository.findAll();
        int count = outcomes.size();

        if (count < MINIMUM_REAL_OUTCOMES_REQUIRED) {
            log.warn("Retraining rejected: insufficient real outcomes ({}/{} required)", count, MINIMUM_REAL_OUTCOMES_REQUIRED);
            return Map.of(
                    "success", false,
                    "modelStatus", "INSUFFICIENT_REAL_DATA",
                    "message", String.format("Retraining requires at least %d real completed outcomes, but only %d are available. Status: INSUFFICIENT_REAL_DATA.", MINIMUM_REAL_OUTCOMES_REQUIRED, count),
                    "currentOutcomesCount", count,
                    "requiredOutcomesCount", MINIMUM_REAL_OUTCOMES_REQUIRED
            );
        }

        ModelMetricsDTO metrics = regressionModel.trainOnRealData(outcomes);
        return Map.of(
                "success", true,
                "modelStatus", "TRAINED_REAL_DATA",
                "modelSource", "REAL_COMPLETED_OUTCOMES",
                "modelVersion", metrics.getModelVersion(),
                "trainSampleSize", metrics.getTrainingSampleSize(),
                "validationSampleSize", metrics.getValidationSampleSize(),
                "testSampleSize", metrics.getTestSampleSize(),
                "metrics", metrics,
                "message", "Model successfully retrained on real completed outcomes using train/val/test separation."
        );
    }

    public int getRealOutcomesCount() {
        return (int) trainingOutcomeRepository.count();
    }
}
