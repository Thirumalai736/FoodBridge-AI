package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "chat_messages")
public class ChatMessage {

    @Id
    private Long id;

    private Long userId;
    private String senderRole;
    private String senderName;

    private String message;
    private String botResponse;


    private String intentCategory;
    private LocalDateTime timestamp;

    public ChatMessage() {
    }

    public ChatMessage(Long id, Long userId, String senderRole, String senderName, String message, String botResponse, String intentCategory, LocalDateTime timestamp) {
        this.id = id;
        this.userId = userId;
        this.senderRole = senderRole;
        this.senderName = senderName;
        this.message = message;
        this.botResponse = botResponse;
        this.intentCategory = intentCategory;
        this.timestamp = timestamp;
    }

    protected void onCreate() {
        if (timestamp == null) {
            timestamp = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getSenderRole() {
        return senderRole;
    }

    public void setSenderRole(String senderRole) {
        this.senderRole = senderRole;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getBotResponse() {
        return botResponse;
    }

    public void setBotResponse(String botResponse) {
        this.botResponse = botResponse;
    }

    public String getIntentCategory() {
        return intentCategory;
    }

    public void setIntentCategory(String intentCategory) {
        this.intentCategory = intentCategory;
    }

    public LocalDateTime getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(LocalDateTime timestamp) {
        this.timestamp = timestamp;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long userId;
        private String senderRole;
        private String senderName;
        private String message;
        private String botResponse;
        private String intentCategory;
        private LocalDateTime timestamp;

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder userId(Long userId) {
            this.userId = userId;
            return this;
        }

        public Builder senderRole(String senderRole) {
            this.senderRole = senderRole;
            return this;
        }

        public Builder senderName(String senderName) {
            this.senderName = senderName;
            return this;
        }

        public Builder message(String message) {
            this.message = message;
            return this;
        }

        public Builder botResponse(String botResponse) {
            this.botResponse = botResponse;
            return this;
        }

        public Builder intentCategory(String intentCategory) {
            this.intentCategory = intentCategory;
            return this;
        }

        public Builder timestamp(LocalDateTime timestamp) {
            this.timestamp = timestamp;
            return this;
        }

        public ChatMessage build() {
            return new ChatMessage(id, userId, senderRole, senderName, message, botResponse, intentCategory, timestamp);
        }
    }
}
