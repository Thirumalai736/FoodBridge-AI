package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiChatDTOs.ChatRequest;
import com.foodbridge.ai.dto.AiChatDTOs.ChatResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ChatbotServiceTest {

    @Test
    @DisplayName("Chatbot returns safe logistics fallback with food safety disclaimer when API key absent")
    void testChatFallback() {
        ChatbotService service = new ChatbotService("", "http://invalid-url", 2000);

        ChatRequest req = new ChatRequest("How do I donate food safely?", 1L, "DONOR");
        ChatResponse res = service.generateResponse(req);

        assertNotNull(res);
        assertTrue(res.isFallbackUsed());
        assertEquals("RULE_BASED_LOGISTICS_FALLBACK", res.getModelUsed());
        assertNotNull(res.getSafetyDisclaimer());
        assertTrue(res.getSafetyDisclaimer().contains("cannot certify food safety"));
        assertTrue(res.getReply().contains("Donor Dashboard") || res.getReply().contains("safety"));
    }
}
