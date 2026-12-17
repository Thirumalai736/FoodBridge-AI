package com.foodbridge.core.client;

import com.foodbridge.core.dto.ChatDTOs;
import com.foodbridge.core.dto.FoodSafetyDTOs.FoodSafetyAssessmentRequest;
import com.foodbridge.core.dto.PredictionDTOs.*;
import com.foodbridge.core.dto.RecommendationDTOs.NgoRecommendationDTO;
import com.foodbridge.core.dto.RecommendationDTOs.RecommendationRequestDTO;
import com.foodbridge.core.entity.Ngo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Component
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final String aiServiceUrl;
    private final String internalSecret;
    private final RestTemplate restTemplate;

    @Autowired
    public AiServiceClient(
            @Value("${foodbridge.ai-service.url:http://localhost:8083}") String aiServiceUrl,
            @Value("${foodbridge.internal.secret}") String internalSecret) {
        this(aiServiceUrl, internalSecret, createDefaultRestTemplate(3000, 5000));
    }

    @jakarta.annotation.PostConstruct
    public void validateSecret() {
        if (internalSecret == null || internalSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("FATAL: INTERNAL_SERVICE_SECRET is missing or shorter than 32 bytes (256 bits)!");
        }
    }

    public AiServiceClient(String aiServiceUrl, String internalSecret, RestTemplate restTemplate) {
        this.aiServiceUrl = (aiServiceUrl != null && !aiServiceUrl.isBlank())
                ? aiServiceUrl.replaceAll("/+$", "")
                : "http://localhost:8083";
        this.internalSecret = internalSecret;
        this.restTemplate = restTemplate != null ? restTemplate : createDefaultRestTemplate(3000, 5000);
    }

    private static RestTemplate createDefaultRestTemplate(int connectTimeoutMs, int readTimeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        return new RestTemplate(factory);
    }

    private HttpHeaders createInternalHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (internalSecret != null && !internalSecret.isBlank()) {
            headers.set("X-Internal-Service-Key", internalSecret);
        }
        return headers;
    }

    /**
     * Proxy surplus prediction to separate AI service on :8083
     */
    public PredictionResponseDTO predictSurplus(PredictionRequestDTO request) {
        String url = aiServiceUrl + "/internal/ai/predict-surplus";
        try {
            HttpEntity<PredictionRequestDTO> entity = new HttpEntity<>(request, createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            Map<?, ?> body = response.getBody();
            if (body != null) {
                PredictionResponseDTO dto = new PredictionResponseDTO();
                if (body.get("predictedLeftoverQuantityKg") instanceof Number num) {
                    dto.setPredictedLeftoverQuantityKg(num.doubleValue());
                }
                if (body.get("wasteRiskScore") instanceof Number num) {
                    dto.setWasteRiskScore(num.doubleValue());
                }
                if (body.get("confidenceScore") instanceof Number num) {
                    dto.setConfidenceScore(num.doubleValue());
                }
                dto.setRecommendation((String) body.get("recommendation"));
                dto.setModelVersion((String) body.get("modelVersion"));
                dto.setModelStatus(body.get("modelStatus") != null ? String.valueOf(body.get("modelStatus")) : "DEMO_BOOTSTRAP");
                dto.setModelSource(body.get("modelSource") != null ? String.valueOf(body.get("modelSource")) : "SYNTHETIC_DEMO_DATA");
                dto.setFallbackUsed(body.get("fallbackUsed") instanceof Boolean fb ? fb : false);
                dto.setConfidenceAvailable(body.get("confidenceAvailable") instanceof Boolean ca ? ca : (dto.getConfidenceScore() != null));
                dto.setPredictedAt(java.time.LocalDateTime.now());

                // Map metrics if present
                if (body.get("modelMetrics") instanceof Map<?, ?> m) {
                    ModelMetricsDTO metrics = mapMetrics(m);
                    dto.setModelMetrics(metrics);
                }
                return dto;
            }
        } catch (Exception e) {
            log.warn("AI Service prediction call failed ({}): {}. Falling back to local engine.", url, e.getMessage());
        }
        return null;
    }

    /**
     * Proxy model metrics retrieval to AI service
     */
    public ModelMetricsDTO getMetrics() {
        String url = aiServiceUrl + "/internal/ai/metrics";
        try {
            HttpEntity<Void> entity = new HttpEntity<>(createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            if (response.getBody() != null) {
                return mapMetrics(response.getBody());
            }
        } catch (Exception e) {
            log.warn("Could not fetch metrics from AI Service: {}. Falling back.", e.getMessage());
        }
        return null;
    }

    /**
     * Proxy NGO recommendations to AI service
     */
    @SuppressWarnings("unchecked")
    public List<NgoRecommendationDTO> recommendNgos(RecommendationRequestDTO request, List<Ngo> candidateNgos) {
        String url = aiServiceUrl + "/internal/ai/recommend-ngos";
        try {
            List<Map<String, Object>> candidates = new ArrayList<>();
            if (candidateNgos != null) {
                for (Ngo ngo : candidateNgos) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("ngoId", ngo.getId());
                    map.put("ngoName", ngo.getNgoName());
                    map.put("address", ngo.getAddress());
                    map.put("phone", ngo.getPhone());
                    map.put("latitude", ngo.getLatitude());
                    map.put("longitude", ngo.getLongitude());
                    map.put("capacityKg", ngo.getCapacityKg());
                    map.put("acceptedFoodTypes", ngo.getAcceptedFoodTypes());
                    map.put("verificationStatus", ngo.getVerificationStatus() != null ? ngo.getVerificationStatus() : "VERIFIED");
                    map.put("active", true);
                    candidates.add(map);
                }
            }

            Map<String, Object> reqBody = new HashMap<>();
            reqBody.put("donorLatitude", request != null ? request.getLatitude() : null);
            reqBody.put("donorLongitude", request != null ? request.getLongitude() : null);
            reqBody.put("quantityKg", request != null ? request.getQuantityKg() : null);
            reqBody.put("foodCategory", request != null ? request.getCategory() : null);
            reqBody.put("candidateNgos", candidates);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(reqBody, createInternalHeaders());
            ResponseEntity<List> response = restTemplate.exchange(url, HttpMethod.POST, entity, List.class);

            List<?> list = response.getBody();
            if (list != null) {
                List<NgoRecommendationDTO> result = new ArrayList<>();
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) {
                        NgoRecommendationDTO dto = new NgoRecommendationDTO();
                        if (m.get("ngoId") instanceof Number num) dto.setNgoId(num.longValue());
                        dto.setNgoName((String) m.get("ngoName"));
                        dto.setAddress((String) m.get("address"));
                        dto.setPhone((String) m.get("phone"));
                        if (m.get("capacityKg") instanceof Number num) dto.setCapacityKg(num.intValue());
                        if (m.get("distanceKm") instanceof Number num) dto.setDistanceKm(num.doubleValue());
                        if (m.get("matchScore") instanceof Number num) dto.setMatchScore(num.doubleValue());
                        dto.setMatchReason((String) m.get("matchReason"));
                        if (m.get("preferredCategories") instanceof List<?> prefs) {
                            dto.setPreferredCategories((List<String>) prefs);
                        }
                        result.add(dto);
                    }
                }
                return result;
            }
        } catch (Exception e) {
            log.warn("Could not fetch recommendations from AI Service: {}. Falling back.", e.getMessage());
        }
        return null;
    }

    /**
     * Proxy Chatbot response to AI service
     */
    public String generateChatbotResponse(String prompt, Long userId, String role) {
        String url = aiServiceUrl + "/internal/ai/chat";
        try {
            Map<String, Object> reqBody = Map.of(
                    "prompt", prompt != null ? prompt : "",
                    "userId", userId != null ? userId : 0L,
                    "role", role != null ? role : "USER"
            );
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(reqBody, createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            Map<?, ?> body = response.getBody();
            if (body != null && body.get("reply") != null) {
                return (String) body.get("reply");
            }
        } catch (Exception e) {
            log.warn("Could not generate chat response from AI Service: {}. Falling back.", e.getMessage());
        }
        return null;
    }

    /**
     * Proxy AI Analytics & Transparency metadata to AI service
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> getAiAnalytics() {
        String url = aiServiceUrl + "/internal/ai/analytics";
        try {
            HttpEntity<Void> entity = new HttpEntity<>(createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);
            if (response.getBody() != null) {
                return (Map<String, Object>) response.getBody();
            }
        } catch (Exception e) {
            log.warn("Could not fetch AI analytics from AI Service: {}. Falling back.", e.getMessage());
        }
        return null;
    }

    /**
     * Proxy record completed donation outcome to AI service for persistent learning
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> recordOutcome(Map<String, Object> payload) {
        String url = aiServiceUrl + "/internal/ai/record-outcome";
        try {
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(payload, createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            if (response.getBody() != null) {
                return (Map<String, Object>) response.getBody();
            }
        } catch (Exception e) {
            log.warn("Could not record outcome to AI Service ({}): {}", url, e.getMessage());
        }
        return null;
    }

    /**
     * Proxy retrain command to AI service
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> retrainModel() {
        String url = aiServiceUrl + "/internal/ai/retrain";
        try {
            HttpEntity<Void> entity = new HttpEntity<>(createInternalHeaders());
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
            if (response.getBody() != null) {
                return (Map<String, Object>) response.getBody();
            }
        } catch (Exception e) {
            log.warn("Could not trigger retraining in AI Service: {}", e.getMessage());
            return Map.of("success", false, "message", "AI Service unreachable: " + e.getMessage());
        }
        return Map.of("success", false, "message", "No response from AI Service");
    }

    @SuppressWarnings("unchecked")
    private ModelMetricsDTO mapMetrics(Map<?, ?> m) {
        ModelMetricsDTO dto = new ModelMetricsDTO();
        dto.setModelVersion((String) m.get("modelVersion"));
        if (m.get("rSquared") instanceof Number num) dto.setRSquared(num.doubleValue());
        else if (m.get("rsquared") instanceof Number num) dto.setRSquared(num.doubleValue());
        if (m.get("maeKg") instanceof Number num) dto.setMaeKg(num.doubleValue());
        if (m.get("rmseKg") instanceof Number num) dto.setRmseKg(num.doubleValue());
        if (m.get("trainingSampleSize") instanceof Number num) dto.setTrainingSampleSize(num.intValue());
        dto.setTrainedAt(java.time.LocalDateTime.now());
        if (m.get("featuresUsed") instanceof List<?> list) {
            dto.setFeaturesUsed((List<String>) list);
        }
        if (m.get("featureCoefficients") instanceof Map<?, ?> weights) {
            Map<String, Double> wMap = new HashMap<>();
            weights.forEach((k, v) -> {
                if (v instanceof Number num) wMap.put(String.valueOf(k), num.doubleValue());
            });
            dto.setFeatureCoefficients(wMap);
        }
        return dto;
    }
}
