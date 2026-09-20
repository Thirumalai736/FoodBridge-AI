package com.foodbridge.core.service;

import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.exception.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class QuantityAndUnitConversionTest {

    @Test
    @DisplayName("Should accurately convert LBS to KG")
    void testLbsConversionToKg() {
        FoodDonation donation = new FoodDonation();
        donation.setQuantityKg(10.0);
        donation.setUnit("LBS");

        DonationService.normalizeQuantityAndUnit(donation);

        assertEquals(4.54, donation.getQuantityKg(), 0.01);
        assertEquals("KG", donation.getUnit());
        assertEquals(11, donation.getNumberOfMeals());
    }

    @Test
    @DisplayName("Should accurately convert Grams to KG")
    void testGramsConversionToKg() {
        FoodDonation donation = new FoodDonation();
        donation.setQuantityKg(2500.0);
        donation.setUnit("G");

        DonationService.normalizeQuantityAndUnit(donation);

        assertEquals(2.5, donation.getQuantityKg(), 0.01);
        assertEquals("KG", donation.getUnit());
        assertEquals(6, donation.getNumberOfMeals());
    }

    @Test
    @DisplayName("Should convert MEALS unit to KG using 0.4 kg/meal ratio")
    void testMealsConversionToKg() {
        FoodDonation donation = new FoodDonation();
        donation.setQuantityKg(50.0);
        donation.setUnit("MEALS");

        DonationService.normalizeQuantityAndUnit(donation);

        assertEquals(20.0, donation.getQuantityKg(), 0.01);
        assertEquals(50, donation.getNumberOfMeals());
        assertEquals("KG", donation.getUnit());
    }

    @Test
    @DisplayName("Should calculate quantityKg from numberOfMeals when quantityKg is missing")
    void testNumberOfMealsOnlyProvided() {
        FoodDonation donation = new FoodDonation();
        donation.setNumberOfMeals(100);

        DonationService.normalizeQuantityAndUnit(donation);

        assertEquals(40.0, donation.getQuantityKg(), 0.01);
        assertEquals(100, donation.getNumberOfMeals());
        assertEquals("KG", donation.getUnit());
    }

    @Test
    @DisplayName("Should estimate numberOfMeals from quantityKg when numberOfMeals is missing")
    void testQuantityKgOnlyProvided() {
        FoodDonation donation = new FoodDonation();
        donation.setQuantityKg(20.0);
        donation.setUnit("KG");

        DonationService.normalizeQuantityAndUnit(donation);

        assertEquals(20.0, donation.getQuantityKg(), 0.01);
        assertEquals(50, donation.getNumberOfMeals());
    }

    @Test
    @DisplayName("Should reject zero or negative quantity with BadRequestException")
    void testZeroOrNegativeQuantityThrowsBadRequestException() {
        FoodDonation donation1 = new FoodDonation();
        donation1.setQuantityKg(0.0);
        assertThrows(BadRequestException.class, () -> DonationService.normalizeQuantityAndUnit(donation1));

        FoodDonation donation2 = new FoodDonation();
        donation2.setQuantityKg(-5.0);
        assertThrows(BadRequestException.class, () -> DonationService.normalizeQuantityAndUnit(donation2));

        FoodDonation donation3 = new FoodDonation();
        donation3.setNumberOfMeals(0);
        assertThrows(BadRequestException.class, () -> DonationService.normalizeQuantityAndUnit(donation3));
    }

    @Test
    @DisplayName("Should reject missing quantity and missing numberOfMeals")
    void testMissingQuantityAndMealsThrowsBadRequestException() {
        FoodDonation donation = new FoodDonation();
        assertThrows(BadRequestException.class, () -> DonationService.normalizeQuantityAndUnit(donation));
    }
}