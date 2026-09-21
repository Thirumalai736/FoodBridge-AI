package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiChatDTOs.ChatRequest;
import com.foodbridge.ai.dto.AiChatDTOs.ChatResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class ChatbotService {

    private static final Logger log = LoggerFactory.getLogger(ChatbotService.class);

    public static final String SAFETY_DISCLAIMER =
            "Disclaimer: AI recommendations cannot certify food safety. Always inspect smell, visual state, temperature, and follow food safety regulations.";

    private final String geminiApiKey;
    private final String geminiApiUrl;
    private final RestTemplate restTemplate;

    public ChatbotService(
            @Value("${gemini.api.key:}") String geminiApiKey,
            @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent}") String geminiApiUrl,
            @Value("${gemini.api.timeout-ms:5000}") int timeoutMs) {
        this.geminiApiKey = geminiApiKey;
        this.geminiApiUrl = geminiApiUrl;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(timeoutMs);
        factory.setReadTimeout(timeoutMs);
        this.restTemplate = new RestTemplate(factory);
    }

    public ChatResponse generateResponse(ChatRequest request) {
        String prompt = request != null && request.getPrompt() != null ? request.getPrompt().trim() : "";

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                String url = geminiApiUrl + "?key=" + geminiApiKey;

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.APPLICATION_JSON);

                String systemInstruction = "You are FoodBridge AI Logistics Assistant, an expert in food redistribution, cold chain logistics, and donor-NGO matching. "
                        + "IMPORTANT: Never certify or declare food safe to consume based purely on text or photos. Always remind users to follow strict temperature controls and sensory checks. "
                        + "User inquiry: " + prompt;

                Map<String, Object> body = Map.of(
                        "contents", List.of(
                                Map.of("parts", List.of(Map.of("text", systemInstruction)))
                        )
                );

                HttpEntity<Map<String, Object>> httpEntity = new HttpEntity<>(body, headers);
                ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, httpEntity, Map.class);

                if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                    List<?> candidates = (List<?>) response.getBody().get("candidates");
                    if (candidates != null && !candidates.isEmpty()) {
                        Map<?, ?> first = (Map<?, ?>) candidates.get(0);
                        Map<?, ?> content = (Map<?, ?>) first.get("content");
                        List<?> parts = (List<?>) content.get("parts");
                        if (parts != null && !parts.isEmpty()) {
                            Map<?, ?> part = (Map<?, ?>) parts.get(0);
                            String text = (String) part.get("text");
                            return new ChatResponse(text, "GEMINI_1_5_FLASH", false, SAFETY_DISCLAIMER);
                        }
                    }
                }
            } catch (Exception e) {
                log.warn("Gemini API call failed or timed out: {}. Using rule-based fallback.", e.getMessage());
            }
        }

        // Rule-based fallback
        String fallbackReply = getFallbackReply(prompt);
        return new ChatResponse(fallbackReply, "RULE_BASED_LOGISTICS_FALLBACK", true, SAFETY_DISCLAIMER);
    }

    private String getFallbackReply(String prompt) {
        String p = prompt.toLowerCase();
        if (p.contains("donate") || p.contains("post") || p.contains("surplus")) {
            return "To donate surplus food, open your Donor Dashboard and click 'Register Surplus Food Lot'. Enter the food category, prepared time, and storage conditions. Our ML engine will forecast surplus quantities and recommend nearby verified NGOs!";
        } else if (p.contains("claim") || p.contains("ngo")) {
            return "Verified NGOs can browse available food donations on their dashboard and claim them with an estimated pickup time. Unverified NGOs must complete administrative verification first.";
        } else if (p.contains("volunteer") || p.contains("courier") || p.contains("deliver")) {
            return "Volunteers can view nearby donation dispatch runs in the Volunteer Portal. When a run is assigned, review the pickup location and accept to start transit.";
        } else if (p.contains("safety") || p.contains("spoil") || p.contains("fresh")) {
            return "Food safety is our highest priority! Always check that hot food is kept above 60°C and chilled items below 4°C. Perishable prepared food should not be distributed if held in the ambient danger zone for over 4 hours. " + SAFETY_DISCLAIMER;
        }
        return "Hello! I am your FoodBridge AI Logistics Assistant. How can I assist you with surplus food redistribution, quality verification, or NGO dispatch today?";
    }
}
