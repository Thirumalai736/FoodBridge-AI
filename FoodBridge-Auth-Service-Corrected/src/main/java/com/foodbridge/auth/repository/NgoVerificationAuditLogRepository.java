package com.foodbridge.auth.repository;

import com.foodbridge.auth.entity.NgoVerificationAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NgoVerificationAuditLogRepository extends JpaRepository<NgoVerificationAuditLog, Long> {
    List<NgoVerificationAuditLog> findByNgoIdOrderByCreatedAtDesc(Long ngoId);
    List<NgoVerificationAuditLog> findAllByOrderByCreatedAtDesc();
}
