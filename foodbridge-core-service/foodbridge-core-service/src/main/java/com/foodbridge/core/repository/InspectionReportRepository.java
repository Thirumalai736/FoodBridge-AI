package com.foodbridge.core.repository;

import com.foodbridge.core.entity.InspectionReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InspectionReportRepository extends MongoRepository<InspectionReport, Long> {

    List<InspectionReport> findByDonationId(Long donationId);
}
