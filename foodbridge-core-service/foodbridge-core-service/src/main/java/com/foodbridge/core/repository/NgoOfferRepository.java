package com.foodbridge.core.repository;

import com.foodbridge.core.entity.NgoOffer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface NgoOfferRepository extends MongoRepository<NgoOffer, Long> {

    List<NgoOffer> findByDonationId(Long donationId);

    List<NgoOffer> findByNgoUserIdAndStatus(Long ngoUserId, String status);

    List<NgoOffer> findByNgoIdAndStatus(Long ngoId, String status);

    List<NgoOffer> findByStatusAndExpiresAtBefore(String status, LocalDateTime time);

    Optional<NgoOffer> findFirstByDonationIdAndStatus(Long donationId, String status);

    Optional<NgoOffer> findFirstByDonationIdAndNgoUserIdAndStatus(Long donationId, Long ngoUserId, String status);

    Optional<NgoOffer> findFirstByDonationIdAndNgoIdAndStatus(Long donationId, Long ngoId, String status);
}
