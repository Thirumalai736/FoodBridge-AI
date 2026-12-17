package com.foodbridge.core.service;

import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.NgoOffer;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.FoodDonationRepository;
import com.foodbridge.core.repository.NgoOfferRepository;
import com.foodbridge.core.repository.NgoRepository;
import com.foodbridge.core.util.IdGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class NgoOfferService {

    private static final Logger log = LoggerFactory.getLogger(NgoOfferService.class);

    private final NgoOfferRepository ngoOfferRepository;
    private final NgoRepository ngoRepository;
    private final FoodDonationRepository donationRepository;
    private final NotificationService notificationService;
    private final GoogleMapsService mapsService;
    private final com.foodbridge.core.client.AuthServiceClient authServiceClient;

    @org.springframework.beans.factory.annotation.Value("${foodbridge.ngo.offer-expiry-minutes:10}")
    private int offerExpiryMinutes = 10;

    @Autowired
    public NgoOfferService(NgoOfferRepository ngoOfferRepository,
                           NgoRepository ngoRepository,
                           FoodDonationRepository donationRepository,
                           NotificationService notificationService,
                           GoogleMapsService mapsService,
                           @Autowired(required = false) com.foodbridge.core.client.AuthServiceClient authServiceClient) {
        this.ngoOfferRepository = ngoOfferRepository;
        this.ngoRepository = ngoRepository;
        this.donationRepository = donationRepository;
        this.notificationService = notificationService;
        this.mapsService = mapsService;
        this.authServiceClient = authServiceClient;
    }

    public NgoOfferService(NgoOfferRepository ngoOfferRepository,
                           NgoRepository ngoRepository,
                           FoodDonationRepository donationRepository,
                           NotificationService notificationService,
                           GoogleMapsService mapsService) {
        this(ngoOfferRepository, ngoRepository, donationRepository, notificationService, mapsService, null);
    }

    private void syncNgosFromAuth() {
        if (authServiceClient == null) return;
        try {
            List<Map<String, Object>> authNgos = authServiceClient.getUsersByRole("NGO");
            if (authNgos != null && !authNgos.isEmpty()) {
                for (Map<String, Object> u : authNgos) {
                    Number uId = (Number) u.get("id");
                    if (uId != null) {
                        Long id = uId.longValue();
                        String name = (String) u.get("organizationName");
                        if (name == null || name.isBlank()) name = (String) u.get("ngoName");
                        if (name == null || name.isBlank()) name = (String) u.get("fullName");
                        Double lat = u.get("latitude") instanceof Number ? ((Number) u.get("latitude")).doubleValue() : null;
                        Double lon = u.get("longitude") instanceof Number ? ((Number) u.get("longitude")).doubleValue() : null;
                        Integer cap = u.get("capacityKg") instanceof Number ? ((Number) u.get("capacityKg")).intValue() : 500;
                        String addr = (String) u.get("address");
                        String phone = (String) u.get("phone");

                        String rawVerStatus = (String) u.get("ngoVerificationStatus");
                        if (rawVerStatus == null || rawVerStatus.isBlank()) {
                            rawVerStatus = (String) u.get("verificationStatus");
                        }
                        String rawAccStatus = (String) u.get("accountStatus");
                        if (rawAccStatus == null || rawAccStatus.isBlank()) {
                            rawAccStatus = (String) u.get("status");
                        }

                        Optional<Ngo> existingOpt = ngoRepository.findById(id);
                        Ngo ngo = existingOpt.orElseGet(() -> Ngo.builder().id(id).userId(id).build());
                        ngo.setUserId(id);
                        if (name != null) ngo.setNgoName(name);
                        if (addr != null) ngo.setAddress(addr);
                        if (lat != null) ngo.setLatitude(lat);
                        if (lon != null) ngo.setLongitude(lon);
                        if (cap != null) ngo.setCapacityKg(cap.doubleValue());
                        if (phone != null) ngo.setPhone(phone);
                        ngo.setVerificationStatus(rawVerStatus);
                        ngo.setAccountStatus(rawAccStatus);
                        ngo.setActive("ACTIVE".equalsIgnoreCase(rawAccStatus));
                        ngoRepository.save(ngo);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Could not sync NGOs from auth-service in NgoOfferService: {}", e.getMessage());
        }
    }

    public Optional<NgoOffer> routeOfferToNearestNgo(FoodDonation donation) {
        return routeOfferToNearestNgo(donation, Collections.emptySet());
    }

    public Optional<NgoOffer> routeOfferToNearestNgo(FoodDonation donation, Set<Long> excludedNgoIds) {
        if (donation == null || donation.getId() == null) {
            return Optional.empty();
        }

        if (donation.getLatitude() == null || donation.getLongitude() == null) {
            log.warn("Cannot route NGO offer for donation {}: missing pickup coordinates", donation.getId());
            donation.setStatus("WAITING_FOR_NGO");
            donationRepository.save(donation);
            return Optional.empty();
        }

        syncNgosFromAuth();

        List<Ngo> allNgos = ngoRepository.findAll();
        if (allNgos == null || allNgos.isEmpty()) {
            donation.setStatus("WAITING_FOR_NGO");
            donationRepository.save(donation);
            return Optional.empty();
        }

        List<Ngo> eligibleNgos = allNgos.stream()
                .filter(ngo -> ngo != null && ngo.getId() != null)
                .filter(ngo -> "VERIFIED".equalsIgnoreCase(ngo.getVerificationStatus()))
                .filter(ngo -> !Boolean.FALSE.equals(ngo.getActive()))
                .filter(ngo -> ngo.getAccountStatus() == null || "ACTIVE".equalsIgnoreCase(ngo.getAccountStatus()))
                .filter(ngo -> ngo.getLatitude() != null && ngo.getLongitude() != null)
                .filter(ngo -> ngo.getLatitude() >= -90.0 && ngo.getLatitude() <= 90.0 && ngo.getLongitude() >= -180.0 && ngo.getLongitude() <= 180.0)
                .filter(ngo -> Math.abs(ngo.getLatitude()) > 0.0001 || Math.abs(ngo.getLongitude()) > 0.0001)
                .filter(ngo -> {
                    if (ngo.getCapacityKg() != null && donation.getQuantityKg() != null) {
                        return ngo.getCapacityKg() >= donation.getQuantityKg();
                    }
                    return true;
                })
                .filter(ngo -> {
                    if (ngo.getAcceptedFoodTypes() != null && !ngo.getAcceptedFoodTypes().isEmpty()) {
                        String cat = donation.getCategory() != null ? donation.getCategory().trim().toUpperCase() : "";
                        String fType = donation.getFoodType() != null ? donation.getFoodType().trim().toUpperCase() : "";
                        return ngo.getAcceptedFoodTypes().stream().anyMatch(t -> {
                            if (t == null) return false;
                            String norm = t.trim().toUpperCase();
                            return norm.equals(cat) || norm.equals(fType);
                        });
                    }
                    return true;
                })
                .filter(ngo -> {
                    if (excludedNgoIds == null || excludedNgoIds.isEmpty()) return true;
                    if (excludedNgoIds.contains(ngo.getId())) return false;
                    if (ngo.getUserId() != null && excludedNgoIds.contains(ngo.getUserId())) return false;
                    return true;
                })
                .sorted((n1, n2) -> {
                    double d1 = mapsService.calculateDistance(n1.getLatitude(), n1.getLongitude(), donation.getLatitude(), donation.getLongitude());
                    double d2 = mapsService.calculateDistance(n2.getLatitude(), n2.getLongitude(), donation.getLatitude(), donation.getLongitude());
                    int cmp = Double.compare(d1, d2);
                    if (cmp != 0) return cmp;
                    // Deterministic tie-breaker by NGO ID ascending
                    return Long.compare(n1.getId(), n2.getId());
                })
                .collect(Collectors.toList());

        if (eligibleNgos.isEmpty()) {
            log.info("No eligible NGOs available to route offer for donation {}", donation.getId());
            donation.setStatus("WAITING_FOR_NGO");
            donationRepository.save(donation);
            return Optional.empty();
        }

        Ngo nearestNgo = eligibleNgos.get(0);
        double distanceKm = mapsService.calculateDistance(
                nearestNgo.getLatitude(), nearestNgo.getLongitude(),
                donation.getLatitude(), donation.getLongitude()
        );

        LocalDateTime now = LocalDateTime.now();
        int expiryMins = offerExpiryMinutes > 0 ? offerExpiryMinutes : 10;
        NgoOffer offer = NgoOffer.builder()
                .id(IdGenerator.nextId())
                .donationId(donation.getId())
                .ngoId(nearestNgo.getId())
                .ngoUserId(nearestNgo.getUserId() != null ? nearestNgo.getUserId() : nearestNgo.getId())
                .ngoName(nearestNgo.getNgoName())
                .distanceKm(Math.round(distanceKm * 100.0) / 100.0)
                .status("OFFERED")
                .offeredAt(now)
                .expiresAt(now.plusMinutes(expiryMins))
                .build();

        NgoOffer savedOffer = ngoOfferRepository.save(offer);

        donation.setStatus("NGO_OFFERED");
        donationRepository.save(donation);

        Long notifRecipientId = nearestNgo.getUserId() != null ? nearestNgo.getUserId() : nearestNgo.getId();
        if (notifRecipientId != null) {
            notificationService.sendNotification(
                    notifRecipientId,
                    "NGO",
                    "New Surplus Food Offer 🍲",
                    "A new surplus food donation is offered to your shelter: " + donation.getFoodName() + " (" + donation.getQuantityKg() + " kg). Accept within " + expiryMins + " minutes.",
                    "NGO_OFFERED",
                    donation.getId()
            );
        }

        log.info("Routed NGO offer {} for donation {} to NGO {} ({}) distance: {} km",
                savedOffer.getId(), donation.getId(), nearestNgo.getNgoName(), nearestNgo.getId(), offer.getDistanceKm());

        return Optional.of(savedOffer);
    }

    public Optional<NgoOffer> getActiveOfferForNgo(Long donationId, Long ngoUserIdOrId) {
        if (donationId == null || ngoUserIdOrId == null) {
            return Optional.empty();
        }
        List<NgoOffer> offers = ngoOfferRepository.findByDonationId(donationId);
        LocalDateTime now = LocalDateTime.now();
        return offers.stream()
                .filter(o -> "OFFERED".equalsIgnoreCase(o.getStatus()))
                .filter(o -> ngoUserIdOrId.equals(o.getNgoUserId()) || ngoUserIdOrId.equals(o.getNgoId()))
                .filter(o -> o.getExpiresAt() == null || o.getExpiresAt().isAfter(now))
                .findFirst();
    }

    public Set<Long> getActiveOfferedDonationIdsForNgo(Long ngoUserIdOrId) {
        if (ngoUserIdOrId == null) {
            return Collections.emptySet();
        }
        LocalDateTime now = LocalDateTime.now();
        List<NgoOffer> listUser = ngoOfferRepository.findByNgoUserIdAndStatus(ngoUserIdOrId, "OFFERED");
        List<NgoOffer> listId = ngoOfferRepository.findByNgoIdAndStatus(ngoUserIdOrId, "OFFERED");

        Set<Long> donationIds = new LinkedHashSet<>();
        if (listUser != null) {
            for (NgoOffer o : listUser) {
                if (o.getExpiresAt() == null || o.getExpiresAt().isAfter(now)) {
                    donationIds.add(o.getDonationId());
                }
            }
        }
        if (listId != null) {
            for (NgoOffer o : listId) {
                if (o.getExpiresAt() == null || o.getExpiresAt().isAfter(now)) {
                    donationIds.add(o.getDonationId());
                }
            }
        }
        return donationIds;
    }

    public NgoOffer rejectOffer(Long donationId, Long ngoUserIdOrId) {
        if (donationId == null || ngoUserIdOrId == null) {
            throw new BadRequestException("Donation ID and NGO user identity are required.");
        }

        Optional<NgoOffer> offerOpt = getActiveOfferForNgo(donationId, ngoUserIdOrId);
        if (offerOpt.isEmpty()) {
            throw new ResourceNotFoundException("No active offer found for donation " + donationId + " for this NGO.");
        }

        NgoOffer offer = offerOpt.get();
        LocalDateTime now = LocalDateTime.now();
        offer.setStatus("REJECTED");
        offer.setResponseAt(now);
        NgoOffer saved = ngoOfferRepository.save(offer);

        FoodDonation donation = donationRepository.findById(donationId).orElse(null);
        if (donation != null) {
            Set<Long> excluded = ngoOfferRepository.findByDonationId(donationId).stream()
                    .flatMap(o -> Stream.of(o.getNgoId(), o.getNgoUserId()))
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            excluded.add(offer.getNgoId());
            if (offer.getNgoUserId() != null) excluded.add(offer.getNgoUserId());

            routeOfferToNearestNgo(donation, excluded);
        }

        return saved;
    }

    public void acceptOffer(Long donationId, Long ngoId, Long ngoUserId) {
        List<NgoOffer> offers = ngoOfferRepository.findByDonationId(donationId);
        for (NgoOffer o : offers) {
            if ("OFFERED".equalsIgnoreCase(o.getStatus()) &&
                    (ngoId.equals(o.getNgoId()) || (ngoUserId != null && ngoUserId.equals(o.getNgoUserId())))) {
                o.setStatus("ACCEPTED");
                o.setResponseAt(LocalDateTime.now());
                ngoOfferRepository.save(o);
            }
        }
    }

    @Scheduled(fixedDelay = 15000)
    public void checkExpiredNgoOffers() {
        LocalDateTime now = LocalDateTime.now();
        List<NgoOffer> expiredList = ngoOfferRepository.findByStatusAndExpiresAtBefore("OFFERED", now);
        if (expiredList == null || expiredList.isEmpty()) {
            return;
        }

        for (NgoOffer expired : expiredList) {
            expired.setStatus("EXPIRED");
            expired.setResponseAt(now);
            ngoOfferRepository.save(expired);

            if (expired.getDonationId() != null) {
                FoodDonation donation = donationRepository.findById(expired.getDonationId()).orElse(null);
                if (donation != null && "NGO_OFFERED".equalsIgnoreCase(donation.getStatus())) {
                    Set<Long> excluded = ngoOfferRepository.findByDonationId(donation.getId()).stream()
                            .flatMap(o -> Stream.of(o.getNgoId(), o.getNgoUserId()))
                            .filter(Objects::nonNull)
                            .collect(Collectors.toSet());
                    routeOfferToNearestNgo(donation, excluded);
                }
            }
        }
    }

    @Scheduled(fixedDelay = 20000)
    public void retryWaitingNgoOffers() {
        List<FoodDonation> waitingList = donationRepository.findByStatus("WAITING_FOR_NGO");
        if (waitingList == null || waitingList.isEmpty()) {
            return;
        }
        for (FoodDonation donation : waitingList) {
            if (donation == null || donation.getId() == null) continue;
            Set<Long> excluded = ngoOfferRepository.findByDonationId(donation.getId()).stream()
                    .filter(o -> "REJECTED".equalsIgnoreCase(o.getStatus()) || "EXPIRED".equalsIgnoreCase(o.getStatus()))
                    .flatMap(o -> Stream.of(o.getNgoId(), o.getNgoUserId()))
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            routeOfferToNearestNgo(donation, excluded);
        }
    }
}
