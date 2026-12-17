package com.foodbridge.core.config;

import com.foodbridge.core.entity.Donor;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.repository.DonorRepository;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import com.foodbridge.core.util.IdGenerator;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private final DonorRepository donorRepository;
    private final NgoRepository ngoRepository;
    private final VolunteerRepository volunteerRepository;
    private final FoodDonationRepository foodDonationRepository;

    public DemoDataSeeder(DonorRepository donorRepository,
                          NgoRepository ngoRepository,
                          VolunteerRepository volunteerRepository,
                          FoodDonationRepository foodDonationRepository) {
        this.donorRepository = donorRepository;
        this.ngoRepository = ngoRepository;
        this.volunteerRepository = volunteerRepository;
        this.foodDonationRepository = foodDonationRepository;
    }

    @Override
    public void run(String... args) {
        long donorCount = donorRepository.count();
        long ngoCount = ngoRepository.count();
        long volunteerCount = volunteerRepository.count();
        long donationCount = foodDonationRepository.count();

        if (donorCount == 0) {
            donorRepository.saveAll(buildDonors());
        }

        if (ngoCount == 0) {
            ngoRepository.saveAll(buildNgos());
        }

        if (volunteerCount == 0) {
            volunteerRepository.saveAll(buildVolunteers());
        }

        if (donationCount < 90) {
            List<FoodDonation> donations = buildDonations();
            if (!donations.isEmpty()) {
                foodDonationRepository.saveAll(donations);
            }
        }
    }

    private List<Donor> buildDonors() {
        List<Donor> donors = new ArrayList<>();

        donors.add(new Donor(IdGenerator.nextId(), 101L, "GreenLeaf Foods", "HOTEL", "Asha Menon", "+91 90001 00001", "asha@greenleaf.in", "12, Anna Salai, Chennai", "Chennai", 13.0827, 80.2707, 4.8));
        donors.add(new Donor(IdGenerator.nextId(), 102L, "Bharat Catering Co.", "CATERING", "Raghav Iyer", "+91 90001 00002", "raghav@bharatcatering.in", "19, MG Road, Bengaluru", "Bengaluru", 12.9716, 77.5946, 4.7));
        donors.add(new Donor(IdGenerator.nextId(), 103L, "Sunrise School Mess", "EDUCATIONAL_INSTITUTION", "Nisha Rao", "+91 90001 00003", "nisha@sunriseschool.in", "42, Residency Road, Hyderabad", "Hyderabad", 17.3850, 78.4867, 4.6));
        donors.add(new Donor(IdGenerator.nextId(), 104L, "City Mart Supermarket", "RETAIL", "Vikram Sethi", "+91 90001 00004", "vikram@citymart.in", "8, Brigade Road, Bengaluru", "Bengaluru", 12.9716, 77.5946, 4.9));
        donors.add(new Donor(IdGenerator.nextId(), 105L, "Horizon Hospital Kitchen", "HEALTHCARE", "Meera Joshi", "+91 90001 00005", "meera@horizonhospital.in", "7, M G Road, Kochi", "Kochi", 9.9312, 76.2673, 4.5));

        return donors;
    }

    private List<Ngo> buildNgos() {
        List<Ngo> ngos = new ArrayList<>();

        ngos.add(Ngo.builder()
                .id(IdGenerator.nextId())
                .userId(201L)
                .ngoName("ABC Food Foundation")
                .registrationNumber("NGO-10001")
                .contactPerson("John Kumar")
                .phone("+91 98765 43210")
                .email("abc@example.org")
                .address("14, T Nagar, Chennai")
                .city("Chennai")
                .capacityKg(250.0)
                .verificationStatus("APPROVED")
                .latitude(13.0475)
                .longitude(80.2090)
                .acceptedFoodTypes(List.of("Rice", "Curries", "Bread", "Snacks", "Fruit"))
                .build());

        ngos.add(Ngo.builder()
                .id(IdGenerator.nextId())
                .userId(202L)
                .ngoName("Helping Hands Trust")
                .registrationNumber("NGO-10002")
                .contactPerson("Priya Sharma")
                .phone("+91 98765 43211")
                .email("helping@example.org")
                .address("28, Koramangala, Bengaluru")
                .city("Bengaluru")
                .capacityKg(420.0)
                .verificationStatus("APPROVED")
                .latitude(12.9352)
                .longitude(77.6245)
                .acceptedFoodTypes(List.of("Vegetarian Meals", "Packets", "Fruit", "Bakery"))
                .build());

        ngos.add(Ngo.builder()
                .id(IdGenerator.nextId())
                .userId(203L)
                .ngoName("Aahar Care Society")
                .registrationNumber("NGO-10003")
                .contactPerson("Vikram Singh")
                .phone("+91 98765 43212")
                .email("aahar@example.org")
                .address("88, Banjara Hills, Hyderabad")
                .city("Hyderabad")
                .capacityKg(310.0)
                .verificationStatus("ACTIVE")
                .latitude(17.4065)
                .longitude(78.4772)
                .acceptedFoodTypes(List.of("Rice", "Daal", "Curry", "Bread"))
                .build());

        ngos.add(Ngo.builder()
                .id(IdGenerator.nextId())
                .userId(204L)
                .ngoName("Community Food Care")
                .registrationNumber("NGO-10004")
                .contactPerson("Suthan SV")
                .phone("+91 98423 40839")
                .email("sakthiprabu0706@gmail.com")
                .address("51, Peelamedu, Coimbatore")
                .city("Coimbatore")
                .capacityKg(180.0)
                .verificationStatus("APPROVED")
                .latitude(11.0168)
                .longitude(76.9558)
                .acceptedFoodTypes(List.of("Meals", "Fruit", "Drinks", "Snacks"))
                .build());

        return ngos;
    }

    private List<Volunteer> buildVolunteers() {
        List<Volunteer> volunteers = new ArrayList<>();

        volunteers.add(new Volunteer(IdGenerator.nextId(), 301L, "Arun Prasad", "+91 90000 10001", "arun.prasad@example.com", "BIKE", "TN09AB1234", true, 4.9, 13.0671, 80.2376));
        volunteers.add(new Volunteer(IdGenerator.nextId(), 302L, "Deepa Nair", "+91 90000 10002", "deepa.nair@example.com", "AUTO", "KA05CD4321", true, 4.7, 12.9141, 77.6101));
        volunteers.add(new Volunteer(IdGenerator.nextId(), 303L, "Karthik Iyer", "+91 90000 10003", "karthik.iyer@example.com", "VAN", "TS07EF8765", false, 4.8, 17.4239, 78.4884));
        volunteers.add(new Volunteer(IdGenerator.nextId(), 304L, "Sana Mirza", "+91 90000 10004", "sana.mirza@example.com", "BIKE", "KL01GH3456", true, 4.6, 9.9312, 76.2673));

        return volunteers;
    }

    private List<FoodDonation> buildDonations() {
        List<FoodDonation> donations = new ArrayList<>();

        String[] foodNames = {
                "Vegetable Biryani", "Mixed Rice Meals", "Fresh Fruit Boxes", "Paneer Wraps",
                "Soup & Bread", "Salad Packs", "Curry Rice Combo", "Cookie & Snack Packs",
                "Dal & Flatbread", "Roasted Veggie Tray", "Protein Salad", "Breakfast Boxes",
                "Fresh Yogurt Cups", "Fruit Parfait", "Mini Sandwich Packs", "Pasta Bowl",
                "Sambar Rice", "Pav Bhaji Mix", "Chapati & Curry", "Vegetable Khichdi"
        };

        String[] donorNames = {
                "GreenLeaf Foods", "Bharat Catering Co.", "Sunrise School Mess", "City Mart Supermarket",
                "Horizon Hospital Kitchen", "Metro Hotel Group", "Riverside Café", "North Star Bakery",
                "Urban Pantry", "Golden Meals Ltd.", "Arena Events", "FreshBite Foods"
        };

        String[] ngoNames = {
                "ABC Food Foundation", "Helping Hands Trust", "Aahar Care Society", "Community Food Care",
                "Care Connect NGO", "Namma Oor Kaimangal", "Feed Forward Chennai", "Sustainable Meals India"
        };

        int[] quantities = {18, 22, 26, 31, 35, 42, 50, 27, 39, 45, 33, 24, 48, 29, 36, 41, 44, 32, 28, 38,
                54, 60, 47, 52, 64, 57, 49, 71, 58, 62, 46, 55, 68, 75, 63, 59, 72, 66, 78, 81,
                53, 56, 61, 69, 73, 48, 51, 67, 74, 82, 88, 76, 58, 65, 70, 83, 90, 77, 62, 79,
                86, 94, 68, 71, 84, 89, 96, 72, 61, 59, 80, 91, 87, 73, 78, 85, 92, 97, 74, 69,
                83, 95, 88, 76, 82, 90, 98, 102, 89, 80, 91, 99, 104, 93, 86, 97, 108, 110, 101, 92};
        double[] ratings = {4.4, 4.6, 4.7, 4.8, 4.9, 4.5, 4.3, 4.8, 4.6, 4.9, 4.7, 4.5, 4.8, 4.4, 4.7, 4.9, 4.6, 4.8, 4.5, 4.7,
                4.9, 4.8, 4.6, 4.7, 4.5, 4.9, 4.8, 4.7, 4.6, 4.9, 4.5, 4.8, 4.7, 4.4, 4.9, 4.8, 4.6, 4.7, 4.5, 4.8,
                4.9, 4.7, 4.6, 4.8, 4.5, 4.9, 4.7, 4.6, 4.8, 4.5, 4.9, 4.7, 4.8, 4.6, 4.9, 4.5, 4.7, 4.8, 4.6, 4.9,
                4.7, 4.8, 4.5, 4.6, 4.9, 4.7, 4.8, 4.6, 4.9, 4.5, 4.7, 4.8, 4.9, 4.6, 4.8, 4.5, 4.7, 4.9, 4.8, 4.6,
                4.7, 4.9, 4.8, 4.5, 4.6, 4.9, 4.7, 4.8, 4.6, 4.9, 4.5, 4.7, 4.8, 4.9, 4.6, 4.8, 4.7, 4.5, 4.9, 4.8};

        LocalDateTime base = LocalDateTime.of(2025, 1, 3, 9, 0);
        int donationIndex = 0;
        for (int month = 1; month <= 12; month++) {
            int monthCount = 7 + ((month * 2) % 6);
            for (int week = 0; week < monthCount; week++) {
                int idx = donationIndex % quantities.length;
                LocalDateTime createdAt = base.withMonth(month)
                        .withDayOfMonth(Math.min(28, 5 + week * 2))
                        .plusHours((week % 5) * 3)
                        .plusMinutes((month + week) * 7);

                FoodDonation donation = new FoodDonation();
                donation.setId(IdGenerator.nextId());
                donation.setDonorId(100L + donationIndex);
                donation.setDonorName(donorNames[donationIndex % donorNames.length]);
                donation.setFoodName(foodNames[donationIndex % foodNames.length]);
                donation.setCategory((donationIndex + month) % 3 == 0 ? "MEAL" : (donationIndex + month) % 3 == 1 ? "SNACK" : "FRUIT");
                donation.setFoodType((donationIndex + month) % 2 == 0 ? "COOKED_FOOD" : "READY_TO_EAT");
                donation.setMealType((donationIndex + month) % 4 == 0 ? "DINNER" : (donationIndex + month) % 4 == 1 ? "LUNCH" : "BREAKFAST");
                donation.setPackagingType((donationIndex + month) % 2 == 0 ? "CONTAINER" : "BOX");
                donation.setFoodCondition((donationIndex + month) % 5 == 0 ? "GOOD" : "EXCELLENT");
                donation.setQuantityKg((double) quantities[idx]);
                donation.setNumberOfMeals(quantities[idx] * 2);
                donation.setUnit("kg");
                donation.setPickupAddress("" + (15 + donationIndex) + ", Main Road, " + (month % 4 == 0 ? "Chennai" : month % 4 == 1 ? "Bengaluru" : month % 4 == 2 ? "Hyderabad" : "Coimbatore"));
                donation.setLatitude(12.9 + ((donationIndex + month) % 5) * 0.7);
                donation.setLongitude(77.5 + ((donationIndex + month) % 4) * 0.6);
                donation.setPreparedTime(createdAt.minusHours(3).toString());
                donation.setExpiryHours(5 + ((donationIndex + month) % 5));
                donation.setStorageCondition((donationIndex + month) % 2 == 0 ? "REFRIGERATED" : "AMBIENT");
                donation.setFreshnessScore(80.0 + ((donationIndex + month) % 6) * 3.5);
                donation.setSafetyScore(82.0 + ((donationIndex + month) % 7) * 2.5);
                donation.setAiAnalysisResult("SAFE_FOR_DISTRIBUTION");
                donation.setSafetyStatus("SAFE");
                donation.setAssessmentStatus("APPROVED");
                donation.setAssessmentType("AI_ASSISTED");
                donation.setConfidenceScore(0.86 + ((donationIndex + month) % 6) * 0.02);
                donation.setSafeWindowHours(4.5 + ((donationIndex + month) % 5));
                donation.setRecommendation("Distribute within the next 2 hours");
                donation.setEstimatedSafeUntil(createdAt.plusHours(6).toString());
                donation.setSafetyNotes("Well packed and suitable for redistribution");
                donation.setTempCelsius(4.2 + ((donationIndex + month) % 4) * 0.8);
                donation.setPhLevel(5.0 + ((donationIndex + month) % 3) * 0.3);
                donation.setOdorGrade(4 + ((donationIndex + month) % 2));
                donation.setVisualAppearanceGrade(4 + ((donationIndex + month) % 3));
                donation.setStatus((donationIndex + month) % 4 == 0 ? "DELIVERED" : (donationIndex + month) % 4 == 1 ? "IN_TRANSIT" : (donationIndex + month) % 4 == 2 ? "PICKED_UP" : "CREATED");
                donation.setClaimedNgoId(200L + ((donationIndex + month) % 8));
                donation.setClaimedNgoName(ngoNames[donationIndex % ngoNames.length]);
                donation.setCreatedAt(createdAt);
                donation.setUpdatedAt(createdAt.plusMinutes(30 + (donationIndex % 4) * 15));
                donation.setOutcomeRecorded((donationIndex + month) % 2 == 0);
                donation.setActualLeftoverKg((donationIndex + month) % 3 == 0 ? 1.2 : 0.8);
                donation.setRating(ratings[idx]);
                donation.setAverageRating(ratings[idx]);
                donations.add(donation);

                donationIndex++;
            }
        }

        while (donations.size() < 120) {
            int idx = donations.size() % quantities.length;
            LocalDateTime createdAt = base.plusMonths((donations.size() / 8) % 12).plusDays((donations.size() % 8) + 1).plusHours((donations.size() % 6) * 2);
            FoodDonation donation = new FoodDonation();
            donation.setId(IdGenerator.nextId());
            donation.setDonorId(100L + donations.size());
            donation.setDonorName(donorNames[donations.size() % donorNames.length]);
            donation.setFoodName(foodNames[donations.size() % foodNames.length]);
            donation.setCategory((donations.size() + 1) % 3 == 0 ? "MEAL" : (donations.size() + 1) % 3 == 1 ? "SNACK" : "FRUIT");
            donation.setFoodType((donations.size() + 2) % 2 == 0 ? "COOKED_FOOD" : "READY_TO_EAT");
            donation.setMealType((donations.size() + 3) % 4 == 0 ? "DINNER" : (donations.size() + 3) % 4 == 1 ? "LUNCH" : "BREAKFAST");
            donation.setPackagingType((donations.size() + 4) % 2 == 0 ? "CONTAINER" : "BOX");
            donation.setFoodCondition((donations.size() + 5) % 5 == 0 ? "GOOD" : "EXCELLENT");
            donation.setQuantityKg((double) quantities[idx]);
            donation.setNumberOfMeals(quantities[idx] * 2);
            donation.setUnit("kg");
            donation.setPickupAddress("" + (20 + donations.size()) + ", Main Road, " + ((donations.size() + 2) % 4 == 0 ? "Chennai" : (donations.size() + 2) % 4 == 1 ? "Bengaluru" : (donations.size() + 2) % 4 == 2 ? "Hyderabad" : "Coimbatore"));
            donation.setLatitude(12.9 + ((donations.size() + 3) % 5) * 0.7);
            donation.setLongitude(77.5 + ((donations.size() + 4) % 4) * 0.6);
            donation.setPreparedTime(createdAt.minusHours(3).toString());
            donation.setExpiryHours(5 + ((donations.size() + 6) % 5));
            donation.setStorageCondition((donations.size() + 7) % 2 == 0 ? "REFRIGERATED" : "AMBIENT");
            donation.setFreshnessScore(80.0 + ((donations.size() + 8) % 6) * 3.5);
            donation.setSafetyScore(82.0 + ((donations.size() + 9) % 7) * 2.5);
            donation.setAiAnalysisResult("SAFE_FOR_DISTRIBUTION");
            donation.setSafetyStatus("SAFE");
            donation.setAssessmentStatus("APPROVED");
            donation.setAssessmentType("AI_ASSISTED");
            donation.setConfidenceScore(0.86 + ((donations.size() + 10) % 6) * 0.02);
            donation.setSafeWindowHours(4.5 + ((donations.size() + 11) % 5));
            donation.setRecommendation("Distribute within the next 2 hours");
            donation.setEstimatedSafeUntil(createdAt.plusHours(6).toString());
            donation.setSafetyNotes("Well packed and suitable for redistribution");
            donation.setTempCelsius(4.2 + ((donations.size() + 12) % 4) * 0.8);
            donation.setPhLevel(5.0 + ((donations.size() + 13) % 3) * 0.3);
            donation.setOdorGrade(4 + ((donations.size() + 14) % 2));
            donation.setVisualAppearanceGrade(4 + ((donations.size() + 15) % 3));
            donation.setStatus((donations.size() + 16) % 4 == 0 ? "DELIVERED" : (donations.size() + 16) % 4 == 1 ? "IN_TRANSIT" : (donations.size() + 16) % 4 == 2 ? "PICKED_UP" : "CREATED");
            donation.setClaimedNgoId(200L + ((donations.size() + 17) % 8));
            donation.setClaimedNgoName(ngoNames[donations.size() % ngoNames.length]);
            donation.setCreatedAt(createdAt);
            donation.setUpdatedAt(createdAt.plusMinutes(30 + (donations.size() % 4) * 15));
            donation.setOutcomeRecorded((donations.size() + 18) % 2 == 0);
            donation.setActualLeftoverKg((donations.size() + 19) % 3 == 0 ? 1.2 : 0.8);
            donation.setRating(ratings[idx]);
            donation.setAverageRating(ratings[idx]);
            donations.add(donation);
        }

        return donations;
    }
}
