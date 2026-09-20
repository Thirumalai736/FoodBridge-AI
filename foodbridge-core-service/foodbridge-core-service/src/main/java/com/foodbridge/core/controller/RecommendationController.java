package com.foodbridge.core.controller;

import com.foodbridge.core.dto.RecommendationDTOs.NgoRecommendationDTO;
import com.foodbridge.core.dto.RecommendationDTOs.RecommendationRequestDTO;
import com.foodbridge.core.service.RecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @PostMapping("/ngos")
    public ResponseEntity<List<NgoRecommendationDTO>> getRecommendations(@RequestBody(required = false) RecommendationRequestDTO request) {
        return ResponseEntity.ok(recommendationService.getRecommendations(request));
    }
}
