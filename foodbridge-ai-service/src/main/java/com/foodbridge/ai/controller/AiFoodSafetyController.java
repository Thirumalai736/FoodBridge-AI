package com.foodbridge.ai.controller;

import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisRequest;
import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisResponse;
import com.foodbridge.ai.service.FoodSafetyAnalysisService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/ai")
public class AiFoodSafetyController {

    private final FoodSafetyAnalysisService foodSafetyService;

    public AiFoodSafetyController(FoodSafetyAnalysisService foodSafetyService) {
        this.foodSafetyService = foodSafetyService;
    }

    @PostMapping("/analyze-food-image")
    public ResponseEntity<ImageAnalysisResponse> analyzeFoodImage(@RequestBody(required = false) ImageAnalysisRequest request) {
        ImageAnalysisResponse response = foodSafetyService.analyzeFoodImage(request);
        return ResponseEntity.ok(response);
    }
}
