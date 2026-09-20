package com.foodbridge.core.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "inspection_reports")
public class InspectionReport {

    @Id
    private Long id;

    private Long donationId;
    private Long pickupId;
    private Long volunteerId;
    private String volunteerName;
    private String foodName;
    private Double foodQuantityKg;
    private String foodCategory;
    private String packagingCondition;
    private String temperatureCondition;
    private String packagingType;
    private String foodAppearance;
    private String smellCondition;
    private Boolean contaminationIndicators;
    private String foodCondition;
    private Double temperatureCelsius;
    private Boolean isPackagingIntact;
    private Boolean isHygieneVerified;
    private String inspectionPhotoUrl;
    private String remarks;
    private String imageUrl;
    private Integer aiFreshnessScore;
    private String verificationStatus; // SAFE, REQUIRES_REVIEW, UNSAFE
    private String overallStatus; // PASSED, FAILED, PENDING_REVIEW
    private String safetyAssessmentType; // RULE_BASED_SAFETY_ASSESSMENT
    private List<String> safetyReasons;
    private Boolean requiresReview;
    private Long reviewedByAdminId;
    private String adminReviewRemarks;
    private LocalDateTime adminReviewedAt;
    private LocalDateTime inspectedAt;

    public InspectionReport() {
    }

    public InspectionReport(Long id, Long donationId, Long pickupId, Long volunteerId, String volunteerName, String foodName, Double foodQuantityKg, String foodCategory, String packagingCondition, String temperatureCondition, String packagingType, String foodAppearance, String smellCondition, Boolean contaminationIndicators, String foodCondition, Double temperatureCelsius, Boolean isPackagingIntact, Boolean isHygieneVerified, String inspectionPhotoUrl, String remarks, String imageUrl, Integer aiFreshnessScore, String verificationStatus, String overallStatus, String safetyAssessmentType, List<String> safetyReasons, Boolean requiresReview, Long reviewedByAdminId, String adminReviewRemarks, LocalDateTime adminReviewedAt, LocalDateTime inspectedAt) {
        this.id = id;
        this.donationId = donationId;
        this.pickupId = pickupId;
        this.volunteerId = volunteerId;
        this.volunteerName = volunteerName;
        this.foodName = foodName;
        this.foodQuantityKg = foodQuantityKg;
        this.foodCategory = foodCategory;
        this.packagingCondition = packagingCondition;
        this.temperatureCondition = temperatureCondition;
        this.packagingType = packagingType;
        this.foodAppearance = foodAppearance;
        this.smellCondition = smellCondition;
        this.contaminationIndicators = contaminationIndicators;
        this.foodCondition = foodCondition;
        this.temperatureCelsius = temperatureCelsius;
        this.isPackagingIntact = isPackagingIntact;
        this.isHygieneVerified = isHygieneVerified;
        this.inspectionPhotoUrl = inspectionPhotoUrl;
        this.remarks = remarks;
        this.imageUrl = imageUrl;
        this.aiFreshnessScore = aiFreshnessScore;
        this.verificationStatus = verificationStatus;
        this.overallStatus = overallStatus;
        this.safetyAssessmentType = safetyAssessmentType;
        this.safetyReasons = safetyReasons;
        this.requiresReview = requiresReview;
        this.reviewedByAdminId = reviewedByAdminId;
        this.adminReviewRemarks = adminReviewRemarks;
        this.adminReviewedAt = adminReviewedAt;
        this.inspectedAt = inspectedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getDonationId() {
        return donationId;
    }

    public void setDonationId(Long donationId) {
        this.donationId = donationId;
    }

    public Long getPickupId() {
        return pickupId;
    }

    public void setPickupId(Long pickupId) {
        this.pickupId = pickupId;
    }

    public Long getVolunteerId() {
        return volunteerId;
    }

    public void setVolunteerId(Long volunteerId) {
        this.volunteerId = volunteerId;
    }

    public String getVolunteerName() {
        return volunteerName;
    }

    public void setVolunteerName(String volunteerName) {
        this.volunteerName = volunteerName;
    }

    public String getFoodName() {
        return foodName;
    }

    public void setFoodName(String foodName) {
        this.foodName = foodName;
    }

    public Double getFoodQuantityKg() {
        return foodQuantityKg;
    }

    public void setFoodQuantityKg(Double foodQuantityKg) {
        this.foodQuantityKg = foodQuantityKg;
    }

    public String getFoodCategory() {
        return foodCategory;
    }

    public void setFoodCategory(String foodCategory) {
        this.foodCategory = foodCategory;
    }

    public String getPackagingCondition() {
        return packagingCondition;
    }

    public void setPackagingCondition(String packagingCondition) {
        this.packagingCondition = packagingCondition;
    }

    public String getTemperatureCondition() {
        return temperatureCondition;
    }

    public void setTemperatureCondition(String temperatureCondition) {
        this.temperatureCondition = temperatureCondition;
    }

    public String getPackagingType() {
        return packagingType;
    }

    public void setPackagingType(String packagingType) {
        this.packagingType = packagingType;
    }

    public String getFoodAppearance() {
        return foodAppearance;
    }

    public void setFoodAppearance(String foodAppearance) {
        this.foodAppearance = foodAppearance;
    }

    public String getSmellCondition() {
        return smellCondition;
    }

    public void setSmellCondition(String smellCondition) {
        this.smellCondition = smellCondition;
    }

    public Boolean getContaminationIndicators() {
        return contaminationIndicators;
    }

    public void setContaminationIndicators(Boolean contaminationIndicators) {
        this.contaminationIndicators = contaminationIndicators;
    }

    public String getFoodCondition() {
        return foodCondition;
    }

    public void setFoodCondition(String foodCondition) {
        this.foodCondition = foodCondition;
    }

    public Double getTemperatureCelsius() {
        return temperatureCelsius;
    }

    public void setTemperatureCelsius(Double temperatureCelsius) {
        this.temperatureCelsius = temperatureCelsius;
    }

    public Boolean getIsPackagingIntact() {
        return isPackagingIntact;
    }

    public void setIsPackagingIntact(Boolean isPackagingIntact) {
        this.isPackagingIntact = isPackagingIntact;
    }

    public Boolean getIsHygieneVerified() {
        return isHygieneVerified;
    }

    public void setIsHygieneVerified(Boolean isHygieneVerified) {
        this.isHygieneVerified = isHygieneVerified;
    }

    public String getInspectionPhotoUrl() {
        return inspectionPhotoUrl;
    }

    public void setInspectionPhotoUrl(String inspectionPhotoUrl) {
        this.inspectionPhotoUrl = inspectionPhotoUrl;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public Integer getAiFreshnessScore() {
        return aiFreshnessScore;
    }

    public void setAiFreshnessScore(Integer aiFreshnessScore) {
        this.aiFreshnessScore = aiFreshnessScore;
    }

    public String getVerificationStatus() {
        return verificationStatus;
    }

    public void setVerificationStatus(String verificationStatus) {
        this.verificationStatus = verificationStatus;
    }

    public String getOverallStatus() {
        return overallStatus;
    }

    public void setOverallStatus(String overallStatus) {
        this.overallStatus = overallStatus;
    }

    public String getSafetyAssessmentType() {
        return safetyAssessmentType;
    }

    public void setSafetyAssessmentType(String safetyAssessmentType) {
        this.safetyAssessmentType = safetyAssessmentType;
    }

    public List<String> getSafetyReasons() {
        return safetyReasons;
    }

    public void setSafetyReasons(List<String> safetyReasons) {
        this.safetyReasons = safetyReasons;
    }

    public Boolean getRequiresReview() {
        return requiresReview;
    }

    public void setRequiresReview(Boolean requiresReview) {
        this.requiresReview = requiresReview;
    }

    public Long getReviewedByAdminId() {
        return reviewedByAdminId;
    }

    public void setReviewedByAdminId(Long reviewedByAdminId) {
        this.reviewedByAdminId = reviewedByAdminId;
    }

    public String getAdminReviewRemarks() {
        return adminReviewRemarks;
    }

    public void setAdminReviewRemarks(String adminReviewRemarks) {
        this.adminReviewRemarks = adminReviewRemarks;
    }

    public LocalDateTime getAdminReviewedAt() {
        return adminReviewedAt;
    }

    public void setAdminReviewedAt(LocalDateTime adminReviewedAt) {
        this.adminReviewedAt = adminReviewedAt;
    }

    public LocalDateTime getInspectedAt() {
        return inspectedAt;
    }

    public void setInspectedAt(LocalDateTime inspectedAt) {
        this.inspectedAt = inspectedAt;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private Long id;
        private Long donationId;
        private Long pickupId;
        private Long volunteerId;
        private String volunteerName;
        private String foodName;
        private Double foodQuantityKg;
        private String foodCategory;
        private String packagingCondition;
        private String temperatureCondition;
        private String packagingType;
        private String foodAppearance;
        private String smellCondition;
        private Boolean contaminationIndicators;
        private String foodCondition;
        private Double temperatureCelsius;
        private Boolean isPackagingIntact;
        private Boolean isHygieneVerified;
        private String inspectionPhotoUrl;
        private String remarks;
        private String imageUrl;
        private Integer aiFreshnessScore;
        private String verificationStatus;
        private String overallStatus;
        private String safetyAssessmentType;
        private List<String> safetyReasons;
        private Boolean requiresReview;
        private Long reviewedByAdminId;
        private String adminReviewRemarks;
        private LocalDateTime adminReviewedAt;
        private LocalDateTime inspectedAt;

        public Builder id(Long id) {
            this.id = id;
            return this;
        }

        public Builder donationId(Long donationId) {
            this.donationId = donationId;
            return this;
        }

        public Builder pickupId(Long pickupId) {
            this.pickupId = pickupId;
            return this;
        }

        public Builder volunteerId(Long volunteerId) {
            this.volunteerId = volunteerId;
            return this;
        }

        public Builder volunteerName(String volunteerName) {
            this.volunteerName = volunteerName;
            return this;
        }

        public Builder foodName(String foodName) {
            this.foodName = foodName;
            return this;
        }

        public Builder foodQuantityKg(Double foodQuantityKg) {
            this.foodQuantityKg = foodQuantityKg;
            return this;
        }

        public Builder foodCategory(String foodCategory) {
            this.foodCategory = foodCategory;
            return this;
        }

        public Builder packagingCondition(String packagingCondition) {
            this.packagingCondition = packagingCondition;
            return this;
        }

        public Builder temperatureCondition(String temperatureCondition) {
            this.temperatureCondition = temperatureCondition;
            return this;
        }

        public Builder packagingType(String packagingType) {
            this.packagingType = packagingType;
            return this;
        }

        public Builder foodAppearance(String foodAppearance) {
            this.foodAppearance = foodAppearance;
            return this;
        }

        public Builder smellCondition(String smellCondition) {
            this.smellCondition = smellCondition;
            return this;
        }

        public Builder contaminationIndicators(Boolean contaminationIndicators) {
            this.contaminationIndicators = contaminationIndicators;
            return this;
        }

        public Builder foodCondition(String foodCondition) {
            this.foodCondition = foodCondition;
            return this;
        }

        public Builder temperatureCelsius(Double temperatureCelsius) {
            this.temperatureCelsius = temperatureCelsius;
            return this;
        }

        public Builder isPackagingIntact(Boolean isPackagingIntact) {
            this.isPackagingIntact = isPackagingIntact;
            return this;
        }

        public Builder isHygieneVerified(Boolean isHygieneVerified) {
            this.isHygieneVerified = isHygieneVerified;
            return this;
        }

        public Builder inspectionPhotoUrl(String inspectionPhotoUrl) {
            this.inspectionPhotoUrl = inspectionPhotoUrl;
            return this;
        }

        public Builder remarks(String remarks) {
            this.remarks = remarks;
            return this;
        }

        public Builder imageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
            return this;
        }

        public Builder aiFreshnessScore(Integer aiFreshnessScore) {
            this.aiFreshnessScore = aiFreshnessScore;
            return this;
        }

        public Builder verificationStatus(String verificationStatus) {
            this.verificationStatus = verificationStatus;
            return this;
        }

        public Builder overallStatus(String overallStatus) {
            this.overallStatus = overallStatus;
            return this;
        }

        public Builder safetyAssessmentType(String safetyAssessmentType) {
            this.safetyAssessmentType = safetyAssessmentType;
            return this;
        }

        public Builder safetyReasons(List<String> safetyReasons) {
            this.safetyReasons = safetyReasons;
            return this;
        }

        public Builder requiresReview(Boolean requiresReview) {
            this.requiresReview = requiresReview;
            return this;
        }

        public Builder reviewedByAdminId(Long reviewedByAdminId) {
            this.reviewedByAdminId = reviewedByAdminId;
            return this;
        }

        public Builder adminReviewRemarks(String adminReviewRemarks) {
            this.adminReviewRemarks = adminReviewRemarks;
            return this;
        }

        public Builder adminReviewedAt(LocalDateTime adminReviewedAt) {
            this.adminReviewedAt = adminReviewedAt;
            return this;
        }

        public Builder inspectedAt(LocalDateTime inspectedAt) {
            this.inspectedAt = inspectedAt;
            return this;
        }

        public InspectionReport build() {
            return new InspectionReport(id, donationId, pickupId, volunteerId, volunteerName, foodName, foodQuantityKg, foodCategory, packagingCondition, temperatureCondition, packagingType, foodAppearance, smellCondition, contaminationIndicators, foodCondition, temperatureCelsius, isPackagingIntact, isHygieneVerified, inspectionPhotoUrl, remarks, imageUrl, aiFreshnessScore, verificationStatus, overallStatus, safetyAssessmentType, safetyReasons, requiresReview, reviewedByAdminId, adminReviewRemarks, adminReviewedAt, inspectedAt);
        }
    }
}