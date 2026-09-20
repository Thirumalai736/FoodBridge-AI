package com.foodbridge.core.repository;

import com.foodbridge.core.entity.PredictionLog;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PredictionLogRepository extends MongoRepository<PredictionLog, Long> {
    List<PredictionLog> findByDonorIdOrderByCreatedAtDesc(Long donorId);
}
