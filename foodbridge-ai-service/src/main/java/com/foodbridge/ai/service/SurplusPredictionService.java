package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiPredictionDTOs.*;
import com.foodbridge.ai.ml.SurplusRegressionModel;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class SurplusPredictionService {

    private static final Logger log = LoggerFactory.getLogger(SurplusPredictionService.class);

    private final SurplusRegressionModel regressionModel;

    public SurplusPredictionService(SurplusRegressionModel regressionModel) {
        this.regressionModel = regressionModel;
    }

    /**
     * Normalizes input quantity to standardized kilograms.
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

        // Waste risk calculation
        double surplusRatio = predictedSurplusKg / normalizedQtyKg;
        double wasteRiskScore = Math.min(98.0, Math.max(8.0, Math.round(surplusRatio * 220.0)));

        // Calibrate confidence score to real R^2
        ModelMetricsDTO metrics = regressionModel.getCurrentMetrics();
        double r2 = metrics != null && metrics.getRSquared() != null ? metrics.getRSquared() : 0.85;
        double baseConfidence = r2 * 100.0;
        double guestPenalty = (guestCount > 500) ? 4.0 : 0.0;
        double confidenceScore = Math.min(97.5, Math.max(75.0, Math.round((baseConfidence - guestPenalty) * 10.0) / 10.0));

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
        response.setRecommendation(recommendation);
        response.setModelVersion(SurplusRegressionModel.MODEL_VERSION);
        response.setModelStatus(regressionModel.getModelStatus());
        response.setFallbackUsed(false);
        response.setModelMetrics(metrics);
        response.setPredictedAt(LocalDateTime.now());

        return response;
    }

    public ActualOutcomeResponse recordOutcome(ActualOutcomeRequest request) {
        if (request == null || request.getActualSurplusKg() == null || request.getActualSurplusKg() < 0) {
            throw new IllegalArgumentException("Actual surplus quantity must be provided and non-negative.");
        }

        double qty = request.getQuantityPreparedKg() != null ? request.getQuantityPreparedKg() : 50.0;
        int guests = request.getGuestCount() != null ? request.getGuestCount() : (int) Math.round(qty * 2.5);

        double[] vector = regressionModel.extractFeatureVector(qty, guests, request.getEventType(), request.getMealType(), request.getDayOfWeek());
        regressionModel.recordActualOutcome(vector, request.getActualSurplusKg());

        int totalReal = regressionModel.getRealOutcomesCount();
        String status = regressionModel.getModelStatus();
        String message = String.format("Outcome recorded successfully. Real sample count: %d. Model status: %s", totalReal, status);

        return new ActualOutcomeResponse(true, totalReal, status, message);
    }

    public ModelMetricsDTO getMetrics() {
        return regressionModel.getCurrentMetrics();
    }
}
