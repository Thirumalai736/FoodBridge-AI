package com.foodbridge.core.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class DistanceCalculatorTest {

    @Test
    public void testDistanceCalculationAccurate() {
        // Distance between Central Park NY (40.785091, -73.968285) and Times Square (40.758896, -73.985130) ~ 3.2 km
        double dist = DistanceCalculator.calculateDistanceKm(40.785091, -73.968285, 40.758896, -73.985130);
        assertTrue(dist > 2.5 && dist < 4.0, "Expected distance around ~3.2km, got: " + dist);
    }

    @Test
    public void testSameCoordinatesZeroDistance() {
        double dist = DistanceCalculator.calculateDistanceKm(12.9716, 77.5946, 12.9716, 77.5946);
        assertEquals(0.0, dist, 0.001);
    }
}
