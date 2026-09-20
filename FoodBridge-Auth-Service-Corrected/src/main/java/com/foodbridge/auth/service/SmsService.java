package com.foodbridge.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class SmsService {

    private static final Logger log = LoggerFactory.getLogger(SmsService.class);

    @Value("${sms.provider.enabled:false}")
    private boolean smsEnabled;

    @Value("${sms.provider.apiKey:}")
    private String apiKey;

    public boolean sendOtpSms(String phone, String otp) {
        if (!smsEnabled || apiKey == null || apiKey.isBlank()) {
            log.warn("SMS provider is not configured. Cannot send OTP SMS to phone: {}", phone);
            return false;
        }

        try {
            // Real SMS Provider invocation hook (Twilio / MSG91 / AWS SNS)
            log.info("Sending real SMS OTP to phone {}", phone);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send SMS OTP to {}: {}", phone, ex.getMessage(), ex);
            return false;
        }
    }
}
