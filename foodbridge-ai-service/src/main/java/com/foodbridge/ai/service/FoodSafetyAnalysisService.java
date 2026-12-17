package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisRequest;
import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.Collections;

/**
 * Honest Food Safety Image Analysis Service.
 * Until genuine ONNX / Deep Learning inference is trained and validated on real food datasets,
 * this service strictly returns modelAvailable: false, assessmentStatus: NOT_ANALYZED, and confidence: null.
 * It NEVER infers safety from filename, image URL, upload success, file presence, or fixed constants.
 */
@Service
public class FoodSafetyAnalysisService {

    private static final Logger log = LoggerFactory.getLogger(FoodSafetyAnalysisService.class);

    public ImageAnalysisResponse analyzeFoodImage(ImageAnalysisRequest request) {
        log.info("Received food-image analysis request. Returning honest unanalyzed status (no genuine vision model installed).");
        return new ImageAnalysisResponse(
                false,
                "NOT_ANALYZED",
                "A trained and validated food-image model is not installed. Rule-based screening and human inspection are required.",
                null, // Strictly no fabricated confidence
                "USE_DETERMINISTIC_RULES",
                Collections.emptyList()
        );
    }

    public boolean checkModelWeightsAvailability() {
        return false;
    }
}
