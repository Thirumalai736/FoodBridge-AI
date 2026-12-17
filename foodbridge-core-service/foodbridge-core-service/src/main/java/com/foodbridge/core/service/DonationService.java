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

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DonationService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(DonationService.class);

    private static final Set<String> VALID_STATUSES = new HashSet<>(Arrays.asList(
            "CREATED",
            "AVAILABLE",
            "CLAIMED_BY_NGO",
            "NGO_ACCEPTED",
            "WAITING_FOR_VOLUNTEER",
            "VOLUNTEER_ASSIGNMENT_PENDING",
            "VOLUNTEER_ASSIGNED",
            "VOLUNTEER_ACCEPTED",
            "VOLUNTEER_REJECTED",
            "REASSIGNMENT_REQUIRED",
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
        ALLOWED_TRANSITIONS.put("CREATED", Set.of("NGO_OFFERED", "WAITING_FOR_NGO", "NGO_ACCEPTED", "CLAIMED_BY_NGO", "CANCELLED", "EXPIRED"));
        ALLOWED_TRANSITIONS.put("AVAILABLE", Set.of("NGO_OFFERED", "WAITING_FOR_NGO", "NGO_ACCEPTED", "CLAIMED_BY_NGO", "CANCELLED", "EXPIRED"));
        ALLOWED_TRANSITIONS.put("NGO_OFFERED", Set.of("NGO_OFFERED", "WAITING_FOR_NGO", "NGO_ACCEPTED", "CLAIMED_BY_NGO", "CANCELLED", "EXPIRED"));
        ALLOWED_TRANSITIONS.put("WAITING_FOR_NGO", Set.of("NGO_OFFERED", "NGO_ACCEPTED", "CLAIMED_BY_NGO", "CANCELLED", "EXPIRED"));
        ALLOWED_TRANSITIONS.put("CLAIMED_BY_NGO", Set.of("VOLUNTEER_ASSIGNED", "VOLUNTEER_ASSIGNMENT_PENDING", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ACCEPTED", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("NGO_ACCEPTED", Set.of("VOLUNTEER_ASSIGNED", "VOLUNTEER_ASSIGNMENT_PENDING", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ACCEPTED", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("WAITING_FOR_VOLUNTEER", Set.of("VOLUNTEER_ASSIGNED", "VOLUNTEER_ACCEPTED", "NGO_ACCEPTED", "CANCELLED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_ASSIGNMENT_PENDING", Set.of("VOLUNTEER_ASSIGNED", "VOLUNTEER_ACCEPTED", "NGO_ACCEPTED", "CANCELLED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_ASSIGNED", Set.of("VOLUNTEER_ACCEPTED", "VOLUNTEER_REJECTED", "REASSIGNMENT_REQUIRED", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ASSIGNMENT_PENDING", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "NGO_ACCEPTED", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_REJECTED", Set.of("VOLUNTEER_ASSIGNED", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ASSIGNMENT_PENDING", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("REASSIGNMENT_REQUIRED", Set.of("VOLUNTEER_ASSIGNED", "WAITING_FOR_VOLUNTEER", "VOLUNTEER_ASSIGNMENT_PENDING", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("VOLUNTEER_ACCEPTED", Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("EN_ROUTE_TO_DONOR", Set.of("AT_DONOR", "PICKED_UP", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("AT_DONOR", Set.of("PICKED_UP", "SAFETY_REVIEW_PENDING", "REJECTED_FOOD_SAFETY", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("SAFETY_REVIEW_PENDING", Set.of("AT_DONOR", "PICKED_UP", "REJECTED_FOOD_SAFETY", "CANCELLED"));
        ALLOWED_TRANSITIONS.put("REJECTED_FOOD_SAFETY", Set.of("CANCELLED", "RETURN_COMPLETED"));
        ALLOWED_TRANSITIONS.put("PICKED_UP", Set.of("IN_TRANSIT", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
        ALLOWED_TRANSITIONS.put("IN_TRANSIT", Set.of("AT_NGO", "CANCELLED", "RETURN_INITIATED", "REJECTED"));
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
    private final com.foodbridge.core.client.AiServiceClient aiServiceClient;
    private final NgoOfferService ngoOfferService;

    public DonationService(FoodDonationRepository donationRepository,
                           NgoRepository ngoRepository,
                           VolunteerAssignmentService volunteerAssignmentService,
                           NotificationService notificationService,
                           DeliveryTrackingRepository deliveryTrackingRepository,
                           VolunteerAssignmentRepository assignmentRepository,
                           VolunteerRepository volunteerRepository,
                           AuthServiceClient authServiceClient,
                           MongoTemplate mongoTemplate) {
        this(donationRepository, ngoRepository, volunteerAssignmentService, notificationService,
                deliveryTrackingRepository, assignmentRepository, volunteerRepository, authServiceClient, mongoTemplate, null, null);
    }

    public DonationService(FoodDonationRepository donationRepository,
                           NgoRepository ngoRepository,
                           VolunteerAssignmentService volunteerAssignmentService,
                           NotificationService notificationService,
                           DeliveryTrackingRepository deliveryTrackingRepository,
                           VolunteerAssignmentRepository assignmentRepository,
                           VolunteerRepository volunteerRepository,
                           AuthServiceClient authServiceClient,
                           MongoTemplate mongoTemplate,
                           com.foodbridge.core.client.AiServiceClient aiServiceClient) {
        this(donationRepository, ngoRepository, volunteerAssignmentService, notificationService,
                deliveryTrackingRepository, assignmentRepository, volunteerRepository, authServiceClient, mongoTemplate, aiServiceClient, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public DonationService(FoodDonationRepository donationRepository,
                           NgoRepository ngoRepository,
                           VolunteerAssignmentService volunteerAssignmentService,
                           NotificationService notificationService,
                           DeliveryTrackingRepository deliveryTrackingRepository,
                           VolunteerAssignmentRepository assignmentRepository,
                           VolunteerRepository volunteerRepository,
                           AuthServiceClient authServiceClient,
                           MongoTemplate mongoTemplate,
                           @org.springframework.beans.factory.annotation.Autowired(required = false) com.foodbridge.core.client.AiServiceClient aiServiceClient,
                           @org.springframework.beans.factory.annotation.Autowired(required = false) NgoOfferService ngoOfferService) {
        this.donationRepository = donationRepository;
        this.ngoRepository = ngoRepository;
        this.volunteerAssignmentService = volunteerAssignmentService;
        this.notificationService = notificationService;
        this.deliveryTrackingRepository = deliveryTrackingRepository;
        this.assignmentRepository = assignmentRepository;
        this.volunteerRepository = volunteerRepository;
        this.authServiceClient = authServiceClient;
        this.mongoTemplate = mongoTemplate;
        this.aiServiceClient = aiServiceClient;
        this.ngoOfferService = ngoOfferService;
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
        FoodDonationResponseDTO dto = FoodDonationResponseDTO.fromEntity(donation, authorized);
        List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donation.getId());
        if (assignments != null && !assignments.isEmpty()) {
            VolunteerAssignment assignment = assignments.stream()
                    .filter(a -> a != null && !"EXPIRED".equalsIgnoreCase(a.getStatus()) && !"REJECTED".equalsIgnoreCase(a.getStatus()) && !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                    .reduce((first, second) -> second)
                    .orElseGet(() -> assignments.get(assignments.size() - 1));

            boolean isTerminalAssignment = "EXPIRED".equalsIgnoreCase(assignment.getStatus()) || "REJECTED".equalsIgnoreCase(assignment.getStatus()) || "CANCELLED".equalsIgnoreCase(assignment.getStatus());
            boolean isWaitingDonation = "WAITING_FOR_VOLUNTEER".equalsIgnoreCase(donation.getStatus()) || "VOLUNTEER_ASSIGNMENT_PENDING".equalsIgnoreCase(donation.getStatus()) || "REASSIGNMENT_REQUIRED".equalsIgnoreCase(donation.getStatus());

            if (!isTerminalAssignment || !isWaitingDonation) {
                dto.setAssignedVolunteerId(assignment.getVolunteerId() != null ? assignment.getVolunteerId() : assignment.getVolunteerUserId());
                dto.setAssignedVolunteerName(assignment.getVolunteerName());
                if (authorized) {
                    Map<String, Object> volMap = new HashMap<>();
                    volMap.put("id", dto.getAssignedVolunteerId());
                    volMap.put("name", assignment.getVolunteerName());
                    volMap.put("status", assignment.getStatus());
                    volMap.put("eta", assignment.getEta());
                    dto.setVolunteer(volMap);
                }
            } else {
                dto.setAssignedVolunteerId(null);
                dto.setAssignedVolunteerName(null);
                dto.setVolunteer(null);
            }
        }
        return dto;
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
        return getAvailableDonationsSanitizedDTO(null);
    }

    public List<FoodDonationResponseDTO> getAvailableDonationsSanitizedDTO(Long authNgoUserId) {
        List<FoodDonation> list;
        if (authNgoUserId != null && ngoOfferService != null) {
            Set<Long> offeredIds = ngoOfferService.getActiveOfferedDonationIdsForNgo(authNgoUserId);
            if (offeredIds == null || offeredIds.isEmpty()) {
                list = Collections.emptyList();
            } else {
                list = new ArrayList<>();
                for (Long did : offeredIds) {
                    donationRepository.findById(did).ifPresent(list::add);
                }
            }
        } else {
            list = donationRepository.findByStatus("CREATED");
        }
        List<FoodDonationResponseDTO> dtos = new ArrayList<>();
        for (FoodDonation d : list) {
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

        // Strict safety check: block submission if evaluated as UNSAFE
        if (donation.getSafetyStatus() != null && "UNSAFE".equalsIgnoreCase(donation.getSafetyStatus().trim())) {
            throw new BadRequestException("Cannot create donation: Food safety evaluation marked as UNSAFE.");
        }

        // Truthful assessment status: never invent fixed 92% or 95% scores
        if (donation.getAssessmentStatus() == null || donation.getAssessmentStatus().trim().isEmpty()) {
            if (donation.getSafetyStatus() != null && !donation.getSafetyStatus().trim().isEmpty()) {
                donation.setAssessmentStatus("ASSESSED");
            } else {
                donation.setAssessmentStatus("NOT_ASSESSED");
            }
        }

        // If no photo is provided, do not assign a stock photo; store null
        if (donation.getImageUrl() != null && donation.getImageUrl().trim().isEmpty()) {
            donation.setImageUrl(null);
        }

        donation.setStatus("CREATED");

        // Validate and normalize quantity and units
        normalizeQuantityAndUnit(donation);

        FoodDonation saved = donationRepository.save(donation);

        // Nearest-NGO offer routing: route offer to nearest eligible verified NGO
        if (ngoOfferService != null && saved.getLatitude() != null && saved.getLongitude() != null) {
            try {
                ngoOfferService.routeOfferToNearestNgo(saved);
                saved = donationRepository.findById(saved.getId()).orElse(saved);
            } catch (Exception e) {
                log.warn("Could not route NGO offer immediately for donation {}: {}", saved.getId(), e.getMessage());
            }
        }

        return saved;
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
        FoodDonation donation = donationRepository.findById(id).orElseGet(() -> {
            VolunteerAssignment va = assignmentRepository.findById(id).orElse(null);
            if (va != null && va.getDonationId() != null) {
                return donationRepository.findById(va.getDonationId()).orElse(null);
            }
            return null;
        });
        if (donation == null) {
            throw new ResourceNotFoundException("Donation not found with id: " + id);
        }
        Long actualDonationId = donation.getId();
        String currentStatus = donation.getStatus() != null ? donation.getStatus().toUpperCase() : "CREATED";

        if ("NGO_ACCEPTED".equals(targetStatus) || "CLAIMED_BY_NGO".equals(targetStatus)) {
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
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(actualDonationId);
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
        if ("EN_ROUTE_TO_DONOR".equals(targetStatus)) {
            if (donation.getEnRouteAt() == null) donation.setEnRouteAt(LocalDateTime.now());
        } else if ("AT_DONOR".equals(targetStatus)) {
            if (donation.getAtDonorAt() == null) donation.setAtDonorAt(LocalDateTime.now());
        } else if ("PICKED_UP".equals(targetStatus)) {
            if (donation.getPickedUpAt() == null) donation.setPickedUpAt(LocalDateTime.now());
        } else if ("IN_TRANSIT".equals(targetStatus)) {
            if (donation.getInTransitAt() == null) donation.setInTransitAt(LocalDateTime.now());
        } else if ("AT_NGO".equals(targetStatus)) {
            if (donation.getAtNgoAt() == null) donation.setAtNgoAt(LocalDateTime.now());
        } else if ("DELIVERED".equals(targetStatus)) {
            if (donation.getDeliveredAt() == null) donation.setDeliveredAt(LocalDateTime.now());
        } else if ("COMPLETED".equals(targetStatus)) {
            if (donation.getDeliveredAt() == null) donation.setDeliveredAt(LocalDateTime.now());
            if (donation.getCompletedAt() == null) donation.setCompletedAt(LocalDateTime.now());
        }
        FoodDonation updated = donationRepository.save(donation);

        if ("DELIVERED".equals(targetStatus) || "COMPLETED".equals(targetStatus)) {
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(actualDonationId);
            for (VolunteerAssignment assignment : assignments) {
                assignment.setStatus(targetStatus);
                if ("DELIVERED".equals(targetStatus) && assignment.getDeliveredAt() == null) {
                    assignment.setDeliveredAt(LocalDateTime.now());
                }
                assignmentRepository.save(assignment);
                Long volId = assignment.getVolunteerId() != null ? assignment.getVolunteerId() : assignment.getVolunteerUserId();
                if (volId != null) {
                    volunteerRepository.findById(volId).ifPresent(v -> {
                        v.setIsAvailable(true);
                        volunteerRepository.save(v);
                    });
                    volunteerRepository.findByUserId(volId).ifPresent(v -> {
                        v.setIsAvailable(true);
                        volunteerRepository.save(v);
                    });
                }
            }

            triggerStatusNotifications(updated, targetStatus);
            recordOutcomeIfEligible(updated);
            return updated;
        }

        // Send notifications based on status transitions
        triggerStatusNotifications(updated, targetStatus);

        return updated;
    }

    private void triggerStatusNotifications(FoodDonation donation, String targetStatus) {
        Long donorId = donation.getDonorId();
        Long claimedNgoId = donation.getClaimedNgoId();

        if ("AT_DONOR".equals(targetStatus)) {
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
        } else if ("EN_ROUTE_TO_DONOR".equals(targetStatus)) {
            if (donorId != null) {
                notificationService.sendNotification(
                        donorId,
                        "DONOR",
                        "Volunteer En Route 🛵",
                        "Volunteer en route to donor location.",
                        "EN_ROUTE_TO_DONOR",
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
        String currentDonationStatus = donation.getStatus() != null ? donation.getStatus().toUpperCase() : "";
        if (!"CREATED".equals(currentDonationStatus) && !"AVAILABLE".equals(currentDonationStatus) && !"NGO_OFFERED".equals(currentDonationStatus)) {
            throw new ConflictException("Donation is not available for claim. Current status: " + donation.getStatus());
        }

        if (ngoOfferService != null && "NGO_OFFERED".equals(currentDonationStatus)) {
            Optional<NgoOffer> activeOffer = ngoOfferService.getActiveOfferForNgo(donation.getId(), userIdOrNgoId);
            if (activeOffer.isEmpty()) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Forbidden: No active dispatch offer exists for your NGO on donation #" + donation.getId()
                );
            }
        }

        if (scheduledPickupTimeStr == null || scheduledPickupTimeStr.trim().isEmpty()) {
            throw new BadRequestException("Scheduled pickup time is required for NGO claim.");
        }

        LocalDateTime scheduledPickupTime;
        try {
            if (scheduledPickupTimeStr.endsWith("Z") || scheduledPickupTimeStr.contains("+") ||
                    (scheduledPickupTimeStr.length() > 19 && (scheduledPickupTimeStr.charAt(19) == '+' || scheduledPickupTimeStr.charAt(19) == '-'))) {
                OffsetDateTime odt = OffsetDateTime.parse(scheduledPickupTimeStr);
                scheduledPickupTime = odt.atZoneSameInstant(ZoneId.of("Asia/Kolkata")).toLocalDateTime();
            } else {
                scheduledPickupTime = LocalDateTime.parse(scheduledPickupTimeStr, DateTimeFormatter.ISO_DATE_TIME);
            }
        } catch (Exception e1) {
            try {
                scheduledPickupTime = LocalDateTime.parse(scheduledPickupTimeStr);
            } catch (Exception e2) {
                try {
                    Instant instant = Instant.parse(scheduledPickupTimeStr);
                    scheduledPickupTime = LocalDateTime.ofInstant(instant, ZoneId.of("Asia/Kolkata"));
                } catch (Exception e3) {
                    throw new BadRequestException("Invalid scheduled pickup time format. ISO-8601 required.");
                }
            }
        }

        LocalDateTime nowKolkata = LocalDateTime.now(ZoneId.of("Asia/Kolkata"));
        if (!scheduledPickupTime.isAfter(nowKolkata.minusSeconds(60))) {
            throw new BadRequestException("Scheduled pickup time must be in the future.");
        }

        LocalDateTime expiryDeadline = null;
        if (donation.getExpiryHours() != null && donation.getExpiryHours() > 0) {
            LocalDateTime baseTime = donation.getCreatedAt() != null ? donation.getCreatedAt() : LocalDateTime.now();
            if (donation.getPreparedTime() != null && !donation.getPreparedTime().isBlank()) {
                try {
                    String pTime = donation.getPreparedTime().trim();
                    if (pTime.endsWith("Z") || pTime.contains("+") || (pTime.length() > 19 && (pTime.charAt(19) == '+' || pTime.charAt(19) == '-'))) {
                        baseTime = OffsetDateTime.parse(pTime).atZoneSameInstant(ZoneId.of("Asia/Kolkata")).toLocalDateTime();
                    } else {
                        baseTime = LocalDateTime.parse(pTime, DateTimeFormatter.ISO_DATE_TIME);
                    }
                } catch (Exception ignored) {
                }
            }
            expiryDeadline = baseTime.plusHours(donation.getExpiryHours());
            if (scheduledPickupTime.isAfter(expiryDeadline)) {
                throw new BadRequestException("Scheduled pickup time cannot exceed donation expiry deadline (" + expiryDeadline + ").");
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

        if (userProfile != null) {
            String accStatus = userProfile.get("status") != null ? String.valueOf(userProfile.get("status"))
                    : (userProfile.get("accountStatus") != null ? String.valueOf(userProfile.get("accountStatus")) : null);
            if (accStatus != null && !"ACTIVE".equalsIgnoreCase(accStatus)) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Forbidden: NGO account is " + accStatus + ". Only ACTIVE accounts may claim donations."
                );
            }
        }

        String verificationStatus = null;
        if (userProfile != null) {
            if (userProfile.get("ngoVerificationStatus") != null) {
                verificationStatus = String.valueOf(userProfile.get("ngoVerificationStatus"));
            } else if (userProfile.get("verificationStatus") != null) {
                verificationStatus = String.valueOf(userProfile.get("verificationStatus"));
            }
        }
        if (verificationStatus == null && ngo != null && ngo.getVerificationStatus() != null) {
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

        if (!"VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus()) && !"VERIFIED".equalsIgnoreCase(verificationStatus)) {
            String currentStatus = verificationStatus != null ? verificationStatus : (ngo.getVerificationStatus() != null && !ngo.getVerificationStatus().isBlank() ? ngo.getVerificationStatus() : "PENDING");
            throw new org.springframework.security.access.AccessDeniedException(
                    "Forbidden: Only VERIFIED NGOs are authorized to claim donations. Your current verification status is " + currentStatus + "."
            );
        }

        LocalDateTime claimedAt = LocalDateTime.now();
        Criteria statusCriteria = new Criteria().orOperator(
                Criteria.where("status").is("CREATED"),
                Criteria.where("status").is("AVAILABLE"),
                Criteria.where("status").is("NGO_OFFERED")
        );
        Query query = new Query(Criteria.where("id").is(donation.getId()).andOperator(statusCriteria));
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

        if (ngoOfferService != null) {
            ngoOfferService.acceptOffer(savedDonation.getId(), ngo.getId(), ngo.getUserId());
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

        Optional<VolunteerAssignment> autoAssignment = Optional.empty();
        try {
            autoAssignment = volunteerAssignmentService.triggerAutoAllocation(savedDonation, ngo);
        } catch (Exception e) {
            log.error("Technical error during volunteer auto-allocation for donation {}: {}", savedDonation.getId(), e.getMessage(), e);
        }

        if (autoAssignment.isPresent() && autoAssignment.get().getVolunteerId() != null) {
            savedDonation.setStatus("VOLUNTEER_ASSIGNED");
            if (savedDonation.getVolunteerAssignedAt() == null) {
                savedDonation.setVolunteerAssignedAt(LocalDateTime.now());
            }
            FoodDonation saved = donationRepository.save(savedDonation);
            if (saved != null) {
                savedDonation = saved;
            }
        } else {
            savedDonation.setStatus("VOLUNTEER_ASSIGNMENT_PENDING");
            FoodDonation saved = donationRepository.save(savedDonation);
            if (saved != null) {
                savedDonation = saved;
            }
        }

        return donationRepository.findById(savedDonation.getId()).orElse(savedDonation);
    }

    public Map<String, Object> getDonationTracking(Long donationId, Long authUserId, boolean isAdmin) {
        FoodDonation donation = getDonationById(donationId);
        if (!isAdmin) {
            if (authUserId == null) {
                throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated user ID could not be resolved.");
            }
            boolean isOwner = authUserId.equals(donation.getDonorId());
            boolean isClaimedVerifiedNgo = false;
            if (donation.getClaimedNgoId() != null) {
                Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                if (ngo != null && "VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus())) {
                    if (authUserId.equals(ngo.getUserId()) || authUserId.equals(ngo.getId()) || authUserId.equals(donation.getClaimedNgoId())) {
                        isClaimedVerifiedNgo = true;
                    }
                }
            }
            List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
            Set<String> activeAssignmentStatuses = Set.of(
                    "PENDING", "OFFERED", "ACCEPTED", "IN_PROGRESS", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED"
            );
            boolean isAssignedVol = assignments.stream()
                    .filter(a -> a != null && a.getStatus() != null && activeAssignmentStatuses.contains(a.getStatus().toUpperCase()))
                    .anyMatch(a -> authUserId.equals(a.getVolunteerUserId()) || authUserId.equals(a.getVolunteerId()));

            if (!isOwner && !isClaimedVerifiedNgo && !isAssignedVol) {
                throw new org.springframework.security.access.AccessDeniedException("Forbidden: Tracking is only visible to the donor, claiming verified NGO, active assigned volunteer, or administrator.");
            }
        }
        return getDonationTracking(donationId);
    }

    public Map<String, Object> getDonationTracking(Long donationId) {
        FoodDonation donation = getDonationById(donationId);
        DeliveryTracking tracking = deliveryTrackingRepository.findTopByDonationIdOrderByUpdatedAtDesc(donationId).orElse(null);
        Ngo ngo = donation.getClaimedNgoId() != null ? ngoRepository.findById(donation.getClaimedNgoId()).orElse(null) : null;

        List<VolunteerAssignment> assignments = assignmentRepository.findByDonationId(donationId);
        VolunteerAssignment assignment = assignments.stream()
                .filter(a -> a != null && !"EXPIRED".equalsIgnoreCase(a.getStatus()) && !"REJECTED".equalsIgnoreCase(a.getStatus()) && !"CANCELLED".equalsIgnoreCase(a.getStatus()))
                .reduce((first, second) -> second)
                .orElse(null);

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
        Map<String, Object> latestLocation = null;

        if (vol != null || assignment != null) {
            volInfo.put("id", vol != null ? vol.getId() : (assignment != null ? assignment.getVolunteerId() : null));
            volInfo.put("name", vol != null ? vol.getFullName() : (assignment != null ? assignment.getVolunteerName() : "Volunteer Courier"));

            boolean isAssignmentAccepted = assignment != null && (
                    "ACCEPTED".equalsIgnoreCase(assignment.getStatus()) ||
                    "IN_PROGRESS".equalsIgnoreCase(assignment.getStatus()) ||
                    "PICKED_UP".equalsIgnoreCase(assignment.getStatus()) ||
                    "DELIVERED".equalsIgnoreCase(assignment.getStatus()) ||
                    "COMPLETED".equalsIgnoreCase(assignment.getStatus())
            );
            if (isAssignmentAccepted && vol != null && vol.getPhone() != null && !vol.getPhone().isBlank()) {
                volInfo.put("phone", vol.getPhone());
                volInfo.put("phoneAvailable", true);
            } else {
                volInfo.put("phone", null);
                volInfo.put("phoneAvailable", false);
            }

            volInfo.put("vehicleType", vol != null ? vol.getVehicleType() : null);
            volInfo.put("vehicleNumber", vol != null ? vol.getVehicleNumber() : null);
            volInfo.put("trustScore", vol != null && vol.getTrustScore() != null ? vol.getTrustScore() : null);

            Double lat = tracking != null && tracking.getCurrentLatitude() != null ? tracking.getCurrentLatitude() : (vol != null ? vol.getLatitude() : null);
            Double lng = tracking != null && tracking.getCurrentLongitude() != null ? tracking.getCurrentLongitude() : (vol != null ? vol.getLongitude() : null);
            volInfo.put("latitude", lat);
            volInfo.put("longitude", lng);

            if (tracking != null && tracking.getCurrentLatitude() != null && tracking.getCurrentLongitude() != null) {
                latestLocation = new HashMap<>();
                latestLocation.put("latitude", tracking.getCurrentLatitude());
                latestLocation.put("longitude", tracking.getCurrentLongitude());
                LocalDateTime recAt = tracking.getUpdatedAt();
                latestLocation.put("recordedAt", recAt != null ? recAt.toString() : null);
                boolean isStale = recAt != null ? recAt.isBefore(LocalDateTime.now().minusMinutes(2)) : true;
                latestLocation.put("stale", isStale);
                latestLocation.put("isLive", !isStale);
                latestLocation.put("label", isStale ? "Stale live telemetry" : "Live GPS telemetry");
            } else if (vol != null && vol.getLatitude() != null && vol.getLongitude() != null) {
                latestLocation = new HashMap<>();
                latestLocation.put("latitude", vol.getLatitude());
                latestLocation.put("longitude", vol.getLongitude());
                latestLocation.put("recordedAt", null);
                latestLocation.put("stale", true);
                latestLocation.put("isLive", false);
                latestLocation.put("label", "Last known profile location");
            }
        }

        Map<String, Object> res = new HashMap<>();
        res.put("donationId", donation.getId());
        res.put("foodName", donation.getFoodName());
        res.put("quantityKg", donation.getQuantityKg());
        res.put("status", donation.getStatus());
        res.put("donationStatus", donation.getStatus());
        res.put("assignmentStatus", assignment != null ? assignment.getStatus() : null);
        res.put("pickupAddress", donation.getPickupAddress());
        res.put("donor", donorInfo);
        res.put("ngo", ngoInfo);
        res.put("volunteer", volInfo.isEmpty() ? null : volInfo);
        res.put("latestLocation", latestLocation);
        res.put("distanceRemainingKm", tracking != null ? tracking.getDistanceRemainingKm() : null);
        res.put("estimatedArrival", tracking != null && tracking.getEstimatedMinutesRemaining() != null ? tracking.getEstimatedMinutesRemaining() + " mins" : (assignment != null && assignment.getEta() != null ? assignment.getEta() : null));
        res.put("lastUpdated", tracking != null && tracking.getUpdatedAt() != null ? tracking.getUpdatedAt().toString() : (donation.getUpdatedAt() != null ? donation.getUpdatedAt().toString() : (donation.getCreatedAt() != null ? donation.getCreatedAt().toString() : null)));

        List<Map<String, Object>> timeline = buildStatusHistory(donation, assignment, tracking);
        res.put("timeline", timeline);
        res.put("history", timeline);

        return res;
    }

    private List<Map<String, Object>> buildStatusHistory(FoodDonation donation, VolunteerAssignment assignment, DeliveryTracking tracking) {
        List<Map<String, Object>> history = new ArrayList<>();
        String currentStatus = donation.getStatus() != null ? donation.getStatus().toUpperCase() : "CREATED";

        Map<String, Object> h1 = new HashMap<>();
        h1.put("status", "CREATED");
        h1.put("label", "Donation Created");
        h1.put("timestamp", donation.getCreatedAt() != null ? donation.getCreatedAt().toString() : null);
        h1.put("completed", true);
        history.add(h1);

        if (donation.getClaimedAt() != null || donation.getClaimedNgoId() != null || (!"CREATED".equals(currentStatus) && !"AVAILABLE".equals(currentStatus))) {
            Map<String, Object> h2 = new HashMap<>();
            h2.put("status", "NGO_ACCEPTED");
            h2.put("label", "NGO Accepted");
            h2.put("timestamp", donation.getClaimedAt() != null ? donation.getClaimedAt().toString() : null);
            h2.put("completed", true);
            history.add(h2);
        }

        if (donation.getVolunteerAssignedAt() != null || assignment != null || (!"NGO_ACCEPTED".equals(currentStatus) && !"CLAIMED_BY_NGO".equals(currentStatus) && !"VOLUNTEER_ASSIGNMENT_PENDING".equals(currentStatus) && !"CREATED".equals(currentStatus) && !"AVAILABLE".equals(currentStatus))) {
            Map<String, Object> h3 = new HashMap<>();
            h3.put("status", "VOLUNTEER_ASSIGNED");
            h3.put("label", "Volunteer Assigned");
            LocalDateTime assignedTime = donation.getVolunteerAssignedAt() != null ? donation.getVolunteerAssignedAt() : (assignment != null ? assignment.getAssignedAt() : null);
            h3.put("timestamp", assignedTime != null ? assignedTime.toString() : null);
            h3.put("completed", true);
            history.add(h3);
        }

        Set<String> acceptedOrBeyond = Set.of("VOLUNTEER_ACCEPTED", "EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getVolunteerAcceptedAt() != null || acceptedOrBeyond.contains(currentStatus) || (assignment != null && "ACCEPTED".equalsIgnoreCase(assignment.getStatus()))) {
            Map<String, Object> h4 = new HashMap<>();
            h4.put("status", "VOLUNTEER_ACCEPTED");
            h4.put("label", "Volunteer Accepted Dispatch");
            LocalDateTime acceptedTime = donation.getVolunteerAcceptedAt() != null ? donation.getVolunteerAcceptedAt() : (assignment != null ? assignment.getAcceptedAt() : null);
            h4.put("timestamp", acceptedTime != null ? acceptedTime.toString() : null);
            h4.put("completed", true);
            history.add(h4);
        }

        Set<String> enRouteOrBeyond = Set.of("EN_ROUTE_TO_DONOR", "AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getEnRouteAt() != null || enRouteOrBeyond.contains(currentStatus)) {
            Map<String, Object> h5 = new HashMap<>();
            h5.put("status", "EN_ROUTE_TO_DONOR");
            h5.put("label", "En Route to Donor");
            h5.put("timestamp", donation.getEnRouteAt() != null ? donation.getEnRouteAt().toString() : null);
            h5.put("completed", true);
            history.add(h5);
        }

        Set<String> atDonorOrBeyond = Set.of("AT_DONOR", "PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getAtDonorAt() != null || atDonorOrBeyond.contains(currentStatus)) {
            Map<String, Object> h6 = new HashMap<>();
            h6.put("status", "AT_DONOR");
            h6.put("label", "Arrived at Donor Location");
            h6.put("timestamp", donation.getAtDonorAt() != null ? donation.getAtDonorAt().toString() : null);
            h6.put("completed", true);
            history.add(h6);
        }

        Set<String> pickedUpOrBeyond = Set.of("PICKED_UP", "IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getPickedUpAt() != null || pickedUpOrBeyond.contains(currentStatus)) {
            Map<String, Object> h7 = new HashMap<>();
            h7.put("status", "PICKED_UP");
            h7.put("label", "Food Inspected & Picked Up");
            LocalDateTime pickedUpTime = donation.getPickedUpAt() != null ? donation.getPickedUpAt() : (assignment != null ? assignment.getPickupAt() : null);
            h7.put("timestamp", pickedUpTime != null ? pickedUpTime.toString() : null);
            h7.put("completed", true);
            history.add(h7);
        }

        Set<String> inTransitOrBeyond = Set.of("IN_TRANSIT", "AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getInTransitAt() != null || inTransitOrBeyond.contains(currentStatus)) {
            Map<String, Object> h8 = new HashMap<>();
            h8.put("status", "IN_TRANSIT");
            h8.put("label", "In Transit to NGO");
            h8.put("timestamp", donation.getInTransitAt() != null ? donation.getInTransitAt().toString() : null);
            h8.put("completed", true);
            history.add(h8);
        }

        Set<String> atNgoOrBeyond = Set.of("AT_NGO", "DELIVERED", "COMPLETED");
        if (donation.getAtNgoAt() != null || atNgoOrBeyond.contains(currentStatus)) {
            Map<String, Object> h9 = new HashMap<>();
            h9.put("status", "AT_NGO");
            h9.put("label", "Arrived at NGO Facility");
            h9.put("timestamp", donation.getAtNgoAt() != null ? donation.getAtNgoAt().toString() : null);
            h9.put("completed", true);
            history.add(h9);
        }

        Set<String> deliveredOrBeyond = Set.of("DELIVERED", "COMPLETED");
        if (donation.getDeliveredAt() != null || deliveredOrBeyond.contains(currentStatus)) {
            Map<String, Object> h10 = new HashMap<>();
            h10.put("status", "DELIVERED");
            h10.put("label", "Delivered to NGO");
            LocalDateTime deliveredTime = donation.getDeliveredAt() != null ? donation.getDeliveredAt() : (assignment != null ? assignment.getDeliveredAt() : null);
            h10.put("timestamp", deliveredTime != null ? deliveredTime.toString() : null);
            h10.put("completed", true);
            history.add(h10);
        }

        if (donation.getCompletedAt() != null || "COMPLETED".equals(currentStatus)) {
            Map<String, Object> h11 = new HashMap<>();
            h11.put("status", "COMPLETED");
            h11.put("label", "Donation Handover Completed");
            h11.put("timestamp", donation.getCompletedAt() != null ? donation.getCompletedAt().toString() : null);
            h11.put("completed", true);
            history.add(h11);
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

    private void recordOutcomeIfEligible(FoodDonation donation) {
        if (donation == null || Boolean.TRUE.equals(donation.getOutcomeRecorded())) {
            return;
        }
        if (aiServiceClient == null) {
            return;
        }

        try {
            double prepQty = donation.getQuantityKg() != null ? donation.getQuantityKg() : 20.0;
            int guests = donation.getNumberOfMeals() != null ? donation.getNumberOfMeals() : (int) Math.round(prepQty * 2.5);
            double actualLeftover = donation.getActualLeftoverKg() != null ? donation.getActualLeftoverKg() : prepQty;

            Map<String, Object> payload = new HashMap<>();
            payload.put("outcomeReference", String.valueOf(donation.getId()));
            payload.put("donationId", donation.getId());
            payload.put("preparedQuantityKg", prepQty);
            payload.put("expectedAttendees", guests);
            payload.put("eventType", donation.getFoodType() != null ? donation.getFoodType() : "OTHER");
            payload.put("mealType", donation.getMealType() != null ? donation.getMealType() : "LUNCH");
            payload.put("foodCategory", donation.getCategory() != null ? donation.getCategory() : "COOKED_FOOD");
            payload.put("dayOfWeek", donation.getCreatedAt() != null ? donation.getCreatedAt().getDayOfWeek().name() : LocalDateTime.now().getDayOfWeek().name());
            payload.put("actualLeftoverKg", actualLeftover);
            payload.put("completionTimestamp", LocalDateTime.now().toString());

            Map<String, Object> res = aiServiceClient.recordOutcome(payload);
            if (res != null && Boolean.TRUE.equals(res.get("recorded"))) {
                donation.setOutcomeRecorded(true);
                donationRepository.save(donation);
                log.info("Successfully recorded completed donation outcome to AI Service for donation #{}", donation.getId());
            }
        } catch (Exception e) {
            log.warn("Failed to record completed donation outcome for donation #{}: {}", donation.getId(), e.getMessage());
        }
    }

    public com.foodbridge.core.entity.NgoOffer rejectNgoOffer(Long donationId, Long ngoUserId) {
        if (ngoOfferService == null) {
            throw new BadRequestException("NGO offer routing service is not available.");
        }
        return ngoOfferService.rejectOffer(donationId, ngoUserId);
    }

    public List<com.foodbridge.core.dto.VolunteerDTOs.AvailableVolunteerDTO> getAvailableVolunteers(Long donationId, Long authUserId, boolean isAdmin) {
        FoodDonation donation = getDonationById(donationId);
        if (!isAdmin && authUserId != null) {
            if (donation.getClaimedNgoId() != null) {
                boolean matchesNgo = authUserId.equals(donation.getClaimedNgoId());
                if (!matchesNgo) {
                    Ngo ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
                    if (ngo != null && authUserId.equals(ngo.getUserId())) {
                        matchesNgo = true;
                    }
                }
                if (!matchesNgo) {
                    throw new org.springframework.security.access.AccessDeniedException("Forbidden: Only the claimed NGO can view available volunteers for this donation.");
                }
            }
        }
        return volunteerAssignmentService.getAvailableVolunteersForDonation(donation);
    }

    public FoodDonation assignVolunteer(Long donationId, Long volunteerId, Long authUserId, boolean isAdmin) {
        FoodDonation donation = getDonationById(donationId);
        Ngo ngo = null;
        if (donation.getClaimedNgoId() != null) {
            ngo = ngoRepository.findById(donation.getClaimedNgoId()).orElse(null);
            if (ngo == null) {
                ngo = ngoRepository.findByUserId(donation.getClaimedNgoId()).orElse(null);
            }
        }
        if (!isAdmin && authUserId != null) {
            boolean matchesNgo = (donation.getClaimedNgoId() != null && authUserId.equals(donation.getClaimedNgoId())) ||
                    (ngo != null && authUserId.equals(ngo.getUserId()));
            if (!matchesNgo) {
                throw new org.springframework.security.access.AccessDeniedException("Forbidden: Only the claimed NGO can assign a volunteer for this donation.");
            }
        }
        if (ngo == null) {
            throw new BadRequestException("Donation has not been claimed by a valid NGO.");
        }

        volunteerAssignmentService.assignVolunteerManually(donation, volunteerId, ngo);
        return donationRepository.findById(donation.getId()).orElse(donation);
    }
}

