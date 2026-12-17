package com.foodbridge.core.config;

import com.foodbridge.core.entity.Donor;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.repository.DonorRepository;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DemoDataSeederTest {

    @Mock
    private DonorRepository donorRepository;

    @Mock
    private NgoRepository ngoRepository;

    @Mock
    private VolunteerRepository volunteerRepository;

    @Mock
    private FoodDonationRepository foodDonationRepository;

    @InjectMocks
    private DemoDataSeeder seeder;

    @Test
    void seedsCoreCollectionsWhenEmpty() {
        when(donorRepository.count()).thenReturn(0L);
        when(ngoRepository.count()).thenReturn(0L);
        when(volunteerRepository.count()).thenReturn(0L);
        when(foodDonationRepository.count()).thenReturn(0L);

        seeder.run();

        verify(donorRepository).saveAll(anyList());
        verify(ngoRepository).saveAll(anyList());
        verify(volunteerRepository).saveAll(anyList());
        verify(foodDonationRepository).saveAll(anyList());
    }

    @Test
    void seedsMissingDonationHistoryWhenDatasetIsTooSmall() {
        when(donorRepository.count()).thenReturn(5L);
        when(ngoRepository.count()).thenReturn(7L);
        when(volunteerRepository.count()).thenReturn(8L);
        when(foodDonationRepository.count()).thenReturn(75L);

        seeder.run();

        verify(donorRepository, never()).saveAll(anyList());
        verify(ngoRepository, never()).saveAll(anyList());
        verify(volunteerRepository, never()).saveAll(anyList());
        verify(foodDonationRepository).saveAll(anyList());
    }

    @Test
    void generatesDiverseMonthlyDonationHistory() throws Exception {
        Method buildDonations = DemoDataSeeder.class.getDeclaredMethod("buildDonations");
        buildDonations.setAccessible(true);

        @SuppressWarnings("unchecked")
        List<FoodDonation> donations = (List<FoodDonation>) buildDonations.invoke(seeder);

        assertEquals(12, donations.stream().map(d -> d.getCreatedAt().getMonthValue()).distinct().count());
        assertTrue(donations.size() >= 90, "Expected at least 90 donation records, but found " + donations.size());

        for (int month = 1; month <= 12; month++) {
            final int monthValue = month;
            long monthCount = donations.stream()
                    .filter(d -> d.getCreatedAt().getMonthValue() == monthValue)
                    .count();
            assertTrue(monthCount >= 6, "Expected at least 6 donation records for month " + monthValue + ", but found " + monthCount);
        }
    }

    @Test
    void skipsSeedingWhenAnalyticsHistoryIsAlreadySufficient() {
        when(donorRepository.count()).thenReturn(5L);
        when(ngoRepository.count()).thenReturn(7L);
        when(volunteerRepository.count()).thenReturn(8L);
        when(foodDonationRepository.count()).thenReturn(140L);

        seeder.run();

        verify(donorRepository, never()).saveAll(anyList());
        verify(ngoRepository, never()).saveAll(anyList());
        verify(volunteerRepository, never()).saveAll(anyList());
        verify(foodDonationRepository, never()).saveAll(anyList());
    }
}
