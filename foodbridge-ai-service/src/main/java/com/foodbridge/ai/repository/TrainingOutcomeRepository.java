package com.foodbridge.ai.repository;

import com.foodbridge.ai.entity.TrainingOutcome;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TrainingOutcomeRepository extends MongoRepository<TrainingOutcome, String> {
    Optional<TrainingOutcome> findByOutcomeReference(String outcomeReference);
    boolean existsByOutcomeReference(String outcomeReference);
}
