package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisRequest;
import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class FoodSafetyAnalysisServiceTest {

    @Test
    @DisplayName("Image analysis reports model unavailable honestly when weights are not present")
    void testAnalyzeFoodImageWithoutWeights() {
        FoodSafetyAnalysisService service = new FoodSafetyAnalysisService();

        ImageAnalysisRequest req = new ImageAnalysisRequest();
        req.setFoodName("Vegetable Biryani");
        req.setCategory("COOKED_FOOD");
        req.setImageUrl("data:image/jpeg;base64,sample");
        req.setStorageCondition("Ambient Room Temp");
        req.setPreparedTime("2026-09-21T10:00:00");

        ImageAnalysisResponse res = service.analyzeFoodImage(req);
        assertNotNull(res);
        assertFalse(res.isModelAvailable());
        assertEquals("NOT_ANALYZED", res.getAssessmentStatus());
        assertNull(res.getConfidenceScore(), "Confidence score must be null, not fabricated");
        assertEquals("USE_DETERMINISTIC_RULES", res.getRecommendedAction());
        assertTrue(res.getReason().contains("weights not configured"));
    }
}
