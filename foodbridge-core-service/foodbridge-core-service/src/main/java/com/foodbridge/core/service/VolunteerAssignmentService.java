package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.dto.VolunteerDTOs.VolunteerAssignmentDTO;
import com.foodbridge.core.entity.*;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import java.util.stream.Collectors;

@Service
public class VolunteerAssignmentService {

    private static final Logger log = LoggerFactory.getLogger(VolunteerAssignmentService.class);

    private final VolunteerAssignmentRepository assignmentRepository;
    private final VolunteerRepository volunteerRepository;
    private final FoodDonationRepository donationRepository;
    private final NgoRepository ngoRepository;
    private final GoogleMapsService mapsService;
    private final NotificationService notificationService;
    private final AuthServiceClient authServiceClient;
    private final MongoTemplate mongoTemplate;

    // Package-private constructor for unit tests
    VolunteerAssignmentService(VolunteerAssignmentRepository assignmentRepository,
                               VolunteerRepository volunteerRepository,
                               FoodDonationRepository donationRepository,
                               NgoRepository ngoRepository,
                               GoogleMapsService mapsService,
                               NotificationService notificationService,
                               AuthServiceClient authServiceClient) {
        this(assignmentRepository, volunteerRepository, donationRepository, ngoRepository, mapsService, notificationService, authServiceClient, null);
    }

    @Autowired
    public VolunteerAssignmentService(VolunteerAssignmentRepository assignmentRepository,
                                      VolunteerRepository volunteerRepository,
                                      FoodDonationRepository donationRepository,
                                      NgoRepository ngoRepository,
                                      GoogleMapsService mapsService,
                                      NotificationService notificationService,
                                      AuthServiceClient authServiceClient,
                                      @Autowired(required = false) MongoTemplate mongoTemplate) {
        this.assignmentRepository = assignmentRepository;
        this.volunteerRepository = volunteerRepository;
        this.donationRepository = donationRepository;
        this.ngoRepository = ngoRepository;
        this.mapsService = mapsService;
        this.notificationService = notificationService;
        this.authServiceClient = authServiceClient;
        this.mongoTemplate = mongoTemplate;
    }

    private long generateUniqueId() {
        long id = UUID.randomUUID().getMostSignificantBits() & Long.MAX_VALUE;
        return id == 0 ? System.currentTimeMillis() : id;
    }

    private boolean hasActiveDelivery(Volunteer v) {
        Long userId = v.getUserId() != null ? v.getUserId() : v.getId();
        List<VolunteerAssignment> list = assignmentRepository.findByVolunteerUserId(userId);
        if (list == null || list.isEmpty()) {
            list = assignmentRepository.findByVolunteerId(userId);
        }
        if (list != null) {
            return list.stream().anyMatch(a ->
                    "PENDING".equalsIgnoreCase(a.getStatus()) ||
                    "ACCEPTED".equalsIgnoreCase(a.getStatus()) ||
                    "IN_PROGRESS".equalsIgnoreCase(a.getStatus()) ||
                    "PICKED_UP".equalsIgnoreCase(a.getStatus()) ||
                    "EN_ROUTE_TO_DONOR".equalsIgnoreCase(a.getStatus()) ||
                    "AT_DONOR".equalsIgnoreCase(a.getStatus()) ||
                    "IN_TRANSIT".equalsIgnoreCase(a.getStatus()) ||
                    "AT_NGO".equalsIgnoreCase(a.getStatus())
            );
        }
        return false;
    }

    public Optional<VolunteerAssignment> triggerAutoAllocation(FoodDonation donation, Ngo ngo) {
        return triggerAutoAllocation(donation, ngo, Collections.emptySet());
    }

    public Optional<VolunteerAssignment> triggerAutoAllocation(FoodDonation donation, Ngo ngo, Set<Long> excludedVolunteerUserIds) {
        if (donation == null || ngo == null) {
            return Optional.empty();
        }
        if (donation.getLatitude() == null || donation.getLongitude() == null) {
            return Optional.empty();
        }

        List<Volunteer> availableVolunteers = volunteerRepository.findByIsAvailableTrue();

        if (availableVolunteers == null || availableVolunteers.isEmpty()) {
            List<Map<String, Object>> authVolunteers = authServiceClient.getUsersByRole("VOLUNTEER");
            if (authVolunteers != null && !authVolunteers.isEmpty()) {
                for (Map<String, Object> u : authVolunteers) {
                    Number uIdNum = (Number) u.get("id");
                    if (uIdNum != null) {
                        Long uId = uIdNum.longValue();
                        if (volunteerRepository.findByUserId(uId).isEmpty() && volunteerRepository.findById(uId).isEmpty()) {
                            String name = (String) u.get("fullName");
                            String phone = (String) u.get("phone");
                            String email = (String) u.get("email");
                            String vehicleType = (String) u.get("vehicleType");
                            String vehicleNumber = (String) u.get("vehicleNumber");
                            Double lat = u.get("latitude") != null ? ((Number) u.get("latitude")).doubleValue() : null;
                            Double lng = u.get("longitude") != null ? ((Number) u.get("longitude")).doubleValue() : null;

                            // Only register if coordinates and phone exist
                            if (lat != null && lng != null && phone != null && !phone.isBlank()) {
                                Volunteer v = Volunteer.builder()
                                        .id(uId)
                                        .userId(uId)
                                        .fullName(name != null ? name : "Volunteer Courier")
                                        .phone(phone)
                                        .email(email != null ? email : "")
                                        .vehicleType(vehicleType != null ? vehicleType : "TWO_WHEELER")
                                        .vehicleNumber(vehicleNumber)
                                        .isAvailable(true)
                                        .trustScore(100.0)
                                        .latitude(lat)
                                        .longitude(lng)
                                        .build();
                                volunteerRepository.save(v);
                            }
                        }
                    }
                }
                availableVolunteers = volunteerRepository.findByIsAvailableTrue();
            }
        }

        if (availableVolunteers == null || availableVolunteers.isEmpty()) {
            return Optional.empty();
        }

        List<Volunteer> eligibleVolunteers = availableVolunteers.stream()
                .filter(v -> v != null && Boolean.TRUE.equals(v.getIsAvailable()))
                .filter(v -> v.getLatitude() != null && v.getLongitude() != null)
                .filter(v -> excludedVolunteerUserIds == null || (!excludedVolunteerUserIds.contains(v.getUserId()) && !excludedVolunteerUserIds.contains(v.getId())))
                .filter(v -> !hasActiveDelivery(v))
                .collect(Collectors.toList());

        if (eligibleVolunteers.isEmpty()) {
            return Optional.empty();
        }

        List<Volunteer> sortedCandidates = eligibleVolunteers.stream()
                .sorted((v1, v2) -> {
                    double d1 = mapsService.calculateDistance(v1.getLatitude(), v1.getLongitude(), donation.getLatitude(), donation.getLongitude());
                    double d2 = mapsService.calculateDistance(v2.getLatitude(), v2.getLongitude(), donation.getLatitude(), donation.getLongitude());
                    return Double.compare(d1, d2);
                })
                .collect(Collectors.toList());

        for (Volunteer candidate : sortedCandidates) {
            Volunteer vol;
            if (mongoTemplate != null) {
                Query query = new Query(Criteria.where("id").is(candidate.getId()).and("isAvailable").is(true));
                Update update = new Update().set("isAvailable", false);
                FindAndModifyOptions options = new FindAndModifyOptions().returnNew(true);
                vol = mongoTemplate.findAndModify(query, update, options, Volunteer.class);
                if (vol == null) {
                    continue; // Contended or unavailable, try next candidate
                }
            } else {
                candidate.setIsAvailable(false);
                vol = volunteerRepository.save(candidate);
            }

            double distanceKm = mapsService.calculateDistance(
                    vol.getLatitude(), vol.getLongitude(),
                    donation.getLatitude(), donation.getLongitude()
            );

            String prevDonationStatus = donation.getStatus();
            try {
                donation.setStatus("VOLUNTEER_ASSIGNED");
                donationRepository.save(donation);

                VolunteerAssignment assignment = VolunteerAssignment.builder()
                        .id(generateUniqueId())
                        .pickupId(donation.getId())
                        .donationId(donation.getId())
                        .ngoId(ngo.getId())
                        .volunteerId(vol.getId())
                        .volunteerUserId(vol.getUserId() != null ? vol.getUserId() : vol.getId())
                        .volunteerName(vol.getFullName())
                        .status("PENDING")
                        .foodName(donation.getFoodName())
                        .donorName(donation.getDonorName())
                        .donorAddress(donation.getPickupAddress())
                        .ngoName(ngo.getNgoName())
                        .ngoAddress(ngo.getAddress())
                        .distanceKm(distanceKm)
                        .eta(Math.round(distanceKm * 5) + " mins")
                        .assignedAt(LocalDateTime.now())
                        .expiresAt(LocalDateTime.now().plusSeconds(100))
                        .scheduledPickupTime(donation.getScheduledPickupTime())
                        .pickupWindowStart(donation.getPickupWindowStart())
                        .pickupWindowEnd(donation.getPickupWindowEnd())
                        .routingNotes(donation.getRoutingNotes())
                        .build();

                VolunteerAssignment saved = assignmentRepository.save(assignment);

                Long notifUserId = vol.getUserId() != null ? vol.getUserId() : vol.getId();
                if (notifUserId != null) {
                    notificationService.sendNotification(
                            notifUserId,
                            "VOLUNTEER",
                            "New Pickup Dispatch Request 🛵",
                            "New rescue task for " + donation.getFoodName() + " (" + donation.getQuantityKg() + "kg). Accept within 100 seconds!",
                            "ASSIGNMENT_DISPATCH",
                            donation.getId()
                    );
                }

                return Optional.of(saved);
            } catch (Exception e) {
                log.error("Failed to persist assignment for donation {}, executing atomic rollback: {}", donation.getId(), e.getMessage());
                // Rollback both volunteer reservation and donation status
                if (mongoTemplate != null) {
                    Query rollbackQuery = new Query(Criteria.where("id").is(vol.getId()));
                    Update rollbackUpdate = new Update().set("isAvailable", true);
                    mongoTemplate.updateFirst(rollbackQuery, rollbackUpdate, Volunteer.class);
                } else {
                    vol.setIsAvailable(true);
                    volunteerRepository.save(vol);
                }

                if (prevDonationStatus != null) {
                    donation.setStatus(prevDonationStatus);
                    donationRepository.save(donation);
                }
                throw e;
            }
        }

        return Optional.empty();
    }

    public VolunteerAssignment acceptAssignment(Long assignmentId, Long volunteerUserId) {
        VolunteerAssignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found: " + assignmentId));

        if (volunteerUserId != null && assignment.getVolunteerUserId() != null && !assignment.getVolunteerUserId().equals(volunteerUserId) && !assignment.getVolunteerId().equals(volunteerUserId)) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden: Assignment belongs to another volunteer.");
        }

        if (!"PENDING".equalsIgnoreCase(assignment.getStatus())) {
            throw new BadRequestException("Assignment status is not PENDING. Current: " + assignment.getStatus());
        }

        assignment.setStatus("ACCEPTED");
        VolunteerAssignment updated = assignmentRepository.save(assignment);

        if (assignment.getDonationId() != null) {
            donationRepository.findById(assignment.getDonationId()).ifPresent(donation -> {
                donation.setStatus("VOLUNTEER_ACCEPTED");
                donationRepository.save(donation);

                if (assignment.getNgoId() != null) {
                    ngoRepository.findById(assignment.getNgoId()).ifPresent(ngo -> {
                        if (ngo.getUserId() != null) {
                            notificationService.sendNotification(
                                    ngo.getUserId(),
                                    "NGO",
                                    "Volunteer Accepted Rescue Task 🚚",
                                    "Volunteer " + (assignment.getVolunteerName() != null ? assignment.getVolunteerName() : "") +
                                            " accepted delivery for " + donation.getFoodName(),
                                    "VOLUNTEER_ACCEPTED",
                                    donation.getId()
                            );
                        }
                    });
                }

                if (donation.getDonorId() != null) {
                    notificationService.sendNotification(
                            donation.getDonorId(),
                            "DONOR",
                            "Volunteer En Route for Pickup 🚚",
                            "A volunteer has accepted pickup for your donation: " + donation.getFoodName(),
                            "VOLUNTEER_ACCEPTED",
                            donation.getId()
                    );
                }
            });
        }

        return updated;
    }

    public VolunteerAssignment rejectAssignment(Long assignmentId, Long volunteerUserId) {
        VolunteerAssignment assignment = assignmentRepository.findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found: " + assignmentId));

        if (volunteerUserId != null && assignment.getVolunteerUserId() != null && !assignment.getVolunteerUserId().equals(volunteerUserId) && !assignment.getVolunteerId().equals(volunteerUserId)) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden: Assignment belongs to another volunteer.");
        }

        assignment.setStatus("REJECTED");
        VolunteerAssignment saved = assignmentRepository.save(assignment);

        // Release rejected volunteer atomically
        Long volId = assignment.getVolunteerId() != null ? assignment.getVolunteerId() : assignment.getVolunteerUserId();
        if (volId != null) {
            if (mongoTemplate != null) {
                mongoTemplate.updateFirst(
                        Query.query(new Criteria().orOperator(Criteria.where("id").is(volId), Criteria.where("userId").is(volId))),
                        new Update().set("isAvailable", true),
                        Volunteer.class
                );
            }
            volunteerRepository.findById(volId).ifPresent(vol -> {
                vol.setIsAvailable(true);
                volunteerRepository.save(vol);
            });
            volunteerRepository.findByUserId(volId).ifPresent(vol -> {
                vol.setIsAvailable(true);
                volunteerRepository.save(vol);
            });
        }

        if (assignment.getDonationId() != null) {
            FoodDonation donation = donationRepository.findById(assignment.getDonationId()).orElse(null);
            if (donation != null) {
                // Collect all previously excluded volunteers for this donation
                Set<Long> excluded = assignmentRepository.findByDonationId(donation.getId()).stream()
                        .flatMap(a -> java.util.stream.Stream.of(a.getVolunteerUserId(), a.getVolunteerId()))
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());
                if (volId != null) {
                    excluded.add(volId);
                }

                Ngo ngo = assignment.getNgoId() != null ? ngoRepository.findById(assignment.getNgoId()).orElse(null) : null;
                if (ngo == null && donation.getClaimedNgoId() != null) {
                    ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                }

                Optional<VolunteerAssignment> newAssignment = Optional.empty();
                if (ngo != null) {
                    newAssignment = triggerAutoAllocation(donation, ngo, excluded);
                }

                if (newAssignment.isPresent()) {
                    VolunteerAssignment redispatched = newAssignment.get();
                    if (ngo != null && ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Volunteer Redispatched 🚚",
                                "Previous volunteer declined pickup. Reassigning volunteer " +
                                        (redispatched.getVolunteerName() != null ? redispatched.getVolunteerName() : "courier") +
                                        " for " + donation.getFoodName() + ".",
                                "VOLUNTEER_REDISPATCHED",
                                donation.getId()
                        );
                    }
                    if (donation.getDonorId() != null) {
                        notificationService.sendNotification(
                                donation.getDonorId(),
                                "DONOR",
                                "Volunteer Reassigned 🚚",
                                "Reassigning volunteer courier for your donation: " + donation.getFoodName() + ".",
                                "VOLUNTEER_REDISPATCHED",
                                donation.getId()
                        );
                    }
                } else {
                    donation.setStatus("WAITING_FOR_VOLUNTEER");
                    donationRepository.save(donation);

                    if (ngo != null && ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Volunteer Declined Pickup Request",
                                "The assigned volunteer declined pickup for " + assignment.getFoodName() + ". Waiting for other available volunteers.",
                                "WAITING_FOR_VOLUNTEER",
                                donation.getId()
                        );
                    }
                    if (donation.getDonorId() != null) {
                        notificationService.sendNotification(
                                donation.getDonorId(),
                                "DONOR",
                                "Waiting for Available Volunteers",
                                "The previous volunteer was unavailable for " + donation.getFoodName() + ". We are searching for another courier.",
                                "WAITING_FOR_VOLUNTEER",
                                donation.getId()
                        );
                    }
                }
            }
        }

        return saved;
    }

    @Scheduled(fixedRate = 10000)
    public void checkExpiredAssignments() {
        List<VolunteerAssignment> pendingList = assignmentRepository.findByStatusAndExpiresAtBefore("PENDING", LocalDateTime.now());

        for (VolunteerAssignment expired : pendingList) {
            expired.setStatus("EXPIRED");
            assignmentRepository.save(expired);

            Long volId = expired.getVolunteerId() != null ? expired.getVolunteerId() : expired.getVolunteerUserId();
            if (volId != null) {
                if (mongoTemplate != null) {
                    mongoTemplate.updateFirst(
                            Query.query(new Criteria().orOperator(Criteria.where("id").is(volId), Criteria.where("userId").is(volId))),
                            new Update().set("isAvailable", true),
                            Volunteer.class
                    );
                }
                volunteerRepository.findById(volId).ifPresent(vol -> {
                    vol.setIsAvailable(true);
                    volunteerRepository.save(vol);
                });
                volunteerRepository.findByUserId(volId).ifPresent(vol -> {
                    vol.setIsAvailable(true);
                    volunteerRepository.save(vol);
                });
            }

            if (expired.getDonationId() != null) {
                FoodDonation donation = donationRepository.findById(expired.getDonationId()).orElse(null);
                if (donation != null) {
                    Set<Long> excluded = assignmentRepository.findByDonationId(donation.getId()).stream()
                            .flatMap(a -> java.util.stream.Stream.of(a.getVolunteerUserId(), a.getVolunteerId()))
                            .filter(Objects::nonNull)
                            .collect(Collectors.toSet());
                    if (volId != null) {
                        excluded.add(volId);
                    }

                    Ngo ngo = expired.getNgoId() != null ? ngoRepository.findById(expired.getNgoId()).orElse(null) : null;
                    if (ngo == null && donation.getClaimedNgoId() != null) {
                        ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                    }

                    Optional<VolunteerAssignment> newAssignment = Optional.empty();
                    if (ngo != null) {
                        newAssignment = triggerAutoAllocation(donation, ngo, excluded);
                    }

                    if (newAssignment.isPresent()) {
                        VolunteerAssignment redispatched = newAssignment.get();
                        if (ngo != null && ngo.getUserId() != null) {
                            notificationService.sendNotification(
                                    ngo.getUserId(),
                                    "NGO",
                                    "Volunteer Redispatched 🚚",
                                    "Previous dispatch request timed out. Reassigning volunteer " +
                                            (redispatched.getVolunteerName() != null ? redispatched.getVolunteerName() : "courier") +
                                            " for " + donation.getFoodName() + ".",
                                    "VOLUNTEER_REDISPATCHED",
                                    donation.getId()
                            );
                        }
                        if (donation.getDonorId() != null) {
                            notificationService.sendNotification(
                                    donation.getDonorId(),
                                    "DONOR",
                                    "Volunteer Reassigned 🚚",
                                    "Reassigning volunteer courier for your donation: " + donation.getFoodName() + ".",
                                    "VOLUNTEER_REDISPATCHED",
                                    donation.getId()
                            );
                        }
                    } else {
                        donation.setStatus("WAITING_FOR_VOLUNTEER");
                        donationRepository.save(donation);

                        if (ngo != null && ngo.getUserId() != null) {
                            notificationService.sendNotification(
                                    ngo.getUserId(),
                                    "NGO",
                                    "Pickup Dispatch Request Expired",
                                    "The pickup dispatch request for " + expired.getFoodName() + " timed out. Waiting for available volunteers.",
                                    "WAITING_FOR_VOLUNTEER",
                                    donation.getId()
                            );
                        }
                        if (donation.getDonorId() != null) {
                            notificationService.sendNotification(
                                    donation.getDonorId(),
                                    "DONOR",
                                    "Waiting for Available Volunteers",
                                    "The dispatch request for " + donation.getFoodName() + " timed out. We are searching for another courier.",
                                    "WAITING_FOR_VOLUNTEER",
                                    donation.getId()
                            );
                        }
                    }
                }
            }
        }
    }

    public VolunteerAssignmentDTO mapToDTO(VolunteerAssignment assignment) {
        DateTimeFormatter formatter = DateTimeFormatter.ISO_LOCAL_DATE_TIME;
        return VolunteerAssignmentDTO.builder()
                .id(assignment.getId())
                .pickupId(assignment.getPickupId())
                .donationId(assignment.getDonationId())
                .ngoId(assignment.getNgoId())
                .volunteerId(assignment.getVolunteerId())
                .volunteerUserId(assignment.getVolunteerUserId())
                .status(assignment.getStatus())
                .foodName(assignment.getFoodName())
                .donorName(assignment.getDonorName())
                .donorAddress(assignment.getDonorAddress())
                .ngoName(assignment.getNgoName() != null ? assignment.getNgoName() : "NGO Partner")
                .ngoAddress(assignment.getNgoAddress())
                .distanceKm(assignment.getDistanceKm())
                .eta(assignment.getEta())
                .assignedAt(assignment.getAssignedAt() != null ? assignment.getAssignedAt().format(formatter) : null)
                .expiresAt(assignment.getExpiresAt() != null ? assignment.getExpiresAt().format(formatter) : null)
                .build();
    }
}
