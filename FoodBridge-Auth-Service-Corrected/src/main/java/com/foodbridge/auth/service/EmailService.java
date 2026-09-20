package com.foodbridge.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:food.bridge.aii@gmail.com}")
    private String fromEmail;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean sendOtpEmail(String email, String otp) {
        if (email == null || email.isBlank()) {
            log.warn("Target email address is missing");
            return false;
        }

        if (mailSender == null) {
            log.warn("JavaMailSender is not configured. Cannot send OTP email to {}", email);
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail != null && !fromEmail.isBlank() ? fromEmail : "food.bridge.aii@gmail.com");
            message.setTo(email.trim());
            message.setSubject("FoodBridge Password Reset Security OTP");
            message.setText(
                    "Hello,\n\n" +
                    "Your FoodBridge account recovery OTP code is:\n\n" +
                    "   " + otp + "\n\n" +
                    "This OTP is valid for 5 minutes.\n" +
                    "For security purposes, do NOT share this code with anyone.\n\n" +
                    "If you did not request a password reset, please ignore this email or contact FoodBridge Security.\n\n" +
                    "Regards,\n" +
                    "FoodBridge Security Team"
            );

            mailSender.send(message);
            log.info("Successfully sent OTP email to {}", email);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send OTP email to {}: {}", email, ex.getMessage(), ex);
            return false;
        }
    }
}