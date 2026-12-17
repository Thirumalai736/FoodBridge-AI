package com.foodbridge.ai.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodbridge.ai.dto.AiChatDTOs.ChatRequest;
import com.foodbridge.ai.dto.AiFoodSafetyDTOs.ImageAnalysisRequest;
import com.foodbridge.ai.dto.AiPredictionDTOs.ActualOutcomeRequest;
import com.foodbridge.ai.dto.AiPredictionDTOs.SurplusPredictionRequest;
import com.foodbridge.ai.dto.AiRecommendationDTOs.CandidateNgoDTO;
import com.foodbridge.ai.dto.AiRecommendationDTOs.NgoRecommendationRequest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AiEndpointsIntegrationTest {

    private static final String INTERNAL_SECRET = "foodbridge-local-internal-service-secret-2026";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @org.springframework.boot.test.mock.mockito.MockBean
    private com.foodbridge.ai.repository.TrainingOutcomeRepository trainingOutcomeRepository;

    private final java.util.concurrent.atomic.AtomicLong outcomeCount = new java.util.concurrent.atomic.AtomicLong(0);

    @org.junit.jupiter.api.BeforeEach
    void setUpMockRepo() {
        outcomeCount.set(0);
        org.mockito.Mockito.when(trainingOutcomeRepository.count()).thenAnswer(i -> outcomeCount.get());
        org.mockito.Mockito.when(trainingOutcomeRepository.existsByOutcomeReference(org.mockito.ArgumentMatchers.any())).thenReturn(false);
        org.mockito.Mockito.when(trainingOutcomeRepository.save(org.mockito.ArgumentMatchers.any(com.foodbridge.ai.entity.TrainingOutcome.class)))
                .thenAnswer(i -> {
                    outcomeCount.incrementAndGet();
                    return i.getArgument(0);
                });
    }

    @Test
    @DisplayName("Health endpoint is public and reports UP")
    void testHealthEndpoint() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("foodbridge-ai-service"))
                .andExpect(jsonPath("$.port").value(8083));
    }

    @Test
    @DisplayName("POST /internal/ai/predict-surplus returns prediction with metrics and status")
    void testPredictSurplusEndpoint() throws Exception {
        SurplusPredictionRequest req = new SurplusPredictionRequest();
        req.setEventType("BANQUET");
        req.setQuantityPreparedKg(150.0);
        req.setGuestCount(350);
        req.setFoodCategory("COOKED_FOOD");
        req.setMealType("DINNER");
        req.setDayOfWeek("SATURDAY");

        mockMvc.perform(post("/internal/ai/predict-surplus")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.predictedLeftoverQuantityKg", greaterThan(10.0)))
                .andExpect(jsonPath("$.wasteRiskScore", greaterThan(0.0)))
                .andExpect(jsonPath("$.confidenceAvailable").value(false))
                .andExpect(jsonPath("$.confidenceScore").doesNotExist())
                .andExpect(jsonPath("$.modelStatus").value("DEMO_BOOTSTRAP"))
                .andExpect(jsonPath("$.modelSource").value("SYNTHETIC_DEMO_DATA"))
                .andExpect(jsonPath("$.modelMetrics.rSquared", greaterThan(0.70)));
    }

    @Test
    @DisplayName("GET /internal/ai/metrics returns honest evaluation metrics")
    void testMetricsEndpoint() throws Exception {
        mockMvc.perform(get("/internal/ai/metrics")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.algorithm").value("SMILE_RIDGE_REGRESSION"))
                .andExpect(jsonPath("$.metricsType").value("DEMO_METRICS"))
                .andExpect(jsonPath("$.rSquared", greaterThan(0.70)))
                .andExpect(jsonPath("$.maeKg", greaterThan(0.0)))
                .andExpect(jsonPath("$.rmseKg", greaterThan(0.0)))
                .andExpect(jsonPath("$.featuresUsed", hasItem("quantityPreparedKg")));
    }

    @Test
    @DisplayName("POST /internal/ai/record-outcome accepts actual surplus outcome")
    void testRecordOutcomeEndpoint() throws Exception {
        ActualOutcomeRequest req = new ActualOutcomeRequest();
        req.setEventType("WEDDING");
        req.setQuantityPreparedKg(100.0);
        req.setGuestCount(200);
        req.setActualSurplusKg(18.5);

        mockMvc.perform(post("/internal/ai/record-outcome")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recorded").value(true))
                .andExpect(jsonPath("$.totalOutcomesCount", greaterThanOrEqualTo(1)));
    }

    @Test
    @DisplayName("POST /internal/ai/recommend-ngos calculates transparent scoring and distances")
    void testRecommendNgosEndpoint() throws Exception {
        CandidateNgoDTO ngo = new CandidateNgoDTO();
        ngo.setNgoId(501L);
        ngo.setNgoName("Chennai Food Rescue");
        ngo.setLatitude(13.0400);
        ngo.setLongitude(80.2400);
        ngo.setCapacityKg(300.0);
        ngo.setAcceptedFoodTypes(List.of("COOKED_FOOD"));
        ngo.setVerificationStatus("VERIFIED");
        ngo.setActive(true);

        NgoRecommendationRequest req = new NgoRecommendationRequest();
        req.setDonorLatitude(13.0067);
        req.setDonorLongitude(80.2023);
        req.setQuantityKg(25.0);
        req.setFoodCategory("COOKED_FOOD");
        req.setCandidateNgos(List.of(ngo));

        mockMvc.perform(post("/internal/ai/recommend-ngos")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].ngoId").value(501))
                .andExpect(jsonPath("$[0].distanceKm", greaterThan(0.0)))
                .andExpect(jsonPath("$[0].algorithm").value("TRANSPARENT_MULTI_FACTOR_SCORING"))
                .andExpect(jsonPath("$[0].machineLearning").value(false));
    }

    @Test
    @DisplayName("POST /internal/ai/analyze-food-image honestly reports model unavailable")
    void testAnalyzeFoodImageEndpoint() throws Exception {
        ImageAnalysisRequest req = new ImageAnalysisRequest();
        req.setFoodName("Vegetable Pulao");
        req.setCategory("COOKED_FOOD");
        req.setImageUrl("https://images.unsplash.com/sample");

        mockMvc.perform(post("/internal/ai/analyze-food-image")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modelAvailable").value(false))
                .andExpect(jsonPath("$.assessmentStatus").value("NOT_ANALYZED"))
                .andExpect(jsonPath("$.confidenceScore").doesNotExist())
                .andExpect(jsonPath("$.recommendedAction").value("USE_DETERMINISTIC_RULES"));
    }

    @Test
    @DisplayName("POST /internal/ai/chat returns safe logistics advice with disclaimer")
    void testChatEndpoint() throws Exception {
        ChatRequest req = new ChatRequest("How do I request a volunteer for surplus pickup?", 10L, "DONOR");

        mockMvc.perform(post("/internal/ai/chat")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply", notNullValue()))
                .andExpect(jsonPath("$.fallbackUsed").value(true))
                .andExpect(jsonPath("$.safetyDisclaimer", containsString("cannot certify food safety")));
    }

    @Test
    @DisplayName("GET /internal/ai/analytics provides model transparency metadata")
    void testAnalyticsEndpoint() throws Exception {
        mockMvc.perform(get("/internal/ai/analytics")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.modelVersion").value("FB-SMILE-SURPLUS-v2.0"))
                .andExpect(jsonPath("$.demoBootstrap").value(true))
                .andExpect(jsonPath("$.rSquared", greaterThan(0.70)))
                .andExpect(jsonPath("$.featuresUsed", hasItem("quantityPreparedKg")));
    }

    @Test
    @DisplayName("POST /internal/ai/retrain returns honest insufficient data status when outcomes < 50")
    void testRetrainEndpoint() throws Exception {
        mockMvc.perform(post("/internal/ai/retrain")
                        .header("X-Internal-Service-Key", INTERNAL_SECRET))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.modelStatus").value("INSUFFICIENT_REAL_DATA"))
                .andExpect(jsonPath("$.message", containsString("at least 50")));
    }
}
