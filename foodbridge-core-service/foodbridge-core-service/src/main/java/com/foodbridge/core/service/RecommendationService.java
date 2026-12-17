package com.foodbridge.core.service;

import com.foodbridge.core.dto.RecommendationDTOs.*;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.util.DistanceCalculator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationService.class);
    public static final String ALGORITHM_NAME = "TRANSPARENT_MULTI_FACTOR_SCORING";

    private final NgoRepository ngoRepository;
    private final com.foodbridge.core.client.AuthServiceClient authServiceClient;
    private final com.foodbridge.core.client.AiServiceClient aiServiceClient;

    public RecommendationService(NgoRepository ngoRepository) {
        this(ngoRepository, null, null);
    }

    public RecommendationService(NgoRepository ngoRepository, com.foodbridge.core.client.AuthServiceClient authServiceClient) {
        this(ngoRepository, authServiceClient, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public RecommendationService(NgoRepository ngoRepository,
                                 @org.springframework.beans.factory.annotation.Autowired(required = false) com.foodbridge.core.client.AuthServiceClient authServiceClient,
                                 @org.springframework.beans.factory.annotation.Autowired(required = false) com.foodbridge.core.client.AiServiceClient aiServiceClient) {
        this.ngoRepository = ngoRepository;
        this.authServiceClient = authServiceClient;
        this.aiServiceClient = aiServiceClient;
    }

    public List<NgoRecommendationDTO> getRecommendations(RecommendationRequestDTO request) {
        List<Ngo> allNgos = ngoRepository.findAll();
        if ((allNgos == null || allNgos.isEmpty()) && authServiceClient != null) {
            try {
                List<Map<String, Object>> authNgos = authServiceClient.getUsersByRole("NGO");
                if (authNgos != null && !authNgos.isEmpty()) {
                    for (Map<String, Object> u : authNgos) {
                        Number uId = (Number) u.get("id");
                        if (uId != null) {
                            Long id = uId.longValue();
                            String name = (String) u.get("organizationName");
                            if (name == null || name.isBlank()) name = (String) u.get("ngoName");
                            if (name == null || name.isBlank()) name = (String) u.get("fullName");
                            Double lat = u.get("latitude") instanceof Number ? ((Number) u.get("latitude")).doubleValue() : null;
                            Double lon = u.get("longitude") instanceof Number ? ((Number) u.get("longitude")).doubleValue() : null;
                            Integer cap = u.get("capacityKg") instanceof Number ? ((Number) u.get("capacityKg")).intValue() : 500;
                            String addr = (String) u.get("address");
                            String phone = (String) u.get("phone");

                            // Preserve genuine status from Auth Service; never default missing/pending to VERIFIED
                            String rawVerStatus = (String) u.get("ngoVerificationStatus");
                            if (rawVerStatus == null || rawVerStatus.isBlank()) {
                                rawVerStatus = (String) u.get("verificationStatus");
                            }
                            String rawAccStatus = (String) u.get("accountStatus");
                            if (rawAccStatus == null || rawAccStatus.isBlank()) {
                                rawAccStatus = (String) u.get("status");
                            }

                            Ngo ngo = Ngo.builder()
                                    .id(id)
                                    .userId(id)
                                    .ngoName(name != null ? name : "Community Partner NGO")
                                    .address(addr != null ? addr : "Registered NGO Location")
                                    .latitude(lat)
                                    .longitude(lon)
                                    .capacityKg(cap != null ? cap.doubleValue() : 500.0)
                                    .phone(phone)
                                    .verificationStatus(rawVerStatus)
                                    .accountStatus(rawAccStatus)
                                    .active("ACTIVE".equalsIgnoreCase(rawAccStatus))
                                    .build();
                            ngoRepository.save(ngo);
                        }
                    }
                    allNgos = ngoRepository.findAll();
                }
            } catch (Exception e) {
                log.warn("Could not sync NGOs from auth-service: {}", e.getMessage());
            }
        }

        if (allNgos == null || allNgos.isEmpty()) {
            return Collections.emptyList();
        }

        Double donorLat = request != null ? request.getLatitude() : null;
        Double donorLon = request != null ? request.getLongitude() : null;
        Double qty = request != null && request.getQuantityKg() != null ? request.getQuantityKg() : 20.0;
        String category = request != null && request.getCategory() != null ? request.getCategory().trim().toUpperCase() : "COOKED_FOOD";

        // Strict NGO candidate filtering:
        // Only include when accountStatus == ACTIVE, verificationStatus == VERIFIED,
        // not suspended, not rejected, capacity is sufficient, food category is accepted.
        // Missing status must NOT be treated as verified.
        List<Ngo> eligibleNgos = allNgos.stream()
                .filter(n -> isNgoEligible(n, qty, category))
                .collect(Collectors.toList());

        if (eligibleNgos.isEmpty()) {
            log.info("No eligible verified and active NGOs found for request (qty={} kg, category={}).", qty, category);
            return Collections.emptyList();
        }

        // Delegate to separate AI Service (:8083) if available, sending ONLY eligible verified NGOs
        if (aiServiceClient != null) {
            try {
                List<NgoRecommendationDTO> aiRecs = aiServiceClient.recommendNgos(request, eligibleNgos);
                if (aiRecs != null && !aiRecs.isEmpty()) {
                    return aiRecs;
                }
            } catch (Exception e) {
                log.warn("AI Service recommendation delegation failed: {}. Falling back to local engine.", e.getMessage());
            }
        }

        // Local fallback recommendation engine using transparent multi-factor scoring
        List<NgoRecommendationDTO> list = new ArrayList<>();

        for (Ngo ngo : eligibleNgos) {
            NgoRecommendationDTO dto = new NgoRecommendationDTO();
            dto.setNgoId(ngo.getId());
            dto.setNgoName(ngo.getNgoName() != null ? ngo.getNgoName() : "Community Partner NGO");
            dto.setAddress(ngo.getAddress() != null ? ngo.getAddress() : "Registered NGO Location");
            dto.setPhone(ngo.getPhone() != null && !ngo.getPhone().isBlank() ? ngo.getPhone() : null);
            dto.setCapacityKg(ngo.getCapacityKg() != null ? ngo.getCapacityKg().intValue() : 200);

            List<String> prefs = ngo.getAcceptedFoodTypes() != null && !ngo.getAcceptedFoodTypes().isEmpty()
                    ? ngo.getAcceptedFoodTypes()
                    : List.of("COOKED_FOOD", "VEG_MEALS", "NON_VEG_MEALS", "BAKERY", "GROCERIES");
            dto.setPreferredCategories(prefs);

            Double distanceKm = null;
            if (donorLat != null && donorLon != null && ngo.getLatitude() != null && ngo.getLongitude() != null) {
                distanceKm = Math.round(DistanceCalculator.calculateDistanceKm(donorLat, donorLon, ngo.getLatitude(), ngo.getLongitude()) * 10.0) / 10.0;
            }
            dto.setDistanceKm(distanceKm);

            // Calculate transparent multi-factor match score
            double score = 80.0;
            StringBuilder reason = new StringBuilder();

            if (distanceKm != null) {
                score -= Math.min(40.0, distanceKm * 2.5);
                reason.append(String.format("%.1f km away. ", distanceKm));
            } else {
                reason.append("Proximity calculation pending coordinates. ");
            }

            int cap = dto.getCapacityKg();
            if (cap >= qty * 2.0) {
                score += 15.0;
                reason.append(String.format("Sufficient capacity (%d kg headroom for %.1f kg lot). ", cap, qty));
            } else if (cap >= qty) {
                score += 5.0;
                reason.append(String.format("Meets required volume (%d kg capacity). ", cap));
            } else {
                score -= 20.0;
                reason.append(String.format("High capacity utilization (%d kg capacity). ", cap));
            }

            boolean categoryMatch = prefs.stream().anyMatch(p -> p.equalsIgnoreCase(category) || p.equalsIgnoreCase("ALL"));
            if (categoryMatch) {
                score += 10.0;
                reason.append(String.format("Accepts %s. ", category.replace("_", " ").toLowerCase()));
            }

            double finalScore = Math.min(99.0, Math.max(45.0, Math.round(score * 10.0) / 10.0));
            dto.setMatchScore(finalScore);
            dto.setMatchReason(reason.toString().trim());
            dto.setAlgorithm(ALGORITHM_NAME);
            dto.setMachineLearning(false);

            list.add(dto);
        }

        // Sort by match score descending, then distance ascending
        list.sort((a, b) -> {
            int scoreCmp = Double.compare(b.getMatchScore(), a.getMatchScore());
            if (scoreCmp != 0) return scoreCmp;
            if (a.getDistanceKm() != null && b.getDistanceKm() != null) {
                return Double.compare(a.getDistanceKm(), b.getDistanceKm());
            }
            return 0;
        });

        return list;
    }

    /**
     * Strict eligibility validator:
     * - accountStatus == ACTIVE (not suspended, not rejected, not inactive, not null)
     * - verificationStatus == VERIFIED (not pending, not rejected, not null)
     * - capacity >= required quantity
     * - category accepted
     */
    public static boolean isNgoEligible(Ngo ngo, Double requiredQty, String foodCategory) {
        if (ngo == null) return false;

        // 1. Verification status must strictly be VERIFIED. Null/missing is NOT verified.
        String vStatus = ngo.getVerificationStatus();
        if (vStatus == null || !"VERIFIED".equalsIgnoreCase(vStatus.trim())) {
            return false;
        }

        // 2. Account status must strictly be ACTIVE. Null/missing is NOT active.
        String aStatus = ngo.getAccountStatus();
        boolean isActive = "ACTIVE".equalsIgnoreCase(aStatus) || Boolean.TRUE.equals(ngo.getActive());
        if (!isActive) {
            return false;
        }

        // 3. Must not be suspended or rejected
        if ("SUSPENDED".equalsIgnoreCase(aStatus) || "REJECTED".equalsIgnoreCase(aStatus)
                || "SUSPENDED".equalsIgnoreCase(vStatus) || "REJECTED".equalsIgnoreCase(vStatus)) {
            return false;
        }

        // 4. Capacity must be sufficient
        Double cap = ngo.getCapacityKg();
        if (cap == null || (requiredQty != null && cap < requiredQty)) {
            return false;
        }

        // 5. Food category must be accepted
        if (foodCategory != null && !foodCategory.isBlank()) {
            List<String> prefs = ngo.getAcceptedFoodTypes();
            if (prefs != null && !prefs.isEmpty()) {
                boolean match = prefs.stream().anyMatch(p -> p.equalsIgnoreCase(foodCategory) || p.equalsIgnoreCase("ALL"));
                if (!match) {
                    return false;
                }
            }
        }

        return true;
    }
}
