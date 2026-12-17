package com.foodbridge.core.repository;

import com.foodbridge.core.entity.VolunteerAssignment;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VolunteerAssignmentRepository extends MongoRepository<VolunteerAssignment, Long> {

    List<VolunteerAssignment> findByVolunteerId(Long volunteerId);
    Optional<VolunteerAssignment> findFirstByVolunteerIdAndStatus(Long volunteerId, String status);
    List<VolunteerAssignment> findByVolunteerUserId(Long volunteerUserId);
    Optional<VolunteerAssignment> findFirstByVolunteerUserIdAndStatus(Long volunteerUserId, String status);
    List<VolunteerAssignment> findByNgoId(Long ngoId);
    List<VolunteerAssignment> findByDonationId(Long donationId);
    List<VolunteerAssignment> findByVolunteerUserIdAndStatusIn(Long volunteerUserId, List<String> statuses);
    List<VolunteerAssignment> findByVolunteerIdAndStatusIn(Long volunteerId, List<String> statuses);
    Optional<VolunteerAssignment> findFirstByVolunteerUserIdAndStatusIn(Long volunteerUserId, List<String> statuses);
    Optional<VolunteerAssignment> findFirstByVolunteerIdAndStatusIn(Long volunteerId, List<String> statuses);
    List<VolunteerAssignment> findByStatusAndExpiresAtBefore(String status, java.time.LocalDateTime time);
    List<VolunteerAssignment> findByStatusIgnoreCaseAndExpiresAtBefore(String status, java.time.LocalDateTime time);
    List<VolunteerAssignment> findByStatusInAndExpiresAtBefore(List<String> statuses, java.time.LocalDateTime time);
}

