package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.dto.AdminDTOs.AnalyticsSummaryDTO;
import com.foodbridge.core.entity.AuditLog;
import com.foodbridge.core.repository.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminService {

    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final VolunteerRepository volunteerRepository;
    private final FoodDonationRepository donationRepository;
    private final AuditLogRepository auditLogRepository;
    private final AuthServiceClient authServiceClient;

    public AdminService(DonorRepository donorRepository, NgoRepository ngoRepository, VolunteerRepository volunteerRepository, FoodDonationRepository donationRepository, AuditLogRepository auditLogRepository, AuthServiceClient authServiceClient) {
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.volunteerRepository = volunteerRepository;
        this.donationRepository = donationRepository;
        this.auditLogRepository = auditLogRepository;
        this.authServiceClient = authServiceClient;
    }

    public AnalyticsSummaryDTO getAnalyticsSummary() {
        List<com.foodbridge.core.entity.FoodDonation> donations = donationRepository.findAll();
        double totalKg = donations.stream()
                .mapToDouble(d -> d.getQuantityKg() != null ? d.getQuantityKg() : 0.0)
                .sum();

        long totalServings = Math.round(totalKg * 2.5);
        double co2Saved = Math.round(totalKg * 2.5 * 100.0) / 100.0;

        double avgFqi = donations.stream()
                .filter(d -> d.getSafetyScore() != null || d.getFreshnessScore() != null)
                .mapToDouble(d -> d.getSafetyScore() != null ? d.getSafetyScore() : d.getFreshnessScore())
                .average()
                .orElse(0.0);

        return AnalyticsSummaryDTO.builder()
                .totalSurplusRescuedKg(Math.round(totalKg * 10.0) / 10.0)
                .totalMealsServed(totalServings)
                .co2SavedKg(co2Saved)
                .activeDonors(donorRepository.count())
                .verifiedNgos(ngoRepository.count())
                .activeVolunteers(volunteerRepository.count())
                .averageFqiFreshnessScore((int) Math.round(avgFqi))
                .build();
    }

    public java.util.Map<String, Object> getLiveMonitorTelemetry() {
        List<com.foodbridge.core.entity.FoodDonation> donations = donationRepository.findAll();
        long activeCorridors = donations.stream()
                .filter(d -> "IN_TRANSIT".equalsIgnoreCase(d.getStatus()) || "PICKED_UP".equalsIgnoreCase(d.getStatus()) || "EN_ROUTE_TO_DONOR".equalsIgnoreCase(d.getStatus()))
                .count();
        long pendingClaims = donations.stream()
                .filter(d -> "CREATED".equalsIgnoreCase(d.getStatus()))
                .count();
        long totalDonations = donations.size();
        return java.util.Map.of(
                "activeCorridors", activeCorridors,
                "pendingClaims", pendingClaims,
                "totalDonations", totalDonations,
                "status", activeCorridors > 0 ? "ACTIVE" : "STANDBY",
                "isRealData", true
        );
    }

    public List<java.util.Map<String, Object>> getDetailedUsers() {
        return authServiceClient.getAllUsers();
    }

    public boolean updateUserStatus(Long userId, String status) {
        return authServiceClient.updateUserStatus(userId, status);
    }

    public boolean approveNgo(Long ngoId, String action) {
        return authServiceClient.approveNgo(ngoId, action);
    }

    public List<AuditLog> getAuditLogs() {
        return auditLogRepository.findTop50ByOrderByTimestampDesc();
    }

    public void logAction(Long userId, String action, String details) {
        AuditLog auditLog = AuditLog.builder()
                .id(com.foodbridge.core.util.IdGenerator.nextId())
                .userId(userId)
                .action(action)
                .details(details)
                .build();
        auditLogRepository.save(auditLog);
    }
}

