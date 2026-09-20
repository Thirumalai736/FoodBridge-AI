package com.foodbridge.core.repository;

import com.foodbridge.core.entity.Ngo;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface NgoRepository extends MongoRepository<Ngo, Long> {

    Optional<Ngo> findByUserId(Long userId);
}
