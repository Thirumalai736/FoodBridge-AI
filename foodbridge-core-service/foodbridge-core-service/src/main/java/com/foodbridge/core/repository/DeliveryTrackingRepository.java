package com.foodbridge.core.repository;

import com.foodbridge.core.entity.DeliveryTracking;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DeliveryTrackingRepository extends MongoRepository<DeliveryTracking, Long> {

    Optional<DeliveryTracking> findTopByPickupIdOrderByUpdatedAtDesc(Long pickupId);
    Optional<DeliveryTracking> findTopByDonationIdOrderByUpdatedAtDesc(Long donationId);
}
