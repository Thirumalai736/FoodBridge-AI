package com.foodbridge.ai.controller;

import com.foodbridge.ai.dto.AiRecommendationDTOs.NgoRecommendationRequest;
import com.foodbridge.ai.dto.AiRecommendationDTOs.ScoredNgoRecommendationDTO;
import com.foodbridge.ai.service.NgoRecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/internal/ai")
public class AiRecommendationController {

    private final NgoRecommendationService recommendationService;

    public AiRecommendationController(NgoRecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @PostMapping("/recommend-ngos")
    public ResponseEntity<List<ScoredNgoRecommendationDTO>> recommendNgos(@RequestBody NgoRecommendationRequest request) {
        List<ScoredNgoRecommendationDTO> recommendations = recommendationService.recommendNgos(request);
        return ResponseEntity.ok(recommendations);
    }
}
