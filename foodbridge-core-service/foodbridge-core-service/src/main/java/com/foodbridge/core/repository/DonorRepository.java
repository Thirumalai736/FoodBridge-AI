package com.foodbridge.core.repository;

import com.foodbridge.core.entity.Donor;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DonorRepository extends MongoRepository<Donor, Long> {

    Optional<Donor> findByUserId(Long userId);
}
