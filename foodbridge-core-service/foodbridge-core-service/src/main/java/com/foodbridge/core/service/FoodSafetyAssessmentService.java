package com.foodbridge.core.service;

import com.foodbridge.core.dto.FoodSafetyDTOs.FoodSafetyAssessmentRequest;
import com.foodbridge.core.dto.FoodSafetyDTOs.FoodSafetyAssessmentResponse;
import com.foodbridge.core.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class FoodSafetyAssessmentService {

    private static final Logger log = LoggerFactory.getLogger(FoodSafetyAssessmentService.class);
    public static final String ASSESSMENT_TYPE_RULE_BASED = "RULE_BASED_SAFETY_ENGINE";

    public FoodSafetyAssessmentResponse assessSafety(FoodSafetyAssessmentRequest request) {
        if (request == null) {
            throw new BadRequestException("Validation failed: Request body cannot be empty.");
        }

        String foodName = request.getFoodName();
        if (foodName == null || foodName.trim().isEmpty()) {
            throw new BadRequestException("Validation failed: Food name is required for safety assessment.");
        }

        String category = request.getCategory();
        if (category == null || category.trim().isEmpty()) {
            throw new BadRequestException("Validation failed: Category is required for safety assessment.");
        }

        String storageCondition = request.getStorageCondition();
        if (storageCondition == null || storageCondition.trim().isEmpty()) {
            throw new BadRequestException("Validation failed: Storage condition is required for safety assessment.");
        }

        LocalDateTime prepDateTime = resolvePreparationDateTime(request);
        if (prepDateTime == null) {
            throw new BadRequestException("Validation failed: Valid preparation time or date is required for safety assessment.");
        }

        LocalDateTime now = LocalDateTime.now();
        double elapsedHours = 0.0;
        if (prepDateTime.isBefore(now)) {
            elapsedHours = Duration.between(prepDateTime, now).toMinutes() / 60.0;
        }

        double baseSafeHours = calculateBaseShelfLifeHours(category, storageCondition);
        double safeWindowHours = Math.max(0.0, Math.round((baseSafeHours - elapsedHours) * 10.0) / 10.0);

        double freshnessRatio = baseSafeHours > 0 ? (safeWindowHours / baseSafeHours) : 0.0;
        double freshnessScore = Math.max(0.0, Math.min(100.0, Math.round(freshnessRatio * 100.0)));

        LocalDateTime safeUntil = prepDateTime.plusMinutes((long) (baseSafeHours * 60));
        String estimatedSafeUntil = safeUntil.atZone(ZoneId.systemDefault()).toInstant().toString();

        String safetyStatus;
        String recommendation;
        List<String> reasons = new ArrayList<>();

        String cleanStorage = storageCondition.trim().toUpperCase(Locale.ROOT);
        String readableStorage = cleanStorage.replace("_", " ").toLowerCase(Locale.ROOT);

        if (safeWindowHours <= 0.0 || elapsedHours >= baseSafeHours) {
            safetyStatus = "UNSAFE";
            freshnessScore = Math.min(freshnessScore, 10.0);
            recommendation = "Food has exceeded safe consumption shelf life. High spoilage risk; do not distribute.";
            reasons.add(String.format(Locale.ROOT, "Elapsed time (%.1f hrs) exceeds maximum safe window (%.1f hrs)", elapsedHours, baseSafeHours));
        } else if (safeWindowHours <= 2.0 || freshnessScore < 40.0) {
            safetyStatus = "REVIEW_REQUIRED";
            recommendation = String.format(Locale.ROOT, "Expedite urgent pickup and delivery within %.1f hours. Maintain strict %s storage.", safeWindowHours, readableStorage);
            reasons.add(String.format(Locale.ROOT, "Safe window is expiring soon (%.1f hrs remaining)", safeWindowHours));
            reasons.add("Requires priority routing to avoid danger zone temperature abuse.");
        } else {
            safetyStatus = "SAFE";
            recommendation = String.format(Locale.ROOT, "Food is within safe consumption parameters. Store under %s conditions until pickup.", readableStorage);
            reasons.add(String.format(Locale.ROOT, "Prepared within safe threshold with %.1f hrs remaining.", safeWindowHours));
        }

        if (cleanStorage.contains("ROOM") || cleanStorage.contains("AMBIENT")) {
            reasons.add("Ambient temperature storage: vulnerable to danger-zone (5°C-60°C) microbial growth if held > 4 hrs.");
        } else if (cleanStorage.contains("REFRIGERAT") || cleanStorage.contains("COLD") || cleanStorage.contains("CHILL")) {
            reasons.add("Chilled temperature storage compliant: maintain internal temperature below 4°C.");
        } else if (cleanStorage.contains("HOT") || cleanStorage.contains("WARM")) {
            reasons.add("Hot holding verified: maintain food internal temperature above 60°C.");
        } else if (cleanStorage.contains("FROZ")) {
            reasons.add("Frozen state verified: maintain deep freeze (-18°C) until thawing for distribution.");
        }

        return new FoodSafetyAssessmentResponse(
                safetyStatus,
                freshnessScore,
                null, // confidenceScore is null for rule-based engine (no fabricated confidence)
                safeWindowHours,
                estimatedSafeUntil,
                recommendation,
                ASSESSMENT_TYPE_RULE_BASED,
                null, // modelVersion is null for rule-based safety engine
                reasons
        );
    }

    private double calculateBaseShelfLifeHours(String category, String storageCondition) {
        String cat = category != null ? category.trim().toUpperCase(Locale.ROOT) : "";
        String storage = storageCondition != null ? storageCondition.trim().toUpperCase(Locale.ROOT) : "";

        boolean isRefrigerated = storage.contains("REFRIGERAT") || storage.contains("COLD") || storage.contains("CHILL");
        boolean isFrozen = storage.contains("FROZ");
        boolean isHot = storage.contains("HOT") || storage.contains("WARM");

        if (cat.contains("NON_VEG") || cat.contains("MEAT") || cat.contains("SEAFOOD") || cat.contains("CHICKEN")) {
            if (isFrozen) return 48.0;
            if (isRefrigerated) return 18.0;
            if (isHot) return 4.0;
            return 3.0;
        }

        if (cat.contains("COOKED") || cat.contains("MEAL") || cat.contains("BUFFET") || cat.contains("VEG")) {
            if (isFrozen) return 72.0;
            if (isRefrigerated) return 24.0;
            if (isHot) return 4.0;
            return 4.0;
        }

        if (cat.contains("BAKERY") || cat.contains("BREAD") || cat.contains("SNACK")) {
            if (isFrozen) return 72.0;
            if (isRefrigerated) return 48.0;
            return 24.0;
        }

        if (cat.contains("GROCERIES") || cat.contains("PACKAGED") || cat.contains("DRY") || cat.contains("CANNED")) {
            if (isFrozen) return 168.0;
            if (isRefrigerated) return 72.0;
            return 48.0;
        }

        // Default baseline
        if (isFrozen) return 72.0;
        if (isRefrigerated) return 24.0;
        if (isHot) return 4.0;
        return 4.0;
    }

    private LocalDateTime resolvePreparationDateTime(FoodSafetyAssessmentRequest request) {
        String prepTimeStr = request.getPreparedTime();
        if (prepTimeStr != null && !prepTimeStr.trim().isEmpty()) {
            LocalDateTime parsed = tryParseDateTime(prepTimeStr.trim());
            if (parsed != null) return parsed;
        }

        String datePart = request.getPreparationDate();
        String timePart = request.getPreparationTime();
        if (datePart != null && !datePart.trim().isEmpty()) {
            String combined = datePart.trim() + "T" + (timePart != null && !timePart.trim().isEmpty() ? timePart.trim() : "00:00");
            return tryParseDateTime(combined);
        }

        return null;
    }

    private LocalDateTime tryParseDateTime(String str) {
        if (str == null || str.isEmpty()) return null;
        try {
            if (str.length() == 10 && str.matches("^\\d{4}-\\d{2}-\\d{2}$")) {
                return LocalDateTime.parse(str + "T00:00:00");
            }
            if (str.length() == 16 && str.matches("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$")) {
                return LocalDateTime.parse(str + ":00");
            }
            if (str.endsWith("Z") || str.contains("+")) {
                return java.time.OffsetDateTime.parse(str).toLocalDateTime();
            }
            return LocalDateTime.parse(str, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
        } catch (DateTimeParseException e) {
            log.debug("Could not parse datetime string '{}': {}", str, e.getMessage());
            return null;
        }
    }
}
