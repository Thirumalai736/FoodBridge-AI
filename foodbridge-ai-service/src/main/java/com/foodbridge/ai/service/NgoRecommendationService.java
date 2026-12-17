package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiRecommendationDTOs.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class NgoRecommendationService {

    private static final Logger log = LoggerFactory.getLogger(NgoRecommendationService.class);
    public static final String ALGORITHM_NAME = "TRANSPARENT_MULTI_FACTOR_SCORING";

    public List<ScoredNgoRecommendationDTO> recommendNgos(NgoRecommendationRequest request) {
        if (request == null || request.getCandidateNgos() == null || request.getCandidateNgos().isEmpty()) {
            return Collections.emptyList();
        }

        Double donorLat = request.getDonorLatitude();
        Double donorLon = request.getDonorLongitude();
        Double qty = request.getQuantityKg() != null ? request.getQuantityKg() : 20.0;
        String category = request.getFoodCategory() != null ? request.getFoodCategory().trim().toUpperCase() : "COOKED_FOOD";

        List<ScoredNgoRecommendationDTO> recommendations = new ArrayList<>();

        for (CandidateNgoDTO ngo : request.getCandidateNgos()) {
            // Strict filtering: Missing status must not be treated as verified or active
            if (ngo.getVerificationStatus() == null || !"VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus().trim())) {
                log.debug("Skipping NGO #{} ({}) due to unverified or missing verificationStatus: {}",
                        ngo.getNgoId(), ngo.getNgoName(), ngo.getVerificationStatus());
                continue;
            }

            String accStatus = ngo.getAccountStatus();
            boolean isActive = "ACTIVE".equalsIgnoreCase(accStatus) || Boolean.TRUE.equals(ngo.getActive());
            if (!isActive || "SUSPENDED".equalsIgnoreCase(accStatus) || "REJECTED".equalsIgnoreCase(accStatus)) {
                log.debug("Skipping NGO #{} ({}) due to inactive/suspended account status: {}",
                        ngo.getNgoId(), ngo.getNgoName(), accStatus);
                continue;
            }

            Double distanceKm = null;
            if (donorLat != null && donorLon != null && ngo.getLatitude() != null && ngo.getLongitude() != null) {
                distanceKm = Math.round(calculateHaversineDistanceKm(donorLat, donorLon, ngo.getLatitude(), ngo.getLongitude()) * 10.0) / 10.0;
            }

            int capacity = ngo.getCapacityKg() != null ? ngo.getCapacityKg().intValue() : 200;
            List<String> prefs = ngo.getAcceptedFoodTypes() != null && !ngo.getAcceptedFoodTypes().isEmpty()
                    ? ngo.getAcceptedFoodTypes()
                    : List.of("COOKED_FOOD", "VEG_MEALS", "NON_VEG_MEALS", "BAKERY", "GROCERIES");

            // Multi-factor transparent scoring calculation
            double score = 80.0;
            StringBuilder reason = new StringBuilder();

            // 1. Proximity factor (up to -40 points for distant NGOs)
            if (distanceKm != null) {
                double distancePenalty = Math.min(40.0, distanceKm * 2.5);
                score -= distancePenalty;
                reason.append(String.format("%.1f km away. ", distanceKm));
            } else {
                reason.append("Proximity pending coordinates. ");
            }

            // 2. Capacity factor
            if (capacity >= qty * 2.0) {
                score += 15.0;
                reason.append(String.format("Sufficient capacity (%d kg headroom for %.1f kg lot). ", capacity, qty));
            } else if (capacity >= qty) {
                score += 5.0;
                reason.append(String.format("Meets required volume (%d kg capacity). ", capacity));
            } else {
                score -= 20.0;
                reason.append(String.format("High capacity utilization (%d kg capacity). ", capacity));
            }

            // 3. Category match factor
            boolean categoryMatch = prefs.stream().anyMatch(p -> p.equalsIgnoreCase(category) || p.equalsIgnoreCase("ALL"));
            if (categoryMatch) {
                score += 10.0;
                reason.append(String.format("Accepts %s. ", category.replace("_", " ").toLowerCase()));
            }

            // 4. Historical reliability
            if (ngo.getCompletedPickups() != null && ngo.getCompletedPickups() > 20) {
                score += 5.0;
                reason.append("High historical distribution reliability. ");
            }

            double finalScore = Math.min(99.0, Math.max(40.0, Math.round(score * 10.0) / 10.0));

            ScoredNgoRecommendationDTO dto = new ScoredNgoRecommendationDTO();
            dto.setNgoId(ngo.getNgoId());
            dto.setNgoName(ngo.getNgoName() != null ? ngo.getNgoName() : "Community Partner NGO");
            dto.setAddress(ngo.getAddress() != null ? ngo.getAddress() : "Registered NGO Facility");
            dto.setPhone(ngo.getPhone());
            dto.setCapacityKg(capacity);
            dto.setDistanceKm(distanceKm);
            dto.setMatchScore(finalScore);
            dto.setMatchReason(reason.toString().trim());
            dto.setPreferredCategories(prefs);
            dto.setAlgorithm(ALGORITHM_NAME);
            dto.setMachineLearning(false);

            recommendations.add(dto);
        }

        // Sort by match score descending, then distance ascending
        recommendations.sort((a, b) -> {
            int scoreCmp = Double.compare(b.getMatchScore(), a.getMatchScore());
            if (scoreCmp != 0) return scoreCmp;
            if (a.getDistanceKm() != null && b.getDistanceKm() != null) {
                return Double.compare(a.getDistanceKm(), b.getDistanceKm());
            }
            return 0;
        });

        return recommendations;
    }

    public static double calculateHaversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
