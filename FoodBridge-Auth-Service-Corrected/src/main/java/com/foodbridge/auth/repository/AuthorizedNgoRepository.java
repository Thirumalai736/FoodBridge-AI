package com.foodbridge.auth.repository;

import com.foodbridge.auth.entity.AuthorizedNgo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AuthorizedNgoRepository extends JpaRepository<AuthorizedNgo, Long> {
    Optional<AuthorizedNgo> findByRegistrationNumberIgnoreCase(String registrationNumber);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
}
