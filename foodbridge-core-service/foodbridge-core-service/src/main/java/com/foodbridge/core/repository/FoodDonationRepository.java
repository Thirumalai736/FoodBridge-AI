package com.foodbridge.core.repository;

import com.foodbridge.core.entity.FoodDonation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FoodDonationRepository extends MongoRepository<FoodDonation, Long> {

    List<FoodDonation> findByDonorId(Long donorId);
    List<FoodDonation> findByStatus(String status);
    List<FoodDonation> findByStatusIn(List<String> statuses);
    List<FoodDonation> findByClaimedNgoId(Long claimedNgoId);
}
