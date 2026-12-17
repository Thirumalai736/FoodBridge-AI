package com.foodbridge.core.service;

import com.foodbridge.core.controller.PredictionController;
import com.foodbridge.core.controller.RecommendationController;
import com.foodbridge.core.dto.PredictionDTOs.*;
import com.foodbridge.core.dto.RecommendationDTOs.*;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.PredictionLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

class PredictionAndRecommendationTest {

    private PredictionLogRepository predictionLogRepository;
    private FoodDonationRepository donationRepository;
    private NgoRepository ngoRepository;

    private PredictionService predictionService;
    private PredictionController predictionController;

    private RecommendationService recommendationService;
    private RecommendationController recommendationController;

    @BeforeEach
    void setUp() {
        predictionLogRepository = Mockito.mock(PredictionLogRepository.class);
        donationRepository = Mockito.mock(FoodDonationRepository.class);
        ngoRepository = Mockito.mock(NgoRepository.class);

        predictionService = new PredictionService(predictionLogRepository, donationRepository);
        predictionService.init();
        predictionController = new PredictionController(predictionService);

        recommendationService = new RecommendationService(ngoRepository);
        recommendationController = new RecommendationController(recommendationService);
    }

    @Test
    @DisplayName("PredictionService returns explicit RULE_BASED_FALLBACK metrics when AI Service is absent")
    void testModelMetrics() {
        ModelMetricsDTO metrics = predictionService.getMetrics();
        assertNotNull(metrics);
        assertNotNull(metrics.getModelVersion());
        assertEquals("RULE_BASED_FALLBACK_V1", metrics.getModelVersion());
        assertNull(metrics.getRSquared(), "Fallback must not fabricate R2");
        assertNull(metrics.getMaeKg());
        assertNull(metrics.getRmseKg());
        assertEquals(0, metrics.getTrainingSampleSize());
        assertNotNull(metrics.getFeaturesUsed());
        assertTrue(metrics.getFeaturesUsed().contains("quantityPreparedKg"));
    }

    @Test
    @DisplayName("Prediction endpoint returns transparent rule-based fallback without fake confidence")
    void testPredictEndpoint() {
        PredictionRequestDTO req = new PredictionRequestDTO();
        req.setEventType("WEDDING");
        req.setQuantityPreparedKg(100.0);
        req.setGuestCount(250);
        req.setFoodCategory("COOKED_FOOD");
        req.setMealType("DINNER");
        req.setDayOfWeek("SATURDAY");

        ResponseEntity<?> resp = predictionController.predict(req, null);
        assertEquals(HttpStatus.OK, resp.getStatusCode());
        assertTrue(resp.getBody() instanceof PredictionResponseDTO);

        PredictionResponseDTO pred = (PredictionResponseDTO) resp.getBody();
        assertNotNull(pred.getPredictedLeftoverQuantityKg());
        assertTrue(pred.getPredictedLeftoverQuantityKg() > 10.0, "Wedding of 100kg should predict realistic surplus (>10kg)");
        assertTrue(pred.getWasteRiskScore() > 0.0 && pred.getWasteRiskScore() <= 100.0);
        assertNull(pred.getConfidenceScore(), "Rule-based fallback must have null confidence");
        assertFalse(pred.getConfidenceAvailable());
        assertEquals("RULE_BASED_FALLBACK", pred.getModelStatus());
        assertEquals("LOCAL_RULES", pred.getModelSource());
        assertTrue(pred.getFallbackUsed());
        assertNotNull(pred.getRecommendation());
        assertTrue(pred.getRecommendation().contains("Rule-based fallback"));
    }

    @Test
    @DisplayName("Predict endpoint rejects zero or negative quantity with HTTP 400")
    void testPredictInvalidInput() {
        PredictionRequestDTO req = new PredictionRequestDTO();
        req.setQuantityPreparedKg(-5.0);

        ResponseEntity<?> resp = predictionController.predict(req, null);
        assertEquals(HttpStatus.BAD_REQUEST, resp.getStatusCode());
    }

    @Test
    @DisplayName("Donor pattern analysis aggregates historical logs and computes weekly trends")
    void testDonorPatternAnalysis() {
        FoodDonation d1 = FoodDonation.builder().id(1L).donorId(10L).quantityKg(30.0).category("COOKED_FOOD").build();
        FoodDonation d2 = FoodDonation.builder().id(2L).donorId(10L).quantityKg(50.0).category("COOKED_FOOD").build();
        when(donationRepository.findByDonorId(10L)).thenReturn(List.of(d1, d2));

        ResponseEntity<DonorPatternAnalysisDTO> resp = predictionController.getPatternsByDonor(10L);
        assertEquals(HttpStatus.OK, resp.getStatusCode());

        DonorPatternAnalysisDTO analysis = resp.getBody();
        assertNotNull(analysis);
        assertEquals(2, analysis.getTotalDonations());
        assertEquals(80.0, analysis.getTotalFoodSavedKg());
        assertEquals(40.0, analysis.getAverageDonationKg());
        assertEquals(7, analysis.getPredictedTrends().size());
        assertFalse(analysis.getActionableInsights().isEmpty());
    }

    @Test
    @DisplayName("Recommendation endpoint calculates real Haversine distance for eligible VERIFIED active NGOs")
    void testNgoRecommendations() {
        // Donor in Chennai (Guindy: 13.0067, 80.2023)
        // NGO 1 in Saidapet (13.0200, 80.2200, ~2.5 km away, capacity 500 kg, VERIFIED, ACTIVE)
        // NGO 2 in Tambaram (12.9249, 80.1000, ~14 km away, capacity 100 kg, VERIFIED, ACTIVE)
        Ngo ngo1 = Ngo.builder()
                .id(101L)
                .ngoName("Saidapet Annapoorna Trust")
                .address("Saidapet, Chennai")
                .latitude(13.0200)
                .longitude(80.2200)
                .capacityKg(500.0)
                .acceptedFoodTypes(List.of("COOKED_FOOD", "VEG_MEALS"))
                .verificationStatus("VERIFIED")
                .accountStatus("ACTIVE")
                .active(true)
                .build();

        Ngo ngo2 = Ngo.builder()
                .id(102L)
                .ngoName("Tambaram Seva Home")
                .address("Tambaram, Chennai")
                .latitude(12.9249)
                .longitude(80.1000)
                .capacityKg(100.0)
                .acceptedFoodTypes(List.of("COOKED_FOOD", "GROCERIES"))
                .verificationStatus("VERIFIED")
                .accountStatus("ACTIVE")
                .active(true)
                .build();

        when(ngoRepository.findAll()).thenReturn(List.of(ngo1, ngo2));

        RecommendationRequestDTO req = new RecommendationRequestDTO();
        req.setLatitude(13.0067);
        req.setLongitude(80.2023);
        req.setQuantityKg(40.0);
        req.setCategory("COOKED_FOOD");

        ResponseEntity<List<NgoRecommendationDTO>> resp = recommendationController.getRecommendations(req);
        assertEquals(HttpStatus.OK, resp.getStatusCode());

        List<NgoRecommendationDTO> list = resp.getBody();
        assertNotNull(list);
        assertEquals(2, list.size());

        // Closer NGO with category match should rank first
        NgoRecommendationDTO top = list.get(0);
        assertEquals(101L, top.getNgoId());
        assertTrue(top.getDistanceKm() < 5.0, "Saidapet NGO should be under 5 km");
        assertTrue(top.getMatchScore() > list.get(1).getMatchScore(), "Closer matching NGO must have higher score");
        assertNotNull(top.getMatchReason());
        assertTrue(top.getMatchReason().contains("km away"));
    }

    @Test
    @DisplayName("Strict eligibility filtering: unverified, pending, suspended or incompatible NGOs are excluded")
    void testStrictNgoEligibilityFiltering() {
        Ngo unverifiedNgo = Ngo.builder()
                .id(201L)
                .ngoName("Unverified Shelter")
                .latitude(13.0100)
                .longitude(80.2100)
                .capacityKg(300.0)
                .acceptedFoodTypes(List.of("COOKED_FOOD"))
                .verificationStatus("PENDING") // NOT VERIFIED
                .accountStatus("ACTIVE")
                .active(true)
                .build();

        Ngo suspendedNgo = Ngo.builder()
                .id(202L)
                .ngoName("Suspended Trust")
                .latitude(13.0100)
                .longitude(80.2100)
                .capacityKg(300.0)
                .acceptedFoodTypes(List.of("COOKED_FOOD"))
                .verificationStatus("VERIFIED")
                .accountStatus("SUSPENDED") // SUSPENDED
                .active(false)
                .build();

        Ngo insufficientCapacityNgo = Ngo.builder()
                .id(203L)
                .ngoName("Small Shelter")
                .latitude(13.0100)
                .longitude(80.2100)
                .capacityKg(10.0) // 10kg capacity < 40kg requested
                .acceptedFoodTypes(List.of("COOKED_FOOD"))
                .verificationStatus("VERIFIED")
                .accountStatus("ACTIVE")
                .active(true)
                .build();

        Ngo incompatibleCategoryNgo = Ngo.builder()
                .id(204L)
                .ngoName("Bakery Only NGO")
                .latitude(13.0100)
                .longitude(80.2100)
                .capacityKg(200.0)
                .acceptedFoodTypes(List.of("BAKERY")) // BAKERY != COOKED_FOOD
                .verificationStatus("VERIFIED")
                .accountStatus("ACTIVE")
                .active(true)
                .build();

        when(ngoRepository.findAll()).thenReturn(List.of(
                unverifiedNgo, suspendedNgo, insufficientCapacityNgo, incompatibleCategoryNgo
        ));

        RecommendationRequestDTO req = new RecommendationRequestDTO();
        req.setLatitude(13.0067);
        req.setLongitude(80.2023);
        req.setQuantityKg(40.0);
        req.setCategory("COOKED_FOOD");

        ResponseEntity<List<NgoRecommendationDTO>> resp = recommendationController.getRecommendations(req);
        assertEquals(HttpStatus.OK, resp.getStatusCode());
        List<NgoRecommendationDTO> list = resp.getBody();
        assertNotNull(list);
        assertTrue(list.isEmpty(), "All ineligible NGOs must be strictly excluded");
    }
}
