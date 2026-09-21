package com.foodbridge.ai.controller;

import com.foodbridge.ai.dto.AiChatDTOs.ChatRequest;
import com.foodbridge.ai.dto.AiChatDTOs.ChatResponse;
import com.foodbridge.ai.service.ChatbotService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/ai")
public class AiChatController {

    private final ChatbotService chatbotService;

    public AiChatController(ChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatRequest request) {
        ChatResponse response = chatbotService.generateResponse(request);
        return ResponseEntity.ok(response);
    }
}
