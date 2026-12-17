package com.foodbridge.ai.controller;

import com.foodbridge.ai.dto.AiAnalyticsDTOs.ModelTransparencyDTO;
import com.foodbridge.ai.dto.AiPredictionDTOs.ModelMetricsDTO;
import com.foodbridge.ai.ml.SurplusRegressionModel;
import com.foodbridge.ai.service.SurplusPredictionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/ai")
public class AiAnalyticsController {

    private final SurplusPredictionService predictionService;
    private final SurplusRegressionModel regressionModel;

    public AiAnalyticsController(SurplusPredictionService predictionService, SurplusRegressionModel regressionModel) {
        this.predictionService = predictionService;
        this.regressionModel = regressionModel;
    }

    @GetMapping("/analytics")
    public ResponseEntity<ModelTransparencyDTO> getAnalytics() {
        ModelMetricsDTO metrics = predictionService.getMetrics();

        ModelTransparencyDTO dto = new ModelTransparencyDTO();
        dto.setModelVersion(metrics.getModelVersion());
        dto.setModelStatus(metrics.getModelStatus());
        dto.setAlgorithm(metrics.getAlgorithm());
        dto.setRSquared(metrics.getRSquared());
        dto.setMaeKg(metrics.getMaeKg());
        dto.setRmseKg(metrics.getRmseKg());
        dto.setTrainingSampleSize(metrics.getTrainingSampleSize());
        dto.setRealOutcomesCount(predictionService.getRealOutcomesCount());
        dto.setFeaturesUsed(metrics.getFeaturesUsed());
        dto.setFeatureCoefficients(metrics.getFeatureCoefficients());
        dto.setIntercept(metrics.getIntercept());
        dto.setTrainedAt(metrics.getTrainedAt());
        dto.setDemoBootstrap("DEMO_BOOTSTRAP".equals(metrics.getModelStatus()));

        return ResponseEntity.ok(dto);
    }
}
