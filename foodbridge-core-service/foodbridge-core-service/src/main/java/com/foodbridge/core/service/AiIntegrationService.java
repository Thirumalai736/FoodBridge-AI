package com.foodbridge.core.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class AiIntegrationService {

    private static final Logger log = LoggerFactory.getLogger(AiIntegrationService.class);

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent}")
    private String geminiApiUrl;

    private final RestTemplate restTemplate;
    private final com.foodbridge.core.client.AiServiceClient aiServiceClient;

    public AiIntegrationService() {
        this(null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public AiIntegrationService(@org.springframework.beans.factory.annotation.Autowired(required = false) com.foodbridge.core.client.AiServiceClient aiServiceClient) {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
        this.aiServiceClient = aiServiceClient;
    }

    public Map<String, Object> predictSurplusAndFreshness(String foodName, Double quantityKg, String category, String preparedTime) {
        int freshnessScore = 95;
        int shelfLifeHours = 8;
        if (category != null && category.toLowerCase().contains("bakery")) {
            shelfLifeHours = 24;
            freshnessScore = 98;
        } else if (category != null && category.toLowerCase().contains("raw")) {
            shelfLifeHours = 12;
            freshnessScore = 92;
        }

        int estimatedServings = quantityKg != null ? (int) Math.round(quantityKg * 2.5) : 0;
        double co2Savings = quantityKg != null ? Math.round(quantityKg * 2.5 * 100.0) / 100.0 : 0.0;

        Map<String, Object> result = new HashMap<>();
        result.put("freshnessScore", freshnessScore);
        result.put("shelfLifeHours", shelfLifeHours);
        result.put("estimatedServings", estimatedServings);
        result.put("co2SavingsKg", co2Savings);
        result.put("safetyCategory", freshnessScore > 85 ? "SAFE_CONSUMPTION" : "REQUIRES_IMMEDIATE_DISPATCH");
        result.put("confidence", 0.96);
        result.put("isHeuristicEstimate", true);
        result.put("calculationModel", "RULE_BASED_SAFETY_HEURISTICS");

        return result;
    }

    @SuppressWarnings("unchecked")
    public String generateChatbotResponse(String prompt) {
        // Delegate to separate AI Service (:8083) if available
        if (aiServiceClient != null) {
            try {
                String aiReply = aiServiceClient.generateChatbotResponse(prompt, null, "USER");
                if (aiReply != null && !aiReply.isBlank()) {
                    return aiReply;
                }
            } catch (Exception e) {
                log.warn("AI Service chatbot delegation failed: {}. Falling back.", e.getMessage());
            }
        }
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String url = geminiApiUrl + "?key=" + geminiApiKey;

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                Map<String, Object> body = Map.of(
                        "contents", List.of(
                                Map.of("parts", List.of(Map.of("text", "You are FoodBridge AI Assistant, an expert AI in food redistribution, food safety, and volunteer logistics. " + prompt)))
                        )
                );

                HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
                ResponseEntity<Map<String, Object>> response = restTemplate.exchange(url, HttpMethod.POST, request, (Class<Map<String, Object>>)(Class<?>)Map.class);

                if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                    List<?> candidates = (List<?>) response.getBody().get("candidates");
                    if (candidates != null && !candidates.isEmpty()) {
                        Map<?, ?> first = (Map<?, ?>) candidates.get(0);
                        Map<?, ?> content = (Map<?, ?>) first.get("content");
                        List<?> parts = (List<?>) content.get("parts");
                        if (parts != null && !parts.isEmpty()) {
                            Map<?, ?> part = (Map<?, ?>) parts.get(0);
                            return (String) part.get("text");
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("Gemini API call failed, engaging rule-based fallback assistance: {}", e.getMessage());
            }
        }

        if (prompt != null && (prompt.toLowerCase().contains("donate") || prompt.toLowerCase().contains("food"))) {
            return "To donate surplus food, navigate to the Donor Dashboard and click 'Post Surplus Batch'. Enter the food details, quantity, and prepared time. Food safety is screened using deterministic rules and must be confirmed through human inspection. Verified nearby NGOs will then be matched for pickup.";
        } else if (prompt != null && (prompt.toLowerCase().contains("volunteer") || prompt.toLowerCase().contains("deliver"))) {
            return "Volunteers are automatically assigned pickup tasks based on real-time location proximity. When an assignment arrives, you will have 100 seconds to accept the delivery corridor.";
        }
        return "Hello! I am your FoodBridge AI Logistics Assistant. How can I assist you with surplus food redistribution, quality verification, or NGO dispatch today?";
    }
}
