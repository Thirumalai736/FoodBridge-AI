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

    @org.springframework.beans.factory.annotation.Value("${foodbridge.volunteer.offer-expiry-minutes:10}")
    private int offerExpiryMinutes = 10;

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
        return com.foodbridge.core.util.IdGenerator.nextId();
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
            if (donation.getDonorId() != null) {
                try {
                    Map<String, Object> donorProfile = authServiceClient.getUserProfile(donation.getDonorId());
                    if (donorProfile != null) {
                        if (donorProfile.get("latitude") instanceof Number latNum && donorProfile.get("longitude") instanceof Number lngNum) {
                            donation.setLatitude(latNum.doubleValue());
                            donation.setLongitude(lngNum.doubleValue());
                            donationRepository.save(donation);
                        }
                    }
                } catch (Exception ignored) {}
            }
            if (donation.getLatitude() == null || donation.getLongitude() == null) {
                if (ngo.getLatitude() != null && ngo.getLongitude() != null) {
                    donation.setLatitude(ngo.getLatitude());
                    donation.setLongitude(ngo.getLongitude());
                } else {
                    return Optional.empty();
                }
            }
        }

        try {
            List<Map<String, Object>> authVolunteers = authServiceClient.getUsersByRole("VOLUNTEER");
            if (authVolunteers != null && !authVolunteers.isEmpty()) {
                for (Map<String, Object> u : authVolunteers) {
                    Number uIdNum = (Number) u.get("id");
                    if (uIdNum != null) {
                        Long uId = uIdNum.longValue();
                        Optional<Volunteer> existingOpt = volunteerRepository.findByUserId(uId);
                        if (existingOpt.isEmpty()) {
                            existingOpt = volunteerRepository.findById(uId);
                        }

                        String accountStatus = (String) u.get("accountStatus");
                        if (accountStatus == null) {
                            accountStatus = (String) u.get("status");
                        }
                        Boolean availabilityObj = u.get("availability") instanceof Boolean ? (Boolean) u.get("availability")
                                : (u.get("isAvailable") instanceof Boolean ? (Boolean) u.get("isAvailable") : null);

                        String name = (String) u.get("fullName");
                        String phone = (String) u.get("phone");
                        String email = (String) u.get("email");
                        String vehicleType = (String) u.get("vehicleType");
                        String vehicleNumber = (String) u.get("vehicleNumber");
                        Double lat = u.get("latitude") != null ? ((Number) u.get("latitude")).doubleValue() : null;
                        Double lng = u.get("longitude") != null ? ((Number) u.get("longitude")).doubleValue() : null;

                        boolean hasValidCoords = lat != null && lng != null && lat >= -90.0 && lat <= 90.0 && lng >= -180.0 && lng <= 180.0 && (Math.abs(lat) > 0.0001 || Math.abs(lng) > 0.0001);
                        boolean isAvailable = Boolean.TRUE.equals(availabilityObj);

                        if (existingOpt.isEmpty()) {
                            if (hasValidCoords && phone != null && !phone.isBlank()) {
                                Volunteer v = Volunteer.builder()
                                        .id(uId)
                                        .userId(uId)
                                        .fullName(name != null ? name : "Volunteer Courier")
                                        .phone(phone)
                                        .email(email != null ? email : "")
                                        .vehicleType(vehicleType != null ? vehicleType : "TWO_WHEELER")
                                        .vehicleNumber(vehicleNumber)
                                        .isAvailable(isAvailable) // Do not automatically mark every imported volunteer as available
                                        .trustScore(100.0)
                                        .latitude(lat)
                                        .longitude(lng)
                                        .build();
                                volunteerRepository.save(v);
                            }
                        } else {
                            Volunteer existing = existingOpt.get();
                            boolean changed = false;
                            if (existing.getIsAvailable() == null && availabilityObj != null) {
                                existing.setIsAvailable(availabilityObj);
                                changed = true;
                            }
                            if (lat != null && !lat.equals(existing.getLatitude())) {
                                existing.setLatitude(lat);
                                changed = true;
                            }
                            if (lng != null && !lng.equals(existing.getLongitude())) {
                                existing.setLongitude(lng);
                                changed = true;
                            }
                            if (phone != null && !phone.isBlank() && !phone.equals(existing.getPhone())) {
                                existing.setPhone(phone);
                                changed = true;
                            }
                            if (name != null && !name.equals(existing.getFullName())) {
                                existing.setFullName(name);
                                changed = true;
                            }
                            if (changed) {
                                volunteerRepository.save(existing);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Auth volunteer sync: {}", e.getMessage());
        }

        List<Volunteer> availableVolunteers = volunteerRepository.findByIsAvailableTrue();

        if (availableVolunteers == null || availableVolunteers.isEmpty()) {
            return Optional.empty();
        }

        List<Volunteer> eligibleVolunteers = availableVolunteers.stream()
                .filter(v -> v != null && Boolean.TRUE.equals(v.getIsAvailable()))
                .filter(v -> v.getLatitude() != null && v.getLongitude() != null)
                .filter(v -> v.getLatitude() >= -90.0 && v.getLatitude() <= 90.0 && v.getLongitude() >= -180.0 && v.getLongitude() <= 180.0)
                .filter(v -> Math.abs(v.getLatitude()) > 0.0001 || Math.abs(v.getLongitude()) > 0.0001)
                .filter(v -> v.getPhone() != null && !v.getPhone().isBlank())
                .filter(v -> v.getFullName() != null && !v.getFullName().isBlank())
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
                    int cmp = Double.compare(d1, d2);
                    if (cmp != 0) return cmp;
                    return Long.compare(v1.getId(), v2.getId());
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
                if (donation.getVolunteerAssignedAt() == null) {
                    donation.setVolunteerAssignedAt(LocalDateTime.now());
                }
                donationRepository.save(donation);

                VolunteerAssignment assignment = VolunteerAssignment.builder()
                        .id(generateUniqueId())
                        .pickupId(donation.getId())
                        .donationId(donation.getId())
                        .donorId(donation.getDonorId())
                        .pickupLatitude(donation.getLatitude())
                        .pickupLongitude(donation.getLongitude())
                        .destinationLatitude(ngo.getLatitude())
                        .destinationLongitude(ngo.getLongitude())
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
                        .expiresAt(LocalDateTime.now().plusMinutes(offerExpiryMinutes > 0 ? offerExpiryMinutes : 10))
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

    public VolunteerAssignment acceptAssignment(
            Long assignmentId,
            Long volunteerUserId) {

        // Accept only the real assignment ID.
        VolunteerAssignment assignment = assignmentRepository
                .findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Assignment not found: " + assignmentId));

        if (volunteerUserId == null) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Authenticated volunteer ID is missing.");
        }

        boolean belongsToVolunteer =
                java.util.Objects.equals(
                        assignment.getVolunteerUserId(),
                        volunteerUserId)
                || java.util.Objects.equals(
                        assignment.getVolunteerId(),
                        volunteerUserId);

        if (!belongsToVolunteer) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Assignment belongs to another volunteer.");
        }

        LocalDateTime now = LocalDateTime.now();

        if (assignment.getExpiresAt() != null
                && assignment.getExpiresAt().isBefore(now)) {

            assignment.setStatus("EXPIRED");
            assignment.setResponseAt(now);
            assignmentRepository.save(assignment);

            throw new BadRequestException(
                    "Assignment offer has expired.");
        }

        String currentStatus = assignment.getStatus();

        if (!"PENDING".equalsIgnoreCase(currentStatus)
                && !"OFFERED".equalsIgnoreCase(currentStatus)) {

            throw new BadRequestException(
                    "Assignment cannot be accepted. Current status: "
                            + currentStatus);
        }

        assignment.setStatus("ACCEPTED");
        assignment.setAcceptedAt(now);
        assignment.setResponseAt(now);

        VolunteerAssignment updated =
                assignmentRepository.save(assignment);

        if (assignment.getDonationId() != null) {
            donationRepository.findById(assignment.getDonationId())
                    .ifPresent(donation -> {

                        donation.setStatus("VOLUNTEER_ACCEPTED");

                        if (donation.getVolunteerAcceptedAt() == null) {
                            donation.setVolunteerAcceptedAt(now);
                        }

                        donationRepository.save(donation);

                        if (assignment.getNgoId() != null) {
                            ngoRepository.findById(assignment.getNgoId())
                                    .ifPresent(ngo -> {

                                        if (ngo.getUserId() != null) {
                                            notificationService.sendNotification(
                                                    ngo.getUserId(),
                                                    "NGO",
                                                    "Volunteer Accepted Rescue Task 🚚",
                                                    "Volunteer "
                                                            + (assignment.getVolunteerName() != null
                                                                    ? assignment.getVolunteerName()
                                                                    : "")
                                                            + " accepted delivery for "
                                                            + donation.getFoodName(),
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
                                    "A volunteer has accepted pickup for your donation: "
                                            + donation.getFoodName(),
                                    "VOLUNTEER_ACCEPTED",
                                    donation.getId()
                            );
                        }
                    });
        }

        return updated;
    }

    public VolunteerAssignment rejectAssignment(
            Long assignmentId,
            Long volunteerUserId) {

        // Resolve only by the canonical assignment ID.
        VolunteerAssignment assignment = assignmentRepository
                .findById(assignmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Assignment not found: " + assignmentId));

        if (volunteerUserId == null) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Authenticated volunteer ID is missing.");
        }

        /*
         * Normal records use volunteerUserId.
         * The volunteerId check below is only for older assignments that do not.
         */
        Long expectedUserId = assignment.getVolunteerUserId() != null ? assignment.getVolunteerUserId() : assignment.getVolunteerId();
        if (!Objects.equals(expectedUserId, volunteerUserId)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Assignment belongs to another volunteer.");
        }

        String currentStatus = assignment.getStatus();

        if (!"PENDING".equalsIgnoreCase(currentStatus)
                && !"OFFERED".equalsIgnoreCase(currentStatus)) {

            throw new BadRequestException(
                    "Assignment cannot be rejected. Current status: "
                            + currentStatus);
        }

        LocalDateTime now = LocalDateTime.now();

        assignment.setStatus("REJECTED");
        assignment.setResponseAt(now);

        VolunteerAssignment saved =
                assignmentRepository.save(assignment);

        /*
         * Release the volunteer cleanly by userId without ambiguous OR queries.
         */
        if (assignment.getVolunteerUserId() != null) {
            if (mongoTemplate != null) {
                mongoTemplate.updateFirst(
                        Query.query(Criteria.where("userId").is(assignment.getVolunteerUserId())),
                        new Update().set("isAvailable", true),
                        Volunteer.class
                );
            }
            volunteerRepository.findByUserId(assignment.getVolunteerUserId())
                    .ifPresent(v -> {
                        v.setIsAvailable(true);
                        volunteerRepository.save(v);
                    });
        } else if (assignment.getVolunteerId() != null) {
            if (mongoTemplate != null) {
                mongoTemplate.updateFirst(
                        Query.query(Criteria.where("id").is(assignment.getVolunteerId())),
                        new Update().set("isAvailable", true),
                        Volunteer.class
                );
            }
            volunteerRepository.findById(assignment.getVolunteerId())
                    .ifPresent(v -> {
                        v.setIsAvailable(true);
                        volunteerRepository.save(v);
                    });
        }

        if (assignment.getDonationId() != null) {
            FoodDonation donation = donationRepository
                    .findById(assignment.getDonationId())
                    .orElse(null);

            if (donation != null) {

                /*
                 * Exclude every volunteer who already rejected or expired an assignment
                 * for this donation, standardizing on volunteerUserId.
                 */
                Set<Long> excluded = assignmentRepository
                        .findByDonationId(donation.getId())
                        .stream()
                        .filter(previous ->
                                "REJECTED".equalsIgnoreCase(previous.getStatus()) ||
                                "EXPIRED".equalsIgnoreCase(previous.getStatus()))
                        .map(previous -> previous.getVolunteerUserId() != null ? previous.getVolunteerUserId() : previous.getVolunteerId())
                        .filter(Objects::nonNull)
                        .collect(Collectors.toSet());

                if (assignment.getVolunteerUserId() != null) {
                    excluded.add(assignment.getVolunteerUserId());
                } else if (assignment.getVolunteerId() != null) {
                    excluded.add(assignment.getVolunteerId());
                }

                Ngo ngo = null;

                if (assignment.getNgoId() != null) {
                    ngo = ngoRepository
                            .findById(assignment.getNgoId())
                            .orElse(null);
                }

                if (ngo == null && donation.getClaimedNgoId() != null) {
                    ngo = ngoRepository
                            .findById(donation.getClaimedNgoId())
                            .orElse(null);
                }

                Optional<VolunteerAssignment> newAssignment =
                        Optional.empty();

                if (ngo != null) {
                    newAssignment = triggerAutoAllocation(
                            donation,
                            ngo,
                            excluded);
                }

                if (newAssignment.isPresent()) {
                    VolunteerAssignment redispatched =
                            newAssignment.get();

                    if (ngo != null && ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Volunteer Redispatched 🚚",
                                "Previous volunteer declined pickup. "
                                        + "Reassigning volunteer "
                                        + (redispatched.getVolunteerName() != null
                                                ? redispatched.getVolunteerName()
                                                : "courier")
                                        + " for "
                                        + donation.getFoodName()
                                        + ".",
                                "VOLUNTEER_REDISPATCHED",
                                donation.getId()
                        );
                    }

                    if (donation.getDonorId() != null) {
                        notificationService.sendNotification(
                                donation.getDonorId(),
                                "DONOR",
                                "Volunteer Reassigned 🚚",
                                "A new volunteer is being assigned for your donation: "
                                        + donation.getFoodName()
                                        + ".",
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
                                "The assigned volunteer declined pickup for "
                                        + donation.getFoodName()
                                        + ". Waiting for other available volunteers.",
                                "WAITING_FOR_VOLUNTEER",
                                donation.getId()
                        );
                    }

                    if (donation.getDonorId() != null) {
                        notificationService.sendNotification(
                                donation.getDonorId(),
                                "DONOR",
                                "Waiting for Available Volunteers",
                                "The previous volunteer declined pickup for "
                                        + donation.getFoodName()
                                        + ". We are searching for another courier.",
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
        List<VolunteerAssignment> expiredList = assignmentRepository.findByStatusInAndExpiresAtBefore(
                List.of("PENDING", "OFFERED", "pending", "offered"), LocalDateTime.now());
        if (expiredList == null || expiredList.isEmpty()) {
            expiredList = assignmentRepository.findByStatusAndExpiresAtBefore("PENDING", LocalDateTime.now());
        }
        if (expiredList == null || expiredList.isEmpty()) {
            return;
        }

        for (VolunteerAssignment expired : expiredList) {
            expired.setStatus("EXPIRED");
            assignmentRepository.save(expired);

            if (expired.getVolunteerUserId() != null) {
                if (mongoTemplate != null) {
                    mongoTemplate.updateFirst(
                            Query.query(Criteria.where("userId").is(expired.getVolunteerUserId())),
                            new Update().set("isAvailable", true),
                            Volunteer.class
                    );
                }
                volunteerRepository.findByUserId(expired.getVolunteerUserId()).ifPresent(vol -> {
                    vol.setIsAvailable(true);
                    volunteerRepository.save(vol);
                });
            } else if (expired.getVolunteerId() != null) {
                if (mongoTemplate != null) {
                    mongoTemplate.updateFirst(
                            Query.query(Criteria.where("id").is(expired.getVolunteerId())),
                            new Update().set("isAvailable", true),
                            Volunteer.class
                    );
                }
                volunteerRepository.findById(expired.getVolunteerId()).ifPresent(vol -> {
                    vol.setIsAvailable(true);
                    volunteerRepository.save(vol);
                });
            }

            if (expired.getDonationId() != null) {
                FoodDonation donation = donationRepository.findById(expired.getDonationId()).orElse(null);
                if (donation != null) {
                    Set<Long> excluded = assignmentRepository.findByDonationId(donation.getId()).stream()
                            .filter(a -> "REJECTED".equalsIgnoreCase(a.getStatus()) || "EXPIRED".equalsIgnoreCase(a.getStatus()))
                            .map(a -> a.getVolunteerUserId() != null ? a.getVolunteerUserId() : a.getVolunteerId())
                            .filter(Objects::nonNull)
                            .collect(Collectors.toSet());
                    if (expired.getVolunteerUserId() != null) {
                        excluded.add(expired.getVolunteerUserId());
                    } else if (expired.getVolunteerId() != null) {
                        excluded.add(expired.getVolunteerId());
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

    @Scheduled(fixedRate = 15000)
    public void retryWaitingDonations() {
        List<FoodDonation> waitingList = donationRepository.findByStatusIn(
                List.of("WAITING_FOR_VOLUNTEER", "VOLUNTEER_ASSIGNMENT_PENDING", "REASSIGNMENT_REQUIRED", "VOLUNTEER_REJECTED")
        );
        if (waitingList == null || waitingList.isEmpty()) {
            return;
        }
        for (FoodDonation donation : waitingList) {
            if (donation == null || donation.getClaimedNgoId() == null) {
                continue;
            }
            if (donation.getScheduledPickupTime() != null && donation.getScheduledPickupTime().isBefore(LocalDateTime.now().minusHours(24))) {
                continue;
            }
            Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId())
                    .orElseGet(() -> ngoRepository.findByUserId(donation.getClaimedNgoId()).orElse(null));
            if (ngo == null) {
                continue;
            }
            Set<Long> excluded = assignmentRepository.findByDonationId(donation.getId()).stream()
                    .filter(a -> "REJECTED".equalsIgnoreCase(a.getStatus()))
                    .flatMap(a -> java.util.stream.Stream.of(a.getVolunteerUserId(), a.getVolunteerId()))
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());

            try {
                Optional<VolunteerAssignment> alloc = triggerAutoAllocation(donation, ngo, excluded);
                if (alloc.isPresent()) {
                    log.info("Successfully reallocated waiting donation {} to volunteer {}", donation.getId(), alloc.get().getVolunteerName());
                }
            } catch (Exception e) {
                log.warn("Error attempting auto-allocation for waiting donation {}: {}", donation.getId(), e.getMessage());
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

    public List<com.foodbridge.core.dto.VolunteerDTOs.AvailableVolunteerDTO> getAvailableVolunteersForDonation(FoodDonation donation) {
        if (donation == null) {
            return Collections.emptyList();
        }

        // Sync from auth service if available
        try {
            List<Map<String, Object>> authVolunteers = authServiceClient.getUsersByRole("VOLUNTEER");
            if (authVolunteers != null && !authVolunteers.isEmpty()) {
                for (Map<String, Object> u : authVolunteers) {
                    Number uIdNum = (Number) u.get("id");
                    if (uIdNum != null) {
                        Long uId = uIdNum.longValue();
                        Optional<Volunteer> existingOpt = volunteerRepository.findByUserId(uId);
                        if (existingOpt.isEmpty()) {
                            existingOpt = volunteerRepository.findById(uId);
                        }

                        Boolean availabilityObj = u.get("availability") instanceof Boolean ? (Boolean) u.get("availability")
                                : (u.get("isAvailable") instanceof Boolean ? (Boolean) u.get("isAvailable") : null);

                        String name = (String) u.get("fullName");
                        String phone = (String) u.get("phone");
                        String email = (String) u.get("email");
                        String vehicleType = (String) u.get("vehicleType");
                        String vehicleNumber = (String) u.get("vehicleNumber");
                        Double lat = u.get("latitude") != null ? ((Number) u.get("latitude")).doubleValue() : null;
                        Double lng = u.get("longitude") != null ? ((Number) u.get("longitude")).doubleValue() : null;

                        boolean hasValidCoords = lat != null && lng != null && lat >= -90.0 && lat <= 90.0 && lng >= -180.0 && lng <= 180.0 && (Math.abs(lat) > 0.0001 || Math.abs(lng) > 0.0001);
                        boolean isAvailable = Boolean.TRUE.equals(availabilityObj);

                        if (existingOpt.isEmpty()) {
                            if (hasValidCoords && phone != null && !phone.isBlank()) {
                                Volunteer v = Volunteer.builder()
                                        .id(uId)
                                        .userId(uId)
                                        .fullName(name != null ? name : "Volunteer Courier")
                                        .phone(phone)
                                        .email(email != null ? email : "")
                                        .vehicleType(vehicleType != null ? vehicleType : "TWO_WHEELER")
                                        .vehicleNumber(vehicleNumber)
                                        .isAvailable(isAvailable)
                                        .trustScore(100.0)
                                        .latitude(lat)
                                        .longitude(lng)
                                        .build();
                                volunteerRepository.save(v);
                            }
                        } else {
                            Volunteer existing = existingOpt.get();
                            boolean changed = false;
                            if (existing.getIsAvailable() == null && availabilityObj != null) {
                                existing.setIsAvailable(availabilityObj);
                                changed = true;
                            }
                            if (lat != null && !lat.equals(existing.getLatitude())) {
                                existing.setLatitude(lat);
                                changed = true;
                            }
                            if (lng != null && !lng.equals(existing.getLongitude())) {
                                existing.setLongitude(lng);
                                changed = true;
                            }
                            if (phone != null && !phone.isBlank() && !phone.equals(existing.getPhone())) {
                                existing.setPhone(phone);
                                changed = true;
                            }
                            if (name != null && !name.equals(existing.getFullName())) {
                                existing.setFullName(name);
                                changed = true;
                            }
                            if (changed) {
                                volunteerRepository.save(existing);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Auth volunteer sync: {}", e.getMessage());
        }

        List<Volunteer> availableVolunteers = volunteerRepository.findByIsAvailableTrue();
        if (availableVolunteers == null || availableVolunteers.isEmpty()) {
            return Collections.emptyList();
        }

        Double refLat = donation.getLatitude();
        Double refLng = donation.getLongitude();

        return availableVolunteers.stream()
                .filter(v -> v != null && Boolean.TRUE.equals(v.getIsAvailable()))
                .filter(v -> v.getLatitude() != null && v.getLongitude() != null)
                .filter(v -> v.getLatitude() >= -90.0 && v.getLatitude() <= 90.0 && v.getLongitude() >= -180.0 && v.getLongitude() <= 180.0)
                .filter(v -> Math.abs(v.getLatitude()) > 0.0001 || Math.abs(v.getLongitude()) > 0.0001)
                .filter(v -> v.getFullName() != null && !v.getFullName().isBlank())
                .filter(v -> !hasActiveDelivery(v))
                .map(v -> {
                    double dist = (refLat != null && refLng != null) ?
                            mapsService.calculateDistance(v.getLatitude(), v.getLongitude(), refLat, refLng) : 0.0;
                    String eta = Math.round(dist * 5) + " mins";
                    return new com.foodbridge.core.dto.VolunteerDTOs.AvailableVolunteerDTO(
                            v.getId(),
                            v.getUserId() != null ? v.getUserId() : v.getId(),
                            v.getFullName(),
                            v.getPhone(),
                            v.getEmail(),
                            v.getVehicleType(),
                            v.getVehicleNumber(),
                            v.getLatitude(),
                            v.getLongitude(),
                            Math.round(dist * 100.0) / 100.0,
                            eta,
                            v.getTrustScore() != null ? v.getTrustScore() : 100.0,
                            v.getIsAvailable()
                    );
                })
                .sorted(Comparator.comparingDouble(com.foodbridge.core.dto.VolunteerDTOs.AvailableVolunteerDTO::getDistanceKm))
                .collect(Collectors.toList());
    }

    public VolunteerAssignment assignVolunteerManually(FoodDonation donation, Long volunteerId, Ngo ngo) {
        if (donation == null || volunteerId == null || ngo == null) {
            throw new BadRequestException("Donation, Volunteer ID, and NGO details are required for manual assignment");
        }

        Volunteer vol = volunteerRepository.findById(volunteerId)
                .orElseGet(() -> volunteerRepository.findByUserId(volunteerId).orElse(null));

        if (vol == null) {
            throw new ResourceNotFoundException("Volunteer not found with id: " + volunteerId);
        }

        if (hasActiveDelivery(vol)) {
            throw new BadRequestException("Selected volunteer currently has an active delivery assignment.");
        }

        Volunteer updatedVol;
        if (mongoTemplate != null) {
            Query query = new Query(Criteria.where("id").is(vol.getId()).and("isAvailable").is(true));
            Update update = new Update().set("isAvailable", false);
            FindAndModifyOptions options = new FindAndModifyOptions().returnNew(true);
            updatedVol = mongoTemplate.findAndModify(query, update, options, Volunteer.class);
            if (updatedVol == null) {
                throw new BadRequestException("Volunteer is currently not available for pickup.");
            }
        } else {
            if (!Boolean.TRUE.equals(vol.getIsAvailable())) {
                throw new BadRequestException("Volunteer is currently not available for pickup.");
            }
            vol.setIsAvailable(false);
            updatedVol = volunteerRepository.save(vol);
        }

        double distanceKm = (donation.getLatitude() != null && donation.getLongitude() != null && updatedVol.getLatitude() != null && updatedVol.getLongitude() != null)
                ? mapsService.calculateDistance(updatedVol.getLatitude(), updatedVol.getLongitude(), donation.getLatitude(), donation.getLongitude())
                : 0.0;

        String prevDonationStatus = donation.getStatus();
        try {
            donation.setStatus("VOLUNTEER_ASSIGNED");
            if (donation.getVolunteerAssignedAt() == null) {
                donation.setVolunteerAssignedAt(LocalDateTime.now());
            }
            donationRepository.save(donation);

            VolunteerAssignment assignment = VolunteerAssignment.builder()
                    .id(generateUniqueId())
                    .pickupId(donation.getId())
                    .donationId(donation.getId())
                    .donorId(donation.getDonorId())
                    .pickupLatitude(donation.getLatitude())
                    .pickupLongitude(donation.getLongitude())
                    .destinationLatitude(ngo.getLatitude())
                    .destinationLongitude(ngo.getLongitude())
                    .ngoId(ngo.getId())
                    .volunteerId(updatedVol.getId())
                    .volunteerUserId(updatedVol.getUserId() != null ? updatedVol.getUserId() : updatedVol.getId())
                    .volunteerName(updatedVol.getFullName())
                    .status("PENDING")
                    .foodName(donation.getFoodName())
                    .donorName(donation.getDonorName())
                    .donorAddress(donation.getPickupAddress())
                    .ngoName(ngo.getNgoName())
                    .ngoAddress(ngo.getAddress())
                    .distanceKm(Math.round(distanceKm * 100.0) / 100.0)
                    .eta(Math.round(distanceKm * 5) + " mins")
                    .assignedAt(LocalDateTime.now())
                    .expiresAt(LocalDateTime.now().plusMinutes(offerExpiryMinutes > 0 ? offerExpiryMinutes : 10))
                    .scheduledPickupTime(donation.getScheduledPickupTime())
                    .pickupWindowStart(donation.getPickupWindowStart())
                    .pickupWindowEnd(donation.getPickupWindowEnd())
                    .routingNotes(donation.getRoutingNotes())
                    .build();

            VolunteerAssignment saved = assignmentRepository.save(assignment);

            Long notifUserId = updatedVol.getUserId() != null ? updatedVol.getUserId() : updatedVol.getId();
            if (notifUserId != null) {
                notificationService.sendNotification(
                        notifUserId,
                        "VOLUNTEER",
                        "New Pickup Dispatch Request 🛵",
                        "New rescue task for " + donation.getFoodName() + " (" + donation.getQuantityKg() + "kg). Accept within " + (offerExpiryMinutes > 0 ? offerExpiryMinutes * 60 : 600) + " seconds!",
                        "ASSIGNMENT_DISPATCH",
                        donation.getId()
                );
            }

            // Also notify NGO
            if (ngo.getUserId() != null) {
                notificationService.sendNotification(
                        ngo.getUserId(),
                        "NGO",
                        "Volunteer Dispatched 🛵",
                        "Dispatched pickup request to volunteer " + updatedVol.getFullName() + " for " + donation.getFoodName(),
                        "VOLUNTEER_ASSIGNED",
                        donation.getId()
                );
            }

            return saved;
        } catch (Exception e) {
            log.error("Failed to persist manual assignment for donation {}, executing rollback: {}", donation.getId(), e.getMessage());
            if (mongoTemplate != null) {
                mongoTemplate.updateFirst(
                        new Query(Criteria.where("id").is(updatedVol.getId())),
                        new Update().set("isAvailable", true),
                        Volunteer.class
                );
            } else {
                updatedVol.setIsAvailable(true);
                volunteerRepository.save(updatedVol);
            }
            if (prevDonationStatus != null) {
                donation.setStatus(prevDonationStatus);
                donationRepository.save(donation);
            }
            throw e;
        }
    }
}

