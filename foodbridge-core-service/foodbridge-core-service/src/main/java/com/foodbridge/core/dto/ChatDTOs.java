package com.foodbridge.core.dto;

public class ChatDTOs {

    public static class ChatRequestDTO {
        private String message;

        public ChatRequestDTO() {
        }

        public ChatRequestDTO(String message) {
            this.message = message;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }

    public static class ChatMessageDTO {
        private Long id;
        private String sender;
        private String text;
        private String timestamp;

        public ChatMessageDTO() {
        }

        public ChatMessageDTO(Long id, String sender, String text, String timestamp) {
            this.id = id;
            this.sender = sender;
            this.text = text;
            this.timestamp = timestamp;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getSender() {
            return sender;
        }

        public void setSender(String sender) {
            this.sender = sender;
        }

        public String getText() {
            return text;
        }

        public void setText(String text) {
            this.text = text;
        }

        public String getTimestamp() {
            return timestamp;
        }

        public void setTimestamp(String timestamp) {
            this.timestamp = timestamp;
        }

        public static Builder builder() {
            return new Builder();
        }

        public static class Builder {
            private Long id;
            private String sender;
            private String text;
            private String timestamp;

            public Builder id(Long id) {
                this.id = id;
                return this;
            }

            public Builder sender(String sender) {
                this.sender = sender;
                return this;
            }

            public Builder text(String text) {
                this.text = text;
                return this;
            }

            public Builder timestamp(String timestamp) {
                this.timestamp = timestamp;
                return this;
            }

            public ChatMessageDTO build() {
                return new ChatMessageDTO(id, sender, text, timestamp);
            }
        }
    }
}
