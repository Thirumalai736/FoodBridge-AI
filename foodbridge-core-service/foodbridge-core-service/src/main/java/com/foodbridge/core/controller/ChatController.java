package com.foodbridge.core.controller;

import com.foodbridge.core.dto.ChatDTOs.*;
import com.foodbridge.core.entity.ChatMessage;
import com.foodbridge.core.repository.ChatMessageRepository;
import com.foodbridge.core.service.AiIntegrationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final Logger log = LoggerFactory.getLogger(ChatController.class);

    private final ChatMessageRepository chatRepository;
    private final AiIntegrationService aiService;

    public ChatController(ChatMessageRepository chatRepository, AiIntegrationService aiService) {
        this.chatRepository = chatRepository;
        this.aiService = aiService;
    }

    private Long getAuthUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Number num) {
                return num.longValue();
            }
        } catch (Exception e) {
            log.debug("Could not resolve auth user ID: {}", e.getMessage());
        }
        return null;
    }

    private boolean isAdmin() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getAuthorities() != null) {
                return auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
            }
        } catch (Exception e) {
            log.debug("Could not check admin authority: {}", e.getMessage());
        }
        return false;
    }

    @GetMapping("/history/{userId}")
    public ResponseEntity<?> getHistory(@PathVariable Long userId) {
        Long authUserId = getAuthUserId();
        if (authUserId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!authUserId.equals(userId) && !isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot access another user's chat history"));
        }
        List<ChatMessageDTO> list = chatRepository.findByUserIdOrderByTimestampAsc(userId).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @PostMapping("/message")
    public ResponseEntity<?> sendMessage(@RequestBody Map<String, Object> body) {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        String messageStr = body.get("message") != null ? body.get("message").toString() : "";

        String replyText = aiService.generateChatbotResponse(messageStr);

        ChatMessage chatMsg = ChatMessage.builder()
                .id(com.foodbridge.core.util.IdGenerator.nextId())
                .userId(userId)
                .senderRole("USER")
                .senderName("User")
                .message(messageStr)
                .botResponse(replyText)
                .intentCategory("GENERAL")
                .timestamp(LocalDateTime.now())
                .build();
        ChatMessage saved = chatRepository.save(chatMsg);

        ChatMessageDTO userDTO = ChatMessageDTO.builder()
                .id(saved.getId())
                .sender("user")
                .text(messageStr)
                .timestamp(saved.getTimestamp().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .build();

        ChatMessageDTO botDTO = ChatMessageDTO.builder()
                .id(saved.getId() + 10000)
                .sender("bot")
                .text(replyText)
                .timestamp(saved.getTimestamp().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .build();

        return ResponseEntity.ok(Map.of("userMessage", userDTO, "botResponse", botDTO));
    }

    private ChatMessageDTO mapToDTO(ChatMessage m) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        return ChatMessageDTO.builder()
                .id(m.getId())
                .sender(m.getSenderRole() != null ? m.getSenderRole().toLowerCase() : "user")
                .text(m.getMessage())
                .timestamp(m.getTimestamp() != null ? m.getTimestamp().format(formatter) : null)
                .build();
    }
}
