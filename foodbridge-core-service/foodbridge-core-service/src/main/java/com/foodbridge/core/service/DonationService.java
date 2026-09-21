package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.dto.FoodDonationResponseDTO;
import com.foodbridge.core.entity.*;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ConflictException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.*;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DonationService {

    private static final Set<String> VALID_STATUSES = new HashSet<>(Arrays.asList(
            "CREATED",
            "NGO_ACCEPTED",
            "WAITING_FOR_VOLUNTEER",
            "VOLUNTEER_ASSIGNED",
            "VOLUNTEER_ACCEPTED",
            "EN_ROUTE_TO_DONOR",
            "AT_DONOR",
            "PICKED_UP",
            "IN_TRANSIT",
            "AT_NGO",
            "DELIVERED",
            "COMPLETED",
            "REJECTED",
            "REJECTED_FOOD_SAFETY",
            "SAFETY_REVIEW_PENDING",
            "EXPIRED",
            "CANCELLED",
            "RETURN_INITIATED",
            "RETURN_IN_TRANSIT",
            "RETURN_COMPLETED"
    ));

    private static final Map<String, Set<String>> ALLOWED_TRANSITIONS = new HashMap<>();

    static {
        ALLOWED_TRANSITIONS.put("CREATED", Set.of("NGO_ACCEPTED", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("NGO_ACCEPTED", Set.of("VOLUNTEER_ASSIGNED", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ACCEPTED", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("WAITING_FOR_VOLUNTEER", Set.of("VOLUNTEER_ASSIGNED", "VOLUNTEER_ACCEPTED", "NGO_ACCEPTED", "CANCELLED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_ASSIGNED", Set.of("VOLUNTEER_ACCEPTED", "WAITING_FOR_VOLUNTEER", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "NGO_ACCEPTED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_ACCEPTED", Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("EN_ROUTE_TO_DONOR", Set.of("AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("AT_DONOR", Set.of("PICKED_UP", "IN_TRANSIT", "SAFETY_REVIEW_PENDING", "REJECTED_FOOD_SAFETY", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("SAFETY_REVIEW_PENDING", Set.of("AT_DONOR", "PICKED_UP", "REJECTED_FOOD_SAFETY", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("REJECTED_FOOD_SAFETY", Set.of("CANCELLED", "RETURN_COMPLETED"));
        ALLOWED_TRANSITIONS.put("PICKED_UP", Set.of("IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("IN_TRANSIT", Set.of("AT_NGO", "DELIVERED", "COMPLETED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("AT_NGO", Set.of("DELIVERED", "COMPLETED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("DELIVERED", Set.of("COMPLETED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("REJECTED", Set.of("RETURN_INITIATED", "RETURN_COMPLETED", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("RETURN_INITIATED", Set.of("RETURN_IN_TRANSIT", "RETURN_COMPLETED", "COMPLETED"));
        ALLOWED_TRANSITIONS.put("RETURN_IN_TRANSIT", Set.of("RETURN_COMPLETED", "COMPLETED"));
        ALLOWED_TRANSITIONS.put("RETURN_COMPLETED", Set.of());
        ALLOWED_TRANSITIONS.put("COMPLETED", Set.of());
    }

    private final FoodDonationRepository donationRepository;
    private final NgoRepository ngoRepository;
    private final VolunteerAssignmentService volunteerAssignmentService;
    private final NotificationService notificationService;
    private final DeliveryTrackingRepository deliveryTrackingRepository;
    private final VolunteerAssignmentRepository assignmentRepository;
    private final VolunteerRepository volunteerRepository;
    private final AuthServiceClient authServiceClient;
    private final MongoTemplate mongoTemplate;

    public DonationService(FoodDonationRepository donationRepository,
                           NgoRepository ngoRepository,
                           VolunteerAssignmentService volunteerAssignmentService,
                           NotificationService notificationService,
                           DeliveryTrackingRepository deliveryTrackingRepository,
                           VolunteerAssignmentRepository assignmentRepository,
                           VolunteerRepository volunteerRepository,
                           AuthServiceClient authServiceClient,
                           MongoTemplate mongoTemplate) {
        this.donationRepository = donationRepository;
        this.ngoRepository = ngoRepository;
        this.volunteerAssignmentService = volunteerAssignmentService;
        this.notificationService = notificationService;
        this.deliveryTrackingRepository = deliveryTrackingRepository;
        this.assignmentRepository = assignmentRepository;
        this.volunteerRepository = volunteerRepository;
        this.authServiceClient = authServiceClient;
        this.mongoTemplate = mongoTemplate;
    }

    public List<FoodDonation> getAllDonations() {
        return donationRepository.findAll();
    }

    public List<FoodDonation> getAllDonations(Long authUserId, boolean isAdmin) {
        List<FoodDonation> all = donationRepository.findAll();
        if (isAdmin) {
            return all;
        }
        for (FoodDonation d : all) {
            boolean isOwner = authUserId != null && authUserId.equals(d.getDonorId());
            boolean isClaimedNgo = authUserId != null && authUserId.equals(d.getClaimedNgoId());
            if (!isOwner && !isClaimedNgo) {
                d.setPickupAddress(sanitizeAddress(d.getPickupAddress()));
            }
        }
        return all;
    }

    public List<FoodDonation> getDonationsByDonor(Long donorId) {
        return donationRepository.findByDonorId(donorId);
    }

    public List<FoodDonation> getAvailableDonations() {
        return donationRepository.findByStatus("CREATED");
    }

    public List<FoodDonation> getAvailableDonationsSanitized() {
        List<FoodDonation> available = donationRepository.findByStatus("CREATED");
        for (FoodDonation d : available) {
            d.setPickupAddress(sanitizeAddress(d.getPickupAddress()));
        }
        return available;
    }

    public static String sanitizeAddress(String address) {
        if (address == null || address.isBlank()) return address;
        String[] parts = address.split(",");
        if (parts.length > 2) {
            return parts[parts.length - 2].trim() + ", " + parts[parts.length - 1].trim();
        } else if (parts.length == 2) {
            return parts[1].trim();
        }
        return "Area details available upon pickup dispatch";
    }

    public boolean isAuthorizedForFullLocation(FoodDonation donation, Long authUserId, boolean isAdmin) {
        if (isAdmin) {
            return true;
        }
        if (authUserId == null || donation == null) {
            return false;
        }
        // 1. The donor who created the donation
        if (authUserId.equals(donation.getDonorId())) {
            return true;
        }
        // 2. The claiming NGO after claim confirmation (must be VERIFIED)
        if (donation.getClaimedNgoId() != null) {
            if (authUserId.equals(donation.getClaimedNgoId())) {
                Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                if (ngo != null && !"VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus())) {
                    return false;
                }
                return true;
            }
            Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
            if (ngo != null && authUserId.equals(ngo.getUserId())) {
                if (!"VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus())) {
                    return false;
                }
                return true;
            }
        }
        // 3. The assigned volunteer courier after accepting the delivery assignment
        List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donation.getId());
        Set<String> acceptedStatuses = Set.of("ACCEPTED", "IN_PROGRESS", "PICKED_UP", "EN_ROUTE_TO_DONOR", "AT_DONOR", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        for (VolunteerAssignment a : assignments) {
            boolean matchesUser = authUserId.equals(a.getVolunteerUserId()) || authUserId.equals(a.getVolunteerId());
            if (matchesUser && a.getStatus() != null && acceptedStatuses.contains(a.getStatus().toUpperCase())) {
                return true;
            }
        }
        return false;
    }

    public FoodDonationResponseDTO toDTO(FoodDonation donation, Long authUserId, boolean isAdmin) {
        if (donation == null) return null;
        boolean authorized = isAuthorizedForFullLocation(donation, authUserId, isAdmin);
        return FoodDonationResponseDTO.fromEntity(donation, authorized);
    }

    public List<FoodDonationResponseDTO> getAllDonationsDTO(Long authUserId, boolean isAdmin) {
        List<FoodDonation> all = donationRepository.findAll();
        List<FoodDonationResponseDTO> dtos = new ArrayList<>();
        for (FoodDonation d : all) {
            dtos.add(toDTO(d, authUserId, isAdmin));
        }
        return dtos;
    }

    public List<FoodDonationResponseDTO> getAvailableDonationsSanitizedDTO() {
        List<FoodDonation> available = donationRepository.findByStatus("CREATED");
        List<FoodDonationResponseDTO> dtos = new ArrayList<>();
        for (FoodDonation d : available) {
            dtos.add(FoodDonationResponseDTO.fromEntity(d, false));
        }
        return dtos;
    }

    public List<FoodDonationResponseDTO> getDonationsByDonorDTO(Long donorId, Long authUserId, boolean isAdmin) {
        List<FoodDonation> list = donationRepository.findByDonorId(donorId);
        List<FoodDonationResponseDTO> dtos = new ArrayList<>();
        for (FoodDonation d : list) {
            dtos.add(toDTO(d, authUserId, isAdmin));
        }
        return dtos;
    }

    public FoodDonationResponseDTO getDonationByIdDTO(Long id, Long authUserId, boolean isAdmin) {
        FoodDonation d = getDonationById(id);
        return toDTO(d, authUserId, isAdmin);
    }

    public FoodDonation getDonationById(Long id) {
        return donationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Donation not found with id: " + id));
    }

    public FoodDonation createDonation(FoodDonation donation) {
        if (donation.getId() == null) {
            donation.setId(com.foodbridge.core.util.IdGenerator.nextId());
        }
        if (donation.getCreatedAt() == null) {
            donation.setCreatedAt(LocalDateTime.now());
        }
        if (donation.getFreshnessScore() == null) donation.setFreshnessScore(92.0);
        if (donation.getSafetyScore() == null) donation.setSafetyScore(95.0);
        if (donation.getStatus() == null || donation.getStatus().trim().isEmpty()) {
            donation.setStatus("CREATED");
        }

        // Validate and normalize quantity and units
        normalizeQuantityAndUnit(donation);

        return donationRepository.save(donation);
    }

    public static void normalizeQuantityAndUnit(FoodDonation donation) {
        if (donation == null) return;
        if (donation.getQuantityKg() != null && donation.getQuantityKg() <= 0) {
            throw new BadRequestException("Donation quantity must be greater than zero");
        }
        if (donation.getNumberOfMeals() != null && donation.getNumberOfMeals() <= 0) {
            throw new BadRequestException("Number of meals must be greater than zero");
        }
        if (donation.getQuantityKg() == null && donation.getNumberOfMeals() == null) {
            throw new BadRequestException("Donation quantity or number of meals must be provided");
        }

        if (donation.getQuantityKg() != null && donation.getUnit() != null) {
            String u = donation.getUnit().trim().toUpperCase();
            if ("LBS".equals(u) || "POUNDS".equals(u)) {
                donation.setQuantityKg(Math.round(donation.getQuantityKg() * 0.45359237 * 100.0) / 100.0);
                donation.setUnit("KG");
            } else if ("G".equals(u) || "GRAMS".equals(u)) {
                donation.setQuantityKg(Math.round((donation.getQuantityKg() / 1000.0) * 100.0) / 100.0);
                donation.setUnit("KG");
            } else if ("MEALS".equals(u) || "SERVINGS".equals(u)) {
                if (donation.getNumberOfMeals() == null) {
                    donation.setNumberOfMeals((int) Math.round(donation.getQuantityKg()));
                }
                donation.setQuantityKg(Math.round(donation.getQuantityKg() * 0.4 * 100.0) / 100.0);
                donation.setUnit("KG");
            } else if ("KG".equals(u) || "KILOGRAMS".equals(u)) {
                donation.setUnit("KG");
            }
        } else if (donation.getQuantityKg() == null && donation.getNumberOfMeals() != null) {
            donation.setQuantityKg(Math.round(donation.getNumberOfMeals() * 0.4 * 100.0) / 100.0);
            donation.setUnit("KG");
        }

        if (donation.getNumberOfMeals() == null && donation.getQuantityKg() != null) {
            donation.setNumberOfMeals((int) Math.round(donation.getQuantityKg() / 0.4));
        }
    }

    public FoodDonation updateStatus(Long id, String newStatus, Long userId, String remarks) {
        return updateStatus(id, newStatus, userId, remarks, null, null);
    }

    public FoodDonation updateStatus(Long id, String newStatus, Long userId, String remarks, String scheduledPickupTime, String routingNotes) {
        if (newStatus == null || !VALID_STATUSES.contains(newStatus.toUpperCase())) {
            throw new BadRequestException("Invalid donation status: " + newStatus);
        }

        String targetStatus = newStatus.toUpperCase();
        FoodDonation donation = getDonationById(id);
        String currentStatus = donation.getStatus() != null ? donation.getStatus().toUpperCase() : "CREATED";

        if ("NGO_ACCEPTED".equals(targetStatus)) {
            return claimDonationByNgo(donation, userId, scheduledPickupTime, routingNotes != null ? routingNotes : remarks);
        }

        // Validate transition sequence if defined
        Set<String> allowed = ALLOWED_TRANSITIONS.get(currentStatus);
        if (allowed != null && !allowed.contains(targetStatus) && !currentStatus.equals(targetStatus)) {
            throw new BadRequestException("Invalid donation status transition from " + currentStatus + " to " + targetStatus);
        }

        // Prevent unsafe or pending review food from proceeding to pickup or delivery
        if ("PICKED_UP".equals(targetStatus) || "IN_TRANSIT".equals(targetStatus)) {
            if ("REJECTED_FOOD_SAFETY".equals(currentStatus)) {
                throw new BadRequestException("Cannot proceed to pickup: Donation failed food safety inspection and is marked REJECTED_FOOD_SAFETY.");
            }
            if ("SAFETY_REVIEW_PENDING".equals(currentStatus)) {
                throw new BadRequestException("Cannot proceed to pickup: Donation requires administrative food safety review prior to dispatch.");
            }
        }

        // Validate volunteer authorization for volunteer workflow steps
        if (userId != null && Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO").contains(targetStatus)) {
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(id);
            boolean isAssignedVol = assignments.stream().anyMatch(a -> userId.equals(a.getVolunteerUserId()) || userId.equals(a.getVolunteerId()));
            if (!assignments.isEmpty() && !isAssignedVol) {
                throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated user is not the assigned volunteer for this donation.");
            }
        }

        // Validate NGO authorization for DELIVERED / COMPLETED step
        if ("DELIVERED".equals(targetStatus) || "COMPLETED".equals(targetStatus)) {
            if ("DELIVERED".equals(targetStatus) && !"AT_NGO".equals(currentStatus)) {
                throw new BadRequestException("Cannot confirm DELIVERED state unless donation status is AT_NGO. Current status: " + currentStatus);
            }
            if (userId != null && donation.getClaimedNgoId() != null) {
                Ngo ngo = ngoRepository.findByUserId(userId).orElseGet(() -> ngoRepository.findById(userId).orElse(null));
                if (ngo != null && !donation.getClaimedNgoId().equals(ngo.getId())) {
                    throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated NGO is not the claimed NGO for this donation.");
                }
            }
        }

        donation.setStatus(targetStatus);
        FoodDonation updated = donationRepository.save(donation);

        if ("DELIVERED".equals(targetStatus)) {
            triggerStatusNotifications(updated, "DELIVERED");
            return updated;
        }

        if ("COMPLETED".equals(targetStatus)) {
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(id);
            for (VolunteerAssignment assignment : assignments) {
                assignment.setStatus("COMPLETED");
                assignmentRepository.save(assignment);
                if (assignment.getVolunteerId() != null) {
                    volunteerRepository.findById(assignment.getVolunteerId()).ifPresent(v -> {
                        v.setIsAvailable(true);
                        volunteerRepository.save(v);
                    });
                }
            }

            triggerStatusNotifications(updated, "COMPLETED");
            return updated;
        }

        // Send notifications based on status transitions
        triggerStatusNotifications(updated, targetStatus);

        return updated;
    }

    private void triggerStatusNotifications(FoodDonation donation, String targetStatus) {
        Long donorId = donation.getDonorId();
        Long claimedNgoId = donation.getClaimedNgoId();

        if ("AT_DONOR".equals(targetStatus) || "EN_ROUTE_TO_DONOR".equals(targetStatus)) {
            if (donorId != null) {
                notificationService.sendNotification(
                        donorId,
                        "DONOR",
                        "Volunteer Arrived 📍",
                        "Volunteer has arrived at your pickup location.",
                        "AT_DONOR",
                        donation.getId()
                );
            }
        } else if ("PICKED_UP".equals(targetStatus)) {
            if (donorId != null) {
                notificationService.sendNotification(
                        donorId,
                        "DONOR",
                        "Food Picked Up 📦",
                        "Your food donation has been picked up.",
                        "PICKED_UP",
                        donation.getId()
                );
            }
            if (claimedNgoId != null) {
                ngoRepository.findById(claimedNgoId).ifPresent(ngo -> {
                    if (ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Donation In Transit 🚚",
                                "Food donation is now in transit.",
                                "IN_TRANSIT",
                                donation.getId()
                        );
                    }
                });
            }
        } else if ("AT_NGO".equals(targetStatus)) {
            if (claimedNgoId != null) {
                ngoRepository.findById(claimedNgoId).ifPresent(ngo -> {
                    if (ngo.getUserId() != null) {
                        notificationService.sendNotification(
                                ngo.getUserId(),
                                "NGO",
                                "Volunteer Arrived at NGO 🏬",
                                "Volunteer has arrived at your NGO location.",
                                "AT_NGO",
                                donation.getId()
                        );
                    }
                });
            }
        } else if ("DELIVERED".equals(targetStatus)) {
            if (donorId != null) {
                notificationService.sendNotification(
                        donorId,
                        "DONOR",
                        "Donation Delivered 🎉",
                        "Your donation was delivered successfully.",
                        "DELIVERED",
                        donation.getId()
                );
            }
        } else if ("COMPLETED".equals(targetStatus)) {
            if (donorId != null) {
                notificationService.sendNotification(
                        donorId,
                        "DONOR",
                        "Donation Completed ✅",
                        "Donation completed successfully.",
                        "COMPLETED",
                        donation.getId()
                );
            }
        }
    }

    public FoodDonation updateStatus(Long id, String status) {
        return updateStatus(id, status, null, null);
    }

    public FoodDonation claimDonationByNgo(FoodDonation donation, Long userIdOrNgoId) {
        LocalDateTime defaultScheduled = LocalDateTime.now().plusHours(1);
        if (donation != null && donation.getExpiryHours() != null && donation.getExpiryHours() > 0) {
            LocalDateTime expiry = (donation.getCreatedAt() != null ? donation.getCreatedAt() : LocalDateTime.now()).plusHours(donation.getExpiryHours());
            if (defaultScheduled.isAfter(expiry)) {
                defaultScheduled = LocalDateTime.now().plusMinutes(15);
            }
        }
        return claimDonationByNgo(donation, userIdOrNgoId, defaultScheduled.toString(), "Standard pickup");
    }

    public FoodDonation claimDonationByNgo(FoodDonation donation, Long userIdOrNgoId, String scheduledPickupTimeStr, String routingNotes) {
        if (userIdOrNgoId == null) {
            throw new BadRequestException("Authentication required: NGO identity not present in token.");
        }
        if (!"CREATED".equalsIgnoreCase(donation.getStatus())) {
            throw new ConflictException("Donation is not available for claim. Current status: " + donation.getStatus());
        }

        if (scheduledPickupTimeStr == null || scheduledPickupTimeStr.trim().isEmpty()) {
            throw new BadRequestException("Scheduled pickup time is required to claim a donation.");
        }

        LocalDateTime scheduledPickupTime;
        try {
            scheduledPickupTime = LocalDateTime.parse(scheduledPickupTimeStr);
        } catch (Exception e1) {
            try {
                scheduledPickupTime = LocalDateTime.parse(scheduledPickupTimeStr, DateTimeFormatter.ISO_DATE_TIME);
            } catch (Exception e2) {
                throw new BadRequestException("Invalid format for scheduledPickupTime. Expected ISO-8601 format (e.g. 2026-09-20T21:00:00).");
            }
        }

        if (!scheduledPickupTime.isAfter(LocalDateTime.now())) {
            throw new BadRequestException("Scheduled pickup time must be in the future.");
        }

        LocalDateTime expiryDeadline = null;
        if (donation.getExpiryHours() != null && donation.getExpiryHours() > 0) {
            LocalDateTime baseTime = donation.getCreatedAt() != null ? donation.getCreatedAt() : LocalDateTime.now();
            if (donation.getPreparedTime() != null && !donation.getPreparedTime().isBlank()) {
                try {
                    baseTime = LocalDateTime.parse(donation.getPreparedTime(), DateTimeFormatter.ISO_DATE_TIME);
                } catch (Exception ignored) {
                }
            }
            expiryDeadline = baseTime.plusHours(donation.getExpiryHours());
            if (scheduledPickupTime.isAfter(expiryDeadline)) {
                throw new BadRequestException("Scheduled pickup time (" + scheduledPickupTime + ") exceeds the donation safety/expiry deadline (" + expiryDeadline + ").");
            }
        }

        LocalDateTime pickupWindowStart = scheduledPickupTime.minusMinutes(30);
        LocalDateTime pickupWindowEnd = scheduledPickupTime.plusMinutes(60);
        if (expiryDeadline != null && pickupWindowEnd.isAfter(expiryDeadline)) {
            pickupWindowEnd = expiryDeadline;
        }

        Ngo ngo = ngoRepository.findByUserId(userIdOrNgoId).orElse(null);
        if (ngo == null) {
            ngo = ngoRepository.findById(userIdOrNgoId).orElse(null);
        }

        Map<String, Object> userProfile = null;
        try {
            userProfile = authServiceClient.getUserProfile(userIdOrNgoId);
        } catch (Exception ignored) {
            // Profile fetch may fail if auth service unavailable or in unit test
        }

        String verificationStatus = null;
        if (userProfile != null && userProfile.get("ngoVerificationStatus") != null) {
            verificationStatus = String.valueOf(userProfile.get("ngoVerificationStatus"));
        } else if (ngo != null && ngo.getVerificationStatus() != null) {
            verificationStatus = ngo.getVerificationStatus();
        }

        if (ngo == null) {
            if (userProfile != null) {
                String ngoName = userProfile.get("ngoName") != null ? (String) userProfile.get("ngoName")
                        : (userProfile.get("organizationName") != null ? (String) userProfile.get("organizationName")
                        : (userProfile.get("fullName") != null ? (String) userProfile.get("fullName") : null));
                if (ngoName != null && !ngoName.trim().isEmpty()) {
                    String address = (String) userProfile.get("address");
                    Double lat = userProfile.get("latitude") != null ? ((Number) userProfile.get("latitude")).doubleValue() : null;
                    Double lng = userProfile.get("longitude") != null ? ((Number) userProfile.get("longitude")).doubleValue() : null;
                    String regNum = userProfile.get("registrationNumber") != null ? (String) userProfile.get("registrationNumber")
                            : (userProfile.get("idNumber") != null ? (String) userProfile.get("idNumber") : "NGO-" + userIdOrNgoId);
                    ngo = Ngo.builder()
                            .id(userIdOrNgoId)
                            .userId(userIdOrNgoId)
                            .ngoName(ngoName)
                            .address(address != null ? address : "Registered NGO Address")
                            .latitude(lat)
                            .longitude(lng)
                            .registrationNumber(regNum)
                            .verificationStatus(verificationStatus != null ? verificationStatus : "PENDING")
                            .build();
                    ngo = ngoRepository.save(ngo);
                }
            }
        } else if (verificationStatus != null && !verificationStatus.equalsIgnoreCase(ngo.getVerificationStatus())) {
            ngo.setVerificationStatus(verificationStatus);
            ngoRepository.save(ngo);
        }

        if (ngo == null) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated NGO profile not found for user ID: " + userIdOrNgoId);
        }

        if (!"VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus())) {
            String currentStatus = ngo.getVerificationStatus() != null && !ngo.getVerificationStatus().isBlank() ? ngo.getVerificationStatus() : "PENDING";
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Only VERIFIED NGOs are authorized to claim donations. Your current verification status is " + currentStatus + "."
            );
        }

        LocalDateTime claimedAt = LocalDateTime.now();
        Query query = new Query(Criteria.where("id").is(donation.getId()).and("status").is("CREATED"));
        Update update = new Update()
                .set("claimedNgoId", ngo.getId())
                .set("claimedNgoName", ngo.getNgoName())
                .set("status", "NGO_ACCEPTED")
                .set("claimedAt", claimedAt)
                .set("scheduledPickupTime", scheduledPickupTime)
                .set("pickupWindowStart", pickupWindowStart)
                .set("pickupWindowEnd", pickupWindowEnd)
                .set("routingNotes", routingNotes != null ? routingNotes.trim() : null);
        FindAndModifyOptions options = new FindAndModifyOptions().returnNew(true);
        FoodDonation savedDonation = mongoTemplate.findAndModify(query, update, options, FoodDonation.class);

        if (savedDonation == null) {
            throw new ConflictException("Donation has already been claimed or is no longer available.");
        }

        // Notify DONOR that NGO accepted donation
        if (savedDonation.getDonorId() != null) {
            notificationService.sendNotification(
                    savedDonation.getDonorId(),
                    "DONOR",
                    "Donation Accepted by NGO 🏢",
                    "Your donation has been accepted by " + (ngo.getNgoName() != null ? ngo.getNgoName() : "an NGO") + ".",
                    "NGO_ACCEPTED",
                    savedDonation.getId()
            );
        }

        volunteerAssignmentService.triggerAutoAllocation(savedDonation, ngo);

        return donationRepository.findById(savedDonation.getId()).orElse(savedDonation);
    }

    public Map<String, Object> getDonationTracking(Long donationId, Long authUserId, boolean isAdmin) {
        FoodDonation donation = getDonationById(donationId);
        if (!isAdmin && authUserId != null) {
            boolean isOwner = authUserId.equals(donation.getDonorId());
            boolean isClaimedNgo = false;
            if (donation.getClaimedNgoId() != null) {
                Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                if (ngo != null && authUserId.equals(ngo.getUserId())) {
                    isClaimedNgo = true;
                }
                if (authUserId.equals(donation.getClaimedNgoId())) {
                    isClaimedNgo = true;
                }
            }
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
            boolean isAssignedVol = assignments.stream().anyMatch(a -> authUserId.equals(a.getVolunteerUserId()) || authUserId.equals(a.getVolunteerId()));

            if (!isOwner && !isClaimedNgo && !isAssignedVol) {
                throw new org.springframework.security.access.AccessDeniedException("Forbidden: Tracking is only visible to the donor, claimed NGO, assigned volunteer, or administrator.");
            }
        }
        return getDonationTracking(donationId);
    }

    public Map<String, Object> getDonationTracking(Long donationId) {
        FoodDonation donation = getDonationById(donationId);
        DeliveryTracking tracking = deliveryTrackingRepository.findTopByDonationIdOrderByUpdatedAtDesc(donationId).orElse(null);
        Ngo ngo = donation.getClaimedNgoId() != null ? ngoRepository.findById(donation.getClaimedNgoId()).orElse(null) : null;

        List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
        VolunteerAssignment assignment = assignments.isEmpty() ? null : assignments.get(0);

        Volunteer vol = null;
        if (assignment != null) {
            if (assignment.getVolunteerUserId() != null) {
                vol = volunteerRepository.findByUserId(assignment.getVolunteerUserId()).orElse(null);
            }
            if (vol == null && assignment.getVolunteerId() != null) {
                vol = volunteerRepository.findById(assignment.getVolunteerId()).orElse(null);
            }
        }

        Map<String, Object> donorInfo = new HashMap<>();
        donorInfo.put("name", donation.getDonorName() != null ? donation.getDonorName() : "Donor");
        donorInfo.put("address", donation.getPickupAddress());
        donorInfo.put("latitude", donation.getLatitude());
        donorInfo.put("longitude", donation.getLongitude());

        Map<String, Object> ngoInfo = new HashMap<>();
        ngoInfo.put("name", donation.getClaimedNgoName() != null ? donation.getClaimedNgoName() : (ngo != null ? ngo.getNgoName() : "Assigned NGO"));
        ngoInfo.put("address", ngo != null ? ngo.getAddress() : null);
        ngoInfo.put("latitude", ngo != null ? ngo.getLatitude() : null);
        ngoInfo.put("longitude", ngo != null ? ngo.getLongitude() : null);

        Map<String, Object> volInfo = new HashMap<>();
        if (vol != null || assignment != null) {
            volInfo.put("id", vol != null ? vol.getId() : (assignment != null ? assignment.getVolunteerId() : null));
            volInfo.put("name", vol != null ? vol.getFullName() : (assignment != null ? assignment.getVolunteerName() : "Volunteer Courier"));
            volInfo.put("phone", vol != null ? vol.getPhone() : null);
            volInfo.put("vehicleType", vol != null ? vol.getVehicleType() : null);
            volInfo.put("vehicleNumber", vol != null ? vol.getVehicleNumber() : null);
            volInfo.put("trustScore", vol != null && vol.getTrustScore() != null ? vol.getTrustScore() : null);
            volInfo.put("latitude", tracking != null && tracking.getCurrentLatitude() != null ? tracking.getCurrentLatitude() : (vol != null ? vol.getLatitude() : null));
            volInfo.put("longitude", tracking != null && tracking.getCurrentLongitude() != null ? tracking.getCurrentLongitude() : (vol != null ? vol.getLongitude() : null));
        }

        Map<String, Object> res = new HashMap<>();
        res.put("donationId", donation.getId());
        res.put("foodName", donation.getFoodName());
        res.put("quantityKg", donation.getQuantityKg());
        res.put("status", donation.getStatus());
        res.put("pickupAddress", donation.getPickupAddress());
        res.put("donor", donorInfo);
        res.put("ngo", ngoInfo);
        res.put("volunteer", volInfo);
        res.put("distanceRemainingKm", tracking != null ? tracking.getDistanceRemainingKm() : null);
        res.put("estimatedArrival", tracking != null && tracking.getEstimatedMinutesRemaining() != null ? tracking.getEstimatedMinutesRemaining() + " mins" : (assignment != null ? assignment.getEta() : "~10 mins"));
        res.put("lastUpdated", tracking != null && tracking.getUpdatedAt() != null ? tracking.getUpdatedAt().toString() : (donation.getCreatedAt() != null ? donation.getCreatedAt().toString() : LocalDateTime.now().toString()));
        res.put("history", buildStatusHistory(donation, assignment, tracking));

        return res;
    }

    private List<Map<String, Object>> buildStatusHistory(FoodDonation donation, VolunteerAssignment assignment, DeliveryTracking tracking) {
        List<Map<String, Object>> history = new ArrayList<>();

        Map<String, Object> h1 = new HashMap<>();
        h1.put("status", "CREATED");
        h1.put("label", "Donation Created");
        h1.put("timestamp", donation.getCreatedAt() != null ? donation.getCreatedAt().toString() : LocalDateTime.now().toString());
        history.add(h1);

        if (donation.getClaimedNgoId() != null || !"CREATED".equals(donation.getStatus())) {
            Map<String, Object> h2 = new HashMap<>();
            h2.put("status", "NGO_ACCEPTED");
            h2.put("label", "NGO Accepted");
            h2.put("timestamp", donation.getCreatedAt() != null ? donation.getCreatedAt().plusMinutes(2).toString() : LocalDateTime.now().toString());
            history.add(h2);
        }

        if (assignment != null || !"NGO_ACCEPTED".equals(donation.getStatus()) && !"CREATED".equals(donation.getStatus())) {
            Map<String, Object> h3 = new HashMap<>();
            h3.put("status", "VOLUNTEER_ASSIGNED");
            h3.put("label", "Volunteer Assigned");
            h3.put("timestamp", assignment != null && assignment.getAssignedAt() != null ? assignment.getAssignedAt().toString() : LocalDateTime.now().toString());
            history.add(h3);
        }

        Set<String> activeOrCompleted = Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (activeOrCompleted.contains(donation.getStatus())) {
            Map<String, Object> h4 = new HashMap<>();
            h4.put("status", "VOLUNTEER_ACCEPTED");
            h4.put("label", "Volunteer Accepted");
            h4.put("timestamp", tracking != null && tracking.getUpdatedAt() != null ? tracking.getUpdatedAt().toString() : LocalDateTime.now().toString());
            history.add(h4);
        }

        return history;
    }

    public void flagActiveDeliveriesForNgo(Long ngoId, String reason) {
        if (ngoId == null) return;
        List<FoodDonation> activeDeliveries = donationRepository.findByClaimedNgoId(ngoId);
        for (FoodDonation donation : activeDeliveries) {
            String status = donation.getStatus() != null ? donation.getStatus().toUpperCase() : "";
            if (!"COMPLETED".equals(status) && !"CANCELLED".equals(status) && !"REJECTED_FOOD_SAFETY".equals(status)) {
                String existingNotes = donation.getRoutingNotes() != null ? donation.getRoutingNotes() : "";
                String flagTag = "[ADMIN_REVIEW_FLAGGED: NGO authorization changed (" + (reason != null ? reason : "Suspended/Rejected") + ")]";
                if (!existingNotes.contains("[ADMIN_REVIEW_FLAGGED")) {
                    donation.setRoutingNotes((existingNotes + " " + flagTag).trim());
                    donationRepository.save(donation);
                }
            }
        }
    }

    public void syncNgoStatus(Long ngoId, String status, String reason) {
        if (ngoId == null) return;
        Ngo ngo = ngoRepository.findById(ngoId).orElseGet(() -> ngoRepository.findByUserId(ngoId).orElse(null));
        if (ngo != null && status != null) {
            ngo.setVerificationStatus(status);
            ngoRepository.save(ngo);
        }
        if ("SUSPENDED".equalsIgnoreCase(status) || "REJECTED".equalsIgnoreCase(status)) {
            flagActiveDeliveriesForNgo(ngoId, reason);
        }
    }
}
