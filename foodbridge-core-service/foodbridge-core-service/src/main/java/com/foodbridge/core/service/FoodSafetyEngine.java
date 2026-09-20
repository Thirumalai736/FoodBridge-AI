package com.foodbridge.core.service;

import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Component
public class FoodSafetyEngine {

    public static final String STATUS_SAFE = "SAFE";
    public static final String STATUS_REQUIRES_REVIEW = "REQUIRES_REVIEW";
    public static final String STATUS_UNSAFE = "UNSAFE";
    public static final String ASSESSMENT_TYPE = "RULE_BASED_SAFETY_ASSESSMENT";

    public static class SafetyAssessmentResult {
        private final int score;
        private final String status;
        private final List<String> reasons;
        private final boolean criticalFailure;
        private final String assessmentType = ASSESSMENT_TYPE;

        public SafetyAssessmentResult(int score, String status, List<String> reasons, boolean criticalFailure) {
            this.score = score;
            this.status = status;
            this.reasons = reasons != null ? Collections.unmodifiableList(reasons) : Collections.emptyList();
            this.criticalFailure = criticalFailure;
        }

        public int getScore() {
            return score;
        }

        public String getStatus() {
            return status;
        }

        public List<String> getReasons() {
            return reasons;
        }

        public boolean isCriticalFailure() {
            return criticalFailure;
        }

        public String getAssessmentType() {
            return assessmentType;
        }
    }

    public SafetyAssessmentResult evaluate(
            String packagingCondition,
            String temperatureCondition,
            String packagingType,
            String foodAppearance,
            String smellCondition,
            Boolean contaminationIndicators,
            LocalDateTime expiryTime) {

        List<String> reasons = new ArrayList<>();
        boolean criticalFailure = false;

        // 1. Critical failure check: Visible Spoilage or Discoloration
        String appearance = foodAppearance != null ? foodAppearance.trim().toUpperCase() : "UNKNOWN";
        if ("SPOILED".equals(appearance) || "MOLDY".equals(appearance) || "DISCOLORED".equals(appearance) || "DECOMPOSED".equals(appearance)) {
            criticalFailure = true;
            reasons.add("Critical: Visible food spoilage, mold, or severe discoloration detected");
        }

        // 2. Critical failure check: Foul/Rotten Smell
        String smell = smellCondition != null ? smellCondition.trim().toUpperCase() : "UNKNOWN";
        if ("FOUL".equals(smell) || "ROTTEN".equals(smell) || "SOUR".equals(smell) || "PUNGENT".equals(smell)) {
            criticalFailure = true;
            reasons.add("Critical: Foul, rancid, or sour odor detected");
        }

        // 3. Critical failure check: Contamination Indicators
        if (Boolean.TRUE.equals(contaminationIndicators)) {
            criticalFailure = true;
            reasons.add("Critical: Foreign contamination, pest evidence, or physical contaminants observed");
        }

        // 4. Critical failure check: Broken or Compromised Packaging
        String pkgCond = packagingCondition != null ? packagingCondition.trim().toUpperCase() : "UNKNOWN";
        if ("BROKEN".equals(pkgCond) || "DAMAGED".equals(pkgCond) || "COMPROMISED".equals(pkgCond) || "TORN".equals(pkgCond)) {
            criticalFailure = true;
            reasons.add("Critical: Food packaging is broken, torn, or severely compromised");
        }

        // 5. Critical failure check: Unsafe Temperature Condition
        String tempCond = temperatureCondition != null ? temperatureCondition.trim().toUpperCase() : "UNKNOWN";
        if ("UNSAFE".equals(tempCond) || "DANGER_ZONE".equals(tempCond) || "SPOILED_TEMP".equals(tempCond)) {
            criticalFailure = true;
            reasons.add("Critical: Food stored or held at unsafe danger-zone temperatures");
        }

        // 6. Critical failure check: Expired food
        if (expiryTime != null && LocalDateTime.now().isAfter(expiryTime)) {
            criticalFailure = true;
            reasons.add("Critical: Food expiration or safe consumption deadline has elapsed");
        }

        // If any critical failure exists, enforce UNSAFE immediately regardless of numerical average
        if (criticalFailure) {
            return new SafetyAssessmentResult(
                    Math.min(30, calculateBaselineScore(pkgCond, tempCond, packagingType, appearance, smell)),
                    STATUS_UNSAFE,
                    reasons,
                    true
            );
        }

        // If no critical failure, calculate point-based score
        int score = 100;

        // Packaging condition deduction
        if ("GOOD".equals(pkgCond)) {
            score -= 5;
            reasons.add("Packaging is intact and in good condition");
        } else if ("EXCELLENT".equals(pkgCond)) {
            reasons.add("Packaging condition is excellent and factory sealed");
        } else if ("FAIR".equals(pkgCond) || "POOR".equals(pkgCond)) {
            score -= 25;
            reasons.add("Minor package wear or non-critical packaging deformation observed");
        } else {
            score -= 10;
            reasons.add("Packaging condition not explicitly verified");
        }

        // Packaging type deduction
        String pkgType = packagingType != null ? packagingType.trim().toUpperCase() : "UNKNOWN";
        if ("SEALED".equals(pkgType) || "PROPER".equals(pkgType) || "AIRTIGHT".equals(pkgType)) {
            reasons.add("Packaging is properly sealed and airtight");
        } else if ("OPEN_CONTAINER".equals(pkgType) || "IMPROPER".equals(pkgType) || "UNSEALED".equals(pkgType)) {
            score -= 20;
            reasons.add("Food container is unsealed or loosely wrapped");
        }

        // Temperature condition deduction
        if ("OPTIMAL".equals(tempCond) || "HOT".equals(tempCond) || "COLD".equals(tempCond)) {
            reasons.add("Thermal storage compliance verified (" + tempCond + ")");
        } else if ("WARM".equals(tempCond) || "AMBIENT".equals(tempCond)) {
            score -= 15;
            reasons.add("Ambient/warm holding temperature requires expedited dispatch");
        } else {
            score -= 10;
        }

        // Food appearance deduction
        if ("FRESH".equals(appearance) || "NORMAL".equals(appearance) || "EXCELLENT".equals(appearance)) {
            reasons.add("Visual food appearance is fresh and wholesome");
        } else if ("SUSPICIOUS".equals(appearance) || "DULL".equals(appearance) || "AGED".equals(appearance)) {
            score -= 30;
            reasons.add("Appearance indicates potential aging or suspicious texture");
        }

        // Smell condition deduction
        if ("FRESH".equals(smell) || "NORMAL".equals(smell) || "ACCEPTABLE".equals(smell)) {
            reasons.add("Odor inspection is normal and fresh");
        } else if ("OFF".equals(smell) || "SLIGHT_ODOR".equals(smell)) {
            score -= 25;
            reasons.add("Subtle off-odor observed during sensory assessment");
        }

        score = Math.max(0, Math.min(100, score));

        // Determine safety tier based on score
        if (score >= 75 && !"SUSPICIOUS".equals(appearance) && !"OFF".equals(smell)) {
            reasons.add(0, "Passed food safety threshold for direct community distribution");
            return new SafetyAssessmentResult(score, STATUS_SAFE, reasons, false);
        } else if (score >= 50 || "SUSPICIOUS".equals(appearance) || "OFF".equals(smell)) {
            reasons.add(0, "Requires manual safety review by administrative officer prior to dispatch");
            return new SafetyAssessmentResult(score, STATUS_REQUIRES_REVIEW, reasons, false);
        } else {
            reasons.add(0, "Failed food safety threshold; unsuitable for consumption");
            return new SafetyAssessmentResult(score, STATUS_UNSAFE, reasons, false);
        }
    }

    private int calculateBaselineScore(String pkgCond, String tempCond, String packagingType, String appearance, String smell) {
        int score = 40;
        if ("EXCELLENT".equals(pkgCond)) score += 5;
        if ("OPTIMAL".equals(tempCond)) score += 5;
        if ("SPOILED".equals(appearance) || "FOUL".equals(smell)) score = 15;
        return score;
    }
}