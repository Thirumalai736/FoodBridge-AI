package com.foodbridge.core.service;

import com.foodbridge.core.client.AuthServiceClient;
import com.foodbridge.core.entity.DeliveryTracking;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.entity.VolunteerAssignment;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.DeliveryTrackingRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.repository.VolunteerAssignmentRepository;
import com.foodbridge.core.repository.VolunteerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class VolunteerService {

    private static final Logger log = LoggerFactory.getLogger(VolunteerService.class);

    private final VolunteerAssignmentRepository assignmentRepository;
    private final VolunteerAssignmentService assignmentService;
    private final NgoRepository ngoRepository;
    private final VolunteerRepository volunteerRepository;
    private final DeliveryTrackingRepository deliveryTrackingRepository;
    private final AuthServiceClient authServiceClient;

    public VolunteerService(VolunteerAssignmentRepository assignmentRepository,
                            VolunteerAssignmentService assignmentService,
                            NgoRepository ngoRepository,
                            VolunteerRepository volunteerRepository,
                            DeliveryTrackingRepository deliveryTrackingRepository,
                            AuthServiceClient authServiceClient) {
        this.assignmentRepository = assignmentRepository;
        this.assignmentService = assignmentService;
        this.ngoRepository = ngoRepository;
        this.volunteerRepository = volunteerRepository;
        this.deliveryTrackingRepository = deliveryTrackingRepository;
        this.authServiceClient = authServiceClient;
    }

    public Optional<VolunteerAssignment> getPendingAssignment(Long volunteerUserId) {
        if (volunteerUserId == null) {
            return Optional.empty();
        }
        Optional<VolunteerAssignment> byUser = assignmentRepository.findFirstByVolunteerUserIdAndStatus(volunteerUserId, "PENDING");
        Optional<VolunteerAssignment> opt = byUser.isPresent() ? byUser : assignmentRepository.findFirstByVolunteerIdAndStatus(volunteerUserId, "PENDING");
        return opt.map(a -> {
            VolunteerAssignment copy = VolunteerAssignment.builder()
                    .id(a.getId())
                    .pickupId(a.getPickupId())
                    .donationId(a.getDonationId())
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
            return copy;
        });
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
                .orElseGet(() -> assignmentRepository.findByDonationId(assignmentOrDonationId).stream().findFirst().orElse(null));

        Long donationId = assignment != null ? assignment.getDonationId() : assignmentOrDonationId;
        Long volUserId = assignment != null ? assignment.getVolunteerUserId() : userId;

        if (userId != null && assignment != null && assignment.getVolunteerUserId() != null && !assignment.getVolunteerUserId().equals(userId)) {
            throw new org.springframework.security.access.AccessDeniedException("Forbidden: Authenticated user does not own this assignment.");
        }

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
            // Check if volunteer has active delivery
            List<VolunteerAssignment> existing = getAssignmentsByVolunteer(volunteerUserIdOrId);
            boolean hasActiveDelivery = existing.stream().anyMatch(a -> "PENDING".equalsIgnoreCase(a.getStatus()) || "ACCEPTED".equalsIgnoreCase(a.getStatus()));
            if (hasActiveDelivery) {
                throw new BadRequestException("Cannot enable availability while an active delivery is in progress.");
            }
        }

        vol.setIsAvailable(isAvailable);
        return volunteerRepository.save(vol);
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
}