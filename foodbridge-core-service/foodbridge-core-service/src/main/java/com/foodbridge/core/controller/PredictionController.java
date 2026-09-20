package com.foodbridge.core.controller;

import com.foodbridge.core.dto.PredictionDTOs.*;
import com.foodbridge.core.service.PredictionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/predictions")
public class PredictionController {

    private final PredictionService predictionService;

    public PredictionController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    private Long getAuthUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Number num) {
                return num.longValue();
            }
        } catch (Exception ignored) {}
        return null;
    }

    @PostMapping("/predict")
    public ResponseEntity<?> predict(@RequestBody PredictionRequestDTO request, Authentication authentication) {
        if (request == null || request.getQuantityPreparedKg() == null || request.getQuantityPreparedKg() <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Validation failed: quantityPreparedKg must be greater than zero."));
        }
        Long authUserId = getAuthUserId();
        return ResponseEntity.ok(predictionService.predict(request, authUserId));
    }

    @GetMapping("/metrics")
    public ResponseEntity<ModelMetricsDTO> getModelMetrics() {
        return ResponseEntity.ok(predictionService.getMetrics());
    }

    @GetMapping("/patterns/{donorId}")
    public ResponseEntity<DonorPatternAnalysisDTO> getPatternsByDonor(@PathVariable Long donorId) {
        return ResponseEntity.ok(predictionService.getPatternsByDonor(donorId));
    }

    @PostMapping("/retrain")
    public ResponseEntity<?> retrainModel(Authentication authentication) {
        boolean isAdmin = authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
        if (!isAdmin) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Only administrators can trigger model retraining."));
        }
        predictionService.trainModel();
        return ResponseEntity.ok(Map.of("message", "Model retrained successfully", "metrics", predictionService.getMetrics()));
    }
}
