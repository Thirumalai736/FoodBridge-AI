package com.foodbridge.ai.controller;

import com.foodbridge.ai.dto.AiPredictionDTOs.*;
import com.foodbridge.ai.service.SurplusPredictionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/ai")
public class AiPredictionController {

    private final SurplusPredictionService predictionService;

    public AiPredictionController(SurplusPredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/predict-surplus")
    public ResponseEntity<?> predictSurplus(@RequestBody SurplusPredictionRequest request) {
        try {
            SurplusPredictionResponse response = predictionService.predictSurplus(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", "Bad Request", "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(java.util.Map.of("error", "Internal Error", "message", e.getMessage()));
        }
    }

    @GetMapping("/metrics")
    public ResponseEntity<ModelMetricsDTO> getMetrics() {
        return ResponseEntity.ok(predictionService.getMetrics());
    }

    @PostMapping("/record-outcome")
    public ResponseEntity<?> recordOutcome(@RequestBody ActualOutcomeRequest request) {
        try {
            ActualOutcomeResponse response = predictionService.recordOutcome(request);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", "Bad Request", "message", e.getMessage()));
        }
    }

    @PostMapping("/retrain")
    public ResponseEntity<?> retrain() {
        try {
            java.util.Map<String, Object> result = predictionService.retrainModel();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(java.util.Map.of("error", "Internal Error", "message", e.getMessage()));
        }
    }
}
