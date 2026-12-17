package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.dto.VolunteerOfferDTO;
import com.foodbridge.core.entity.DeliveryTracking;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.DeliveryTrackingRepository;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerAssignmentRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class VolunteerService {

    private static final Logger log = LoggerFactory.getLogger(VolunteerService.class);

    private final VolunteerAssignmentRepository assignmentRepository;
    private final VolunteerAssignmentService assignmentService;
    private final NgoRepository ngoRepository;
    private final VolunteerRepository volunteerRepository;
    private final DeliveryTrackingRepository deliveryTrackingRepository;
    private final AuthServiceClient authServiceClient;
    private final FoodDonationRepository donationRepository;

    public VolunteerService(VolunteerAssignmentRepository assignmentRepository,
                            VolunteerAssignmentService assignmentService,
                            NgoRepository ngoRepository,
                            VolunteerRepository volunteerRepository,
                            DeliveryTrackingRepository deliveryTrackingRepository,
                            AuthServiceClient authServiceClient) {
        this(assignmentRepository, assignmentService, ngoRepository, volunteerRepository, deliveryTrackingRepository, authServiceClient, null);
    }

    @Autowired
    public VolunteerService(VolunteerAssignmentRepository assignmentRepository,
                            VolunteerAssignmentService assignmentService,
                            NgoRepository ngoRepository,
                            VolunteerRepository volunteerRepository,
                            DeliveryTrackingRepository deliveryTrackingRepository,
                            AuthServiceClient authServiceClient,
                            @Autowired(required = false) FoodDonationRepository donationRepository) {
        this.assignmentRepository = assignmentRepository;
        this.assignmentService = assignmentService;
        this.ngoRepository = ngoRepository;
        this.volunteerRepository = volunteerRepository;
        this.deliveryTrackingRepository = deliveryTrackingRepository;
        this.authServiceClient = authServiceClient;
        this.donationRepository = donationRepository;
    }

    public Optional<VolunteerAssignment> getPendingAssignment(Long volunteerUserId) {
        if (volunteerUserId == null) {
            return Optional.empty();
        }
        List<String> pendingStatuses = List.of("PENDING", "OFFERED", "pending", "offered");
        Optional<VolunteerAssignment> byUser = assignmentRepository.findFirstByVolunteerUserIdAndStatusIn(volunteerUserId, pendingStatuses);
        Optional<VolunteerAssignment> opt = byUser.isPresent() ? byUser : assignmentRepository.findFirstByVolunteerIdAndStatusIn(volunteerUserId, pendingStatuses);
        if (opt.isEmpty()) {
            return Optional.empty();
        }
        VolunteerAssignment a = opt.get();
        if (a.getExpiresAt() != null && a.getExpiresAt().isBefore(LocalDateTime.now())) {
            log.info("Assignment {} for volunteer {} has expired at {}", a.getId(), volunteerUserId, a.getExpiresAt());
            a.setStatus("EXPIRED");
            assignmentRepository.save(a);
            Long volId = a.getVolunteerId() != null ? a.getVolunteerId() : a.getVolunteerUserId();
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
            return Optional.empty();
        }

        VolunteerAssignment copy = VolunteerAssignment.builder()
                .id(a.getId())
                .pickupId(a.getPickupId())
                .donationId(a.getDonationId())
                .donorId(a.getDonorId())
                .pickupLatitude(a.getPickupLatitude())
                .pickupLongitude(a.getPickupLongitude())
                .destinationLatitude(a.getDestinationLatitude())
                .destinationLongitude(a.getDestinationLongitude())
                .ngoId(a.getNgoId())
                .volunteerId(a.getVolunteerId())
                .volunteerUserId(a.getVolunteerUserId())
                .volunteerName(a.getVolunteerName())
                .status(a.getStatus())
                .foodName(a.getFoodName())
                .donorName(a.getDonorName())
                .donorAddress(DonationService.sanitizeAddress(a.getDonorAddress()))
                .ngoName(a.getNgoName())
                .ngoAddress(a.getNgoAddress())
                .distanceKm(a.getDistanceKm())
                .eta(a.getEta())
                .assignedAt(a.getAssignedAt())
                .expiresAt(a.getExpiresAt())
                .scheduledPickupTime(a.getScheduledPickupTime())
                .pickupWindowStart(a.getPickupWindowStart())
                .pickupWindowEnd(a.getPickupWindowEnd())
                .routingNotes(a.getRoutingNotes())
                .build();
        copy.setRemainingSeconds(a.getRemainingSeconds());
        return Optional.of(copy);
    }

    public List<VolunteerOfferDTO> getMyOffers(Long volunteerUserId) {
        if (volunteerUserId == null) {
            return Collections.emptyList();
        }

        List<VolunteerAssignment> listUser = assignmentRepository.findByVolunteerUserIdAndStatusIn(
                volunteerUserId, List.of("PENDING", "OFFERED", "pending", "offered"));
        List<VolunteerAssignment> listId = assignmentRepository.findByVolunteerIdAndStatusIn(
                volunteerUserId, List.of("PENDING", "OFFERED", "pending", "offered"));

        Map<Long, VolunteerAssignment> combined = new LinkedHashMap<>();
        if (listUser != null) {
            for (VolunteerAssignment a : listUser) {
                if (a != null && a.getId() != null) combined.put(a.getId(), a);
            }
        }
        if (listId != null) {
            for (VolunteerAssignment a : listId) {
                if (a != null && a.getId() != null) combined.put(a.getId(), a);
            }
        }

        if (combined.isEmpty()) {
            return Collections.emptyList();
        }

        List<VolunteerOfferDTO> offers = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (VolunteerAssignment a : combined.values()) {
            if (a.getExpiresAt() != null && a.getExpiresAt().isBefore(now)) {
                log.info("Assignment {} for volunteer {} is expired, expiring it", a.getId(), volunteerUserId);
                a.setStatus("EXPIRED");
                assignmentRepository.save(a);
                Long volId = a.getVolunteerId() != null ? a.getVolunteerId() : a.getVolunteerUserId();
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
                continue;
            }

            FoodDonation donation = null;
            if (donationRepository != null && a.getDonationId() != null) {
                donation = donationRepository.findById(a.getDonationId()).orElse(null);
            }

            if (donation != null) {
                String dStatus = donation.getStatus();
                if ("CANCELLED".equalsIgnoreCase(dStatus) ||
                    "EXPIRED".equalsIgnoreCase(dStatus) ||
                    "DELIVERED".equalsIgnoreCase(dStatus) ||
                    "COMPLETED".equalsIgnoreCase(dStatus) ||
                    "RETURN_INITIATED".equalsIgnoreCase(dStatus) ||
                    "REJECTED".equalsIgnoreCase(dStatus)) {
                    continue;
                }
            }

            VolunteerOfferDTO dto = new VolunteerOfferDTO();
            dto.setAssignmentId(String.valueOf(a.getId()));
            dto.setDonationId(a.getDonationId() != null ? String.valueOf(a.getDonationId()) : null);
            dto.setStatus(a.getStatus());
            dto.setFoodName(a.getFoodName() != null ? a.getFoodName() : (donation != null ? donation.getFoodName() : ""));
            dto.setFoodCategory(donation != null && donation.getCategory() != null ? donation.getCategory() : "");
            dto.setQuantity(donation != null && donation.getQuantityKg() != null ? donation.getQuantityKg() : 0.0);
            dto.setQuantityUnit(donation != null && donation.getUnit() != null ? donation.getUnit() : "kg");
            dto.setDonorName(a.getDonorName() != null ? a.getDonorName() : (donation != null ? donation.getDonorName() : ""));
            dto.setDonorAddress(DonationService.sanitizeAddress(a.getDonorAddress() != null ? a.getDonorAddress() : (donation != null ? donation.getPickupAddress() : "")));
            dto.setPickupLatitude(a.getPickupLatitude() != null ? a.getPickupLatitude() : (donation != null ? donation.getLatitude() : null));
            dto.setPickupLongitude(a.getPickupLongitude() != null ? a.getPickupLongitude() : (donation != null ? donation.getLongitude() : null));
            dto.setNgoId(a.getNgoId() != null ? String.valueOf(a.getNgoId()) : "");
            dto.setNgoName(a.getNgoName() != null ? a.getNgoName() : "");
            dto.setNgoAddress(a.getNgoAddress() != null ? a.getNgoAddress() : "");
            dto.setDestinationLatitude(a.getDestinationLatitude());
            dto.setDestinationLongitude(a.getDestinationLongitude());
            dto.setDistanceKm(a.getDistanceKm());

            Integer estMinutes = null;
            if (a.getEta() != null && a.getEta().matches(".*\\d+.*")) {
                try {
                    String digits = a.getEta().replaceAll("[^0-9]", "");
                    if (!digits.isEmpty()) estMinutes = Integer.parseInt(digits);
                } catch (Exception ignored) {}
            }
            if (estMinutes == null && a.getDistanceKm() != null) {
                estMinutes = (int) Math.round(a.getDistanceKm() * 3.0);
            }
            dto.setEstimatedRideMinutes(estMinutes);

            dto.setScheduledPickupTime(a.getScheduledPickupTime() != null ? a.getScheduledPickupTime().toString() : (donation != null && donation.getScheduledPickupTime() != null ? donation.getScheduledPickupTime().toString() : null));
            dto.setOfferedAt(a.getAssignedAt() != null ? a.getAssignedAt().toString() : null);
            dto.setExpiresAt(a.getExpiresAt() != null ? a.getExpiresAt().toString() : null);

            offers.add(dto);
        }

        return offers;
    }

    public VolunteerAssignment acceptAssignment(Long assignmentId, Long volunteerUserId) {
        return assignmentService.acceptAssignment(assignmentId, volunteerUserId);
    }

    public VolunteerAssignment acceptAssignment(Long assignmentId) {
        return assignmentService.acceptAssignment(assignmentId, null);
    }

    public VolunteerAssignment rejectAssignment(Long assignmentId, Long volunteerUserId) {
        return assignmentService.rejectAssignment(assignmentId, volunteerUserId);
    }

    public VolunteerAssignment rejectAssignment(Long assignmentId) {
        return assignmentService.rejectAssignment(assignmentId, null);
    }

    public List<VolunteerAssignment> getAssignmentsByVolunteer(Long volunteerUserId) {
        if (volunteerUserId == null) {
            return List.of();
        }
        List<VolunteerAssignment> list = assignmentRepository.findByVolunteerUserId(volunteerUserId);
        if (list == null || list.isEmpty()) {
            return assignmentRepository.findByVolunteerId(volunteerUserId);
        }
        return list;
    }

    public List<VolunteerAssignment> getAssignmentsByNgo(Long ngoUserId) {
        if (ngoUserId == null) {
            return List.of();
        }
        Optional<Ngo> ngoOpt = ngoRepository.findByUserId(ngoUserId);
        Long ngoId = ngoOpt.map(Ngo::getId).orElse(ngoUserId);
        List<VolunteerAssignment> list = assignmentRepository.findByNgoId(ngoId);
        if ((list == null || list.isEmpty()) && !ngoId.equals(ngoUserId)) {
            return assignmentRepository.findByNgoId(ngoUserId);
        }
        return list != null ? list : List.of();
    }

    public DeliveryTracking updateLocation(Long assignmentOrDonationId, Double lat, Double lng, String trackingStatus, Double speed, Double distanceRemaining, String eta, Long userId) {
        if (assignmentOrDonationId == null) {
            throw new BadRequestException("Assignment or Donation ID is required.");
        }
        VolunteerAssignment assignment = assignmentRepository.findById(assignmentOrDonationId)
                .orElseGet(() -> {
                    List<VolunteerAssignment> list = assignmentRepository.findByDonationId(assignmentOrDonationId);
                    return list.stream()
                            .filter(a -> "ACCEPTED".equalsIgnoreCase(a.getStatus())
                                    || "PENDING".equalsIgnoreCase(a.getStatus())
                                    || "OFFERED".equalsIgnoreCase(a.getStatus()))
                            .reduce((first, second) -> second)
                            .orElse(null);
                });

        if (assignment == null) {
            throw new ResourceNotFoundException("Active assignment not found for ID: " + assignmentOrDonationId);
        }

        Long donationId = assignment.getDonationId() != null ? assignment.getDonationId() : assignmentOrDonationId;
        Long volUserId = assignment.getVolunteerUserId() != null ? assignment.getVolunteerUserId() : assignment.getVolunteerId();

        if (lat != null && (lat < -90.0 || lat > 90.0)) {
            throw new BadRequestException("Invalid latitude: must be between -90 and 90.");
        }
        if (lng != null && (lng < -180.0 || lng > 180.0)) {
            throw new BadRequestException("Invalid longitude: must be between -180 and 180.");
        }
        if (lat != null && lng != null && Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) {
            throw new BadRequestException("Invalid coordinates: (0, 0) is an invalid location.");
        }

        if (userId != null && volUserId != null && !Objects.equals(volUserId, userId)) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated user does not own this assignment.");
        }

        assignment.setLastLocationUpdateAt(LocalDateTime.now());
        assignmentRepository.save(assignment);

        if (volUserId != null && lat != null && lng != null) {
            volunteerRepository.findByUserId(volUserId).ifPresent(v -> {
                v.setLatitude(lat);
                v.setLongitude(lng);
                volunteerRepository.save(v);
            });
        }

        DeliveryTracking tracking = deliveryTrackingRepository.findTopByDonationIdOrderByUpdatedAtDesc(donationId)
                .orElseGet(() -> DeliveryTracking.builder()
                        .id(com.foodbridge.core.util.IdGenerator.nextId())
                        .donationId(donationId)
                        .pickupId(assignmentOrDonationId)
                        .volunteerId(volUserId)
                        .build());

        if (lat != null) tracking.setCurrentLatitude(lat);
        if (lng != null) tracking.setCurrentLongitude(lng);
        if (trackingStatus != null && !trackingStatus.isEmpty()) {
            tracking.setStatus(trackingStatus);
        }
        if (distanceRemaining != null) {
            tracking.setDistanceRemainingKm(distanceRemaining);
        }
        if (eta != null && eta.matches(".*\\d+.*")) {
            try {
                String digits = eta.replaceAll("[^0-9]", "");
                if (!digits.isEmpty()) tracking.setEstimatedMinutesRemaining(Integer.parseInt(digits));
            } catch (Exception e) {
                log.debug("Could not parse ETA digits from value: {}", e.getMessage());
            }
        }
        tracking.setUpdatedAt(LocalDateTime.now());

        return deliveryTrackingRepository.save(tracking);
    }

    public Volunteer syncVolunteerFromAuth(Long userId) {
        if (userId == null) return null;
        try {
            Map<String, Object> profile = authServiceClient.getUserProfile(userId);
            if (profile != null) {
                Volunteer vol = volunteerRepository.findByUserId(userId)
                        .orElseGet(() -> volunteerRepository.findById(userId).orElse(null));
                if (vol == null) {
                    vol = new Volunteer();
                    vol.setId(userId);
                    vol.setUserId(userId);
                }
                String fullName = profile.get("fullName") != null ? profile.get("fullName").toString() : null;
                if (fullName == null || fullName.isBlank()) {
                    fullName = profile.get("username") != null ? profile.get("username").toString() : null;
                }
                vol.setFullName(fullName);
                vol.setEmail(profile.get("email") != null ? profile.get("email").toString() : null);
                vol.setPhone(profile.get("phone") != null ? profile.get("phone").toString() : null);
                vol.setVehicleType(profile.get("vehicleType") != null ? profile.get("vehicleType").toString() : null);
                vol.setVehicleNumber(profile.get("vehicleNumber") != null ? profile.get("vehicleNumber").toString() : null);
                if (profile.get("latitude") instanceof Number) {
                    vol.setLatitude(((Number) profile.get("latitude")).doubleValue());
                }
                if (profile.get("longitude") instanceof Number) {
                    vol.setLongitude(((Number) profile.get("longitude")).doubleValue());
                }
                if (vol.getIsAvailable() == null) {
                    vol.setIsAvailable(true);
                }
                if (vol.getTrustScore() == null) {
                    vol.setTrustScore(100.0);
                }
                return volunteerRepository.save(vol);
            }
        } catch (Exception e) {
            // If Auth service cannot be reached or profile does not exist
        }
        return null;
    }

    public Volunteer toggleAvailability(Long volunteerUserIdOrId, Boolean isAvailable) {
        if (volunteerUserIdOrId == null) {
            throw new BadRequestException("Volunteer ID is required.");
        }
        Volunteer vol = volunteerRepository.findByUserId(volunteerUserIdOrId)
                .orElseGet(() -> volunteerRepository.findById(volunteerUserIdOrId).orElse(null));
        if (vol == null) {
            vol = syncVolunteerFromAuth(volunteerUserIdOrId);
        }
        if (vol == null) {
            throw new ResourceNotFoundException("Volunteer record not found for ID: " + volunteerUserIdOrId);
        }

        if (Boolean.TRUE.equals(isAvailable)) {
            if (vol.getLatitude() == null || vol.getLongitude() == null) {
                throw new BadRequestException("Cannot enable availability: Location coordinates must be set first.");
            }
            if (vol.getPhone() == null || vol.getPhone().isBlank()) {
                throw new BadRequestException("Cannot enable availability: Contact phone number is required.");
            }
            // Check if volunteer has active delivery (auto-expire expired pending assignments)
            List<VolunteerAssignment> existing = getAssignmentsByVolunteer(volunteerUserIdOrId);
            boolean hasActiveDelivery = existing.stream().anyMatch(a -> {
                if ("PENDING".equalsIgnoreCase(a.getStatus())) {
                    if (a.getExpiresAt() != null && a.getExpiresAt().isBefore(LocalDateTime.now())) {
                        a.setStatus("EXPIRED");
                        assignmentRepository.save(a);
                        return false;
                    }
                    return true;
                }
                return "ACCEPTED".equalsIgnoreCase(a.getStatus());
            });
            if (hasActiveDelivery) {
                throw new BadRequestException("Cannot enable availability while an active delivery is in progress.");
            }
        }

        vol.setIsAvailable(isAvailable);
        Volunteer savedVol = volunteerRepository.save(vol);
        if (authServiceClient != null) {
            try {
                Long authUserId = vol.getUserId() != null ? vol.getUserId() : vol.getId();
                authServiceClient.updateVolunteerAvailability(authUserId, isAvailable);
            } catch (Exception e) {
                log.debug("Auth volunteer availability sync: {}", e.getMessage());
            }
        }
        if (Boolean.TRUE.equals(isAvailable) && assignmentService != null) {
            try {
                assignmentService.retryWaitingDonations();
            } catch (Exception e) {
                log.debug("Auto retry waiting donations error: {}", e.getMessage());
            }
        }
        return savedVol;
    }

    public Map<String, Object> getVolunteerProfile(Long volunteerUserIdOrId) {
        if (volunteerUserIdOrId == null) {
            return Map.of("profileComplete", false, "isAvailable", false);
        }
        Volunteer vol = volunteerRepository.findByUserId(volunteerUserIdOrId)
                .orElseGet(() -> volunteerRepository.findById(volunteerUserIdOrId).orElse(null));
        if (vol == null) {
            vol = syncVolunteerFromAuth(volunteerUserIdOrId);
        }

        Map<String, Object> result = new java.util.HashMap<>();
        if (vol != null) {
            result.put("id", vol.getId());
            result.put("userId", vol.getUserId());
            result.put("fullName", vol.getFullName());
            result.put("phone", vol.getPhone());
            result.put("email", vol.getEmail());
            result.put("vehicleType", vol.getVehicleType());
            result.put("vehicleNumber", vol.getVehicleNumber());
            result.put("isAvailable", vol.getIsAvailable() != null ? vol.getIsAvailable() : false);
            result.put("trustScore", vol.getTrustScore() != null ? vol.getTrustScore() : 100.0);
            result.put("latitude", vol.getLatitude());
            result.put("longitude", vol.getLongitude());
            boolean complete = vol.getLatitude() != null && vol.getLongitude() != null &&
                    vol.getPhone() != null && !vol.getPhone().isBlank();
            result.put("profileComplete", complete);
        } else {
            result.put("id", volunteerUserIdOrId);
            result.put("userId", volunteerUserIdOrId);
            result.put("profileComplete", false);
            result.put("isAvailable", false);
        }
        return result;
    }

    public List<Map<String, Object>> getAvailableVolunteersSanitized() {
        List<Volunteer> available = volunteerRepository.findByIsAvailableTrue();
        if (available == null || available.isEmpty()) {
            return List.of();
        }
        return available.stream().map(v -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", v.getId());
            map.put("profileId", v.getId());
            map.put("userId", v.getUserId());
            String name = v.getFullName() != null && !v.getFullName().isBlank() ? v.getFullName() : "Volunteer Courier";
            map.put("name", name);
            map.put("fullName", name);
            map.put("vehicleType", v.getVehicleType() != null ? v.getVehicleType() : "Standard");
            map.put("isAvailable", true);
            map.put("trustScore", v.getTrustScore() != null ? v.getTrustScore() : 100.0);
            return map;
        }).toList();
    }
}