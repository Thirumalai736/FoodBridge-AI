package com.foodbridge.auth.repository;

import com.foodbridge.auth.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<AppUser> findByUsernameIgnoreCase(String username);
    Optional<AppUser> findFirstByPhone(String phone);
    
    boolean existsByUsernameIgnoreCase(String username);
    
    Optional<AppUser> findByResetTokenHash(String resetTokenHash);
    
    Optional<AppUser> findByRegistrationNumberIgnoreCase(
            String registrationNumber
    );

    boolean existsByRegistrationNumberIgnoreCase(
            String registrationNumber
    );
}
