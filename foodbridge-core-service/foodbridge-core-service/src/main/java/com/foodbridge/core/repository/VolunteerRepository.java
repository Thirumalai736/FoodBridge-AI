package com.foodbridge.core.repository;

import com.foodbridge.core.entity.Volunteer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VolunteerRepository extends MongoRepository<Volunteer, Long> {

    Optional<Volunteer> findByUserId(Long userId);
    List<Volunteer> findByIsAvailableTrue();
}
