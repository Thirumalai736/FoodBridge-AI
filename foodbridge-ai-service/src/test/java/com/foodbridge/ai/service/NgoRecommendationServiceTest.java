package com.foodbridge.ai.service;

import com.foodbridge.ai.dto.AiRecommendationDTOs.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class NgoRecommendationServiceTest {

    private NgoRecommendationService service;

    @BeforeEach
    void setUp() {
        service = new NgoRecommendationService();
    }

    @Test
    @DisplayName("NgoRecommendation ranks closer verified NGO higher and calculates Haversine distance")
    void testRecommendNgos() {
        CandidateNgoDTO ngoClose = new CandidateNgoDTO();
        ngoClose.setNgoId(101L);
        ngoClose.setNgoName("Close Verified NGO");
        ngoClose.setLatitude(13.0200);
        ngoClose.setLongitude(80.2200);
        ngoClose.setCapacityKg(500.0);
        ngoClose.setAcceptedFoodTypes(List.of("COOKED_FOOD", "VEG_MEALS"));
        ngoClose.setVerificationStatus("VERIFIED");
        ngoClose.setActive(true);

        CandidateNgoDTO ngoFar = new CandidateNgoDTO();
        ngoFar.setNgoId(102L);
        ngoFar.setNgoName("Far Verified NGO");
        ngoFar.setLatitude(12.9249);
        ngoFar.setLongitude(80.1000);
        ngoFar.setCapacityKg(200.0);
        ngoFar.setAcceptedFoodTypes(List.of("GROCERIES"));
        ngoFar.setVerificationStatus("VERIFIED");
        ngoFar.setActive(true);

        CandidateNgoDTO ngoUnverified = new CandidateNgoDTO();
        ngoUnverified.setNgoId(103L);
        ngoUnverified.setNgoName("Pending NGO");
        ngoUnverified.setLatitude(13.0070);
        ngoUnverified.setLongitude(80.2030);
        ngoUnverified.setCapacityKg(1000.0);
        ngoUnverified.setVerificationStatus("PENDING");
        ngoUnverified.setActive(true);

        NgoRecommendationRequest req = new NgoRecommendationRequest();
        req.setDonorLatitude(13.0067);
        req.setDonorLongitude(80.2023);
        req.setQuantityKg(35.0);
        req.setFoodCategory("COOKED_FOOD");
        req.setCandidateNgos(List.of(ngoClose, ngoFar, ngoUnverified));

        List<ScoredNgoRecommendationDTO> results = service.recommendNgos(req);
        assertNotNull(results);
        assertEquals(2, results.size(), "Unverified NGO must be excluded from recommendations");

        ScoredNgoRecommendationDTO first = results.get(0);
        assertEquals(101L, first.getNgoId());
        assertTrue(first.getDistanceKm() < 5.0);
        assertTrue(first.getMatchScore() > results.get(1).getMatchScore());
        assertEquals("TRANSPARENT_MULTI_FACTOR_SCORING", first.getAlgorithm());
        assertFalse(first.isMachineLearning(), "Must not claim to be ML prematurely");
        assertTrue(first.getMatchReason().contains("km away"));
    }

    @Test
    @DisplayName("Haversine distance calculation produces accurate geodesic distance")
    void testHaversineDistance() {
        // Guindy to Saidapet: approx ~2.4 km
        double d = NgoRecommendationService.calculateHaversineDistanceKm(13.0067, 80.2023, 13.0200, 80.2200);
        assertTrue(d > 2.0 && d < 3.0, "Expected ~2.4 km, got " + d);
    }
}
