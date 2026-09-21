package com.foodbridge.ai.dto;

public class AiChatDTOs {

    public static class ChatRequest {
        private String prompt;
        private Long userId;
        private String role;

        public ChatRequest() {}

        public ChatRequest(String prompt, Long userId, String role) {
            this.prompt = prompt;
            this.userId = userId;
            this.role = role;
        }

        public String getPrompt() { return prompt; }
        public void setPrompt(String prompt) { this.prompt = prompt; }

        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }

        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
    }

    public static class ChatResponse {
        private String reply;
        private String modelUsed;
        private boolean fallbackUsed;
        private String safetyDisclaimer;

        public ChatResponse() {}

        public ChatResponse(String reply, String modelUsed, boolean fallbackUsed, String safetyDisclaimer) {
            this.reply = reply;
            this.modelUsed = modelUsed;
            this.fallbackUsed = fallbackUsed;
            this.safetyDisclaimer = safetyDisclaimer;
        }

        public String getReply() { return reply; }
        public void setReply(String reply) { this.reply = reply; }

        public String getModelUsed() { return modelUsed; }
        public void setModelUsed(String modelUsed) { this.modelUsed = modelUsed; }

        public boolean isFallbackUsed() { return fallbackUsed; }
        public void setFallbackUsed(boolean fallbackUsed) { this.fallbackUsed = fallbackUsed; }

        public String getSafetyDisclaimer() { return safetyDisclaimer; }
        public void setSafetyDisclaimer(String safetyDisclaimer) { this.safetyDisclaimer = safetyDisclaimer; }
    }
}
