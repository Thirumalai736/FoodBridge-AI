package com.foodbridge.core.client;

import com.foodbridge.core.dto.PredictionDTOs.*;
import com.foodbridge.core.dto.RecommendationDTOs.*;
import com.foodbridge.core.entity.Ngo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.*;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

class AiServiceClientTest {

    private RestTemplate restTemplate;
    private AiServiceClient client;

    @BeforeEach
    void setUp() {
        restTemplate = Mockito.mock(RestTemplate.class);
        client = new AiServiceClient("http://localhost:8083", "test-secret-key-at-least-32-chars-long", restTemplate);
    }

    @Test
    @DisplayName("AiServiceClient predictSurplus calls AI Service and deserializes prediction response")
    void testPredictSurplusSuccess() {
        Map<String, Object> respBody = Map.of(
                "predictedLeftoverQuantityKg", 15.5,
                "wasteRiskScore", 45.0,
                "confidenceScore", 92.5,
                "recommendation", "ML Forecast: Dispatch in 2 hours",
                "modelVersion", "FB-SMILE-SURPLUS-v2.0"
        );

        when(restTemplate.exchange(
                eq("http://localhost:8083/internal/ai/predict-surplus"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenReturn(new ResponseEntity<>(respBody, HttpStatus.OK));

        PredictionRequestDTO req = new PredictionRequestDTO();
        req.setQuantityPreparedKg(100.0);
        req.setGuestCount(250);

        PredictionResponseDTO res = client.predictSurplus(req);
        assertNotNull(res);
        assertEquals(15.5, res.getPredictedLeftoverQuantityKg());
        assertEquals(45.0, res.getWasteRiskScore());
        assertEquals(92.5, res.getConfidenceScore());
        assertEquals("FB-SMILE-SURPLUS-v2.0", res.getModelVersion());
    }

    @Test
    @DisplayName("AiServiceClient predictSurplus returns null when AI Service is unreachable")
    void testPredictSurplusFailureFallback() {
        when(restTemplate.exchange(
                anyString(),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenThrow(new ResourceAccessException("Connection refused"));

        PredictionRequestDTO req = new PredictionRequestDTO();
        req.setQuantityPreparedKg(100.0);

        PredictionResponseDTO res = client.predictSurplus(req);
        assertNull(res, "Must return null on connection failure for seamless local fallback");
    }

    @Test
    @DisplayName("AiServiceClient recommendNgos calls AI Service and deserializes scored recommendations")
    void testRecommendNgosSuccess() {
        Map<String, Object> ngoItem = Map.of(
                "ngoId", 201L,
                "ngoName", "Seva Trust",
                "address", "Saidapet",
                "capacityKg", 400,
                "distanceKm", 2.3,
                "matchScore", 89.5,
                "matchReason", "2.3 km away. Sufficient capacity."
        );

        when(restTemplate.exchange(
                eq("http://localhost:8083/internal/ai/recommend-ngos"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(List.class)
        )).thenReturn(new ResponseEntity<>(List.of(ngoItem), HttpStatus.OK));

        Ngo ngo = Ngo.builder().id(201L).ngoName("Seva Trust").capacityKg(400.0).latitude(13.02).longitude(80.22).build();
        RecommendationRequestDTO req = new RecommendationRequestDTO();
        req.setLatitude(13.00);
        req.setLongitude(80.20);
        req.setQuantityKg(30.0);

        List<NgoRecommendationDTO> list = client.recommendNgos(req, List.of(ngo));
        assertNotNull(list);
        assertEquals(1, list.size());
        assertEquals(201L, list.get(0).getNgoId());
        assertEquals(89.5, list.get(0).getMatchScore());
        assertEquals(2.3, list.get(0).getDistanceKm());
    }

    @Test
    @DisplayName("AiServiceClient generateChatbotResponse calls AI Service and extracts reply")
    void testGenerateChatbotResponseSuccess() {
        Map<String, Object> chatResp = Map.of(
                "reply", "Surplus batches can be posted via the Donor Portal.",
                "modelUsed", "GEMINI_1_5_FLASH",
                "fallbackUsed", false
        );

        when(restTemplate.exchange(
                eq("http://localhost:8083/internal/ai/chat"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenReturn(new ResponseEntity<>(chatResp, HttpStatus.OK));

        String reply = client.generateChatbotResponse("How to donate?", 10L, "DONOR");
        assertNotNull(reply);
        assertEquals("Surplus batches can be posted via the Donor Portal.", reply);
    }

    @Test
    @DisplayName("AiServiceClient recordOutcome calls AI Service and deserializes response")
    void testRecordOutcomeSuccess() {
        Map<String, Object> respBody = Map.of(
                "recorded", true,
                "totalOutcomesCount", 12,
                "modelStatus", "DEMO_BOOTSTRAP",
                "message", "Recorded outcome successfully."
        );

        when(restTemplate.exchange(
                eq("http://localhost:8083/internal/ai/record-outcome"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenReturn(new ResponseEntity<>(respBody, HttpStatus.OK));

        Map<String, Object> payload = Map.of(
                "outcomeReference", "DONATION-50",
                "preparedQuantityKg", 50.0,
                "actualLeftoverKg", 5.0
        );

        Map<String, Object> result = client.recordOutcome(payload);
        assertNotNull(result);
        assertEquals(true, result.get("recorded"));
        assertEquals(12, result.get("totalOutcomesCount"));
    }

    @Test
    @DisplayName("AiServiceClient retrainModel calls AI Service and returns status")
    void testRetrainModelSuccess() {
        Map<String, Object> respBody = Map.of(
                "success", true,
                "modelStatus", "TRAINED_REAL_DATA",
                "message", "Model retrained."
        );

        when(restTemplate.exchange(
                eq("http://localhost:8083/internal/ai/retrain"),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenReturn(new ResponseEntity<>(respBody, HttpStatus.OK));

        Map<String, Object> result = client.retrainModel();
        assertNotNull(result);
        assertEquals(true, result.get("success"));
        assertEquals("TRAINED_REAL_DATA", result.get("modelStatus"));
    }
}
