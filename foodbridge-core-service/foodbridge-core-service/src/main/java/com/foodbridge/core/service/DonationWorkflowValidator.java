package com.foodbridge.core.service;

import com.foodbridge.core.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class DonationWorkflowValidator {

    public static final String CREATED = "CREATED";
    public static final String AVAILABLE = "AVAILABLE";
    public static final String CLAIMED_BY_NGO = "CLAIMED_BY_NGO";
    public static final String NGO_ACCEPTED = "NGO_ACCEPTED";
    public static final String VOLUNTEER_ASSIGNMENT_PENDING = "VOLUNTEER_ASSIGNMENT_PENDING";
    public static final String WAITING_FOR_VOLUNTEER = "WAITING_FOR_VOLUNTEER";
    public static final String VOLUNTEER_ASSIGNED = "VOLUNTEER_ASSIGNED";
    public static final String VOLUNTEER_ACCEPTED = "VOLUNTEER_ACCEPTED";
    public static final String EN_ROUTE_TO_DONOR = "EN_ROUTE_TO_DONOR";
    public static final String AT_DONOR = "AT_DONOR";
    public static final String PICKED_UP = "PICKED_UP";
    public static final String IN_TRANSIT = "IN_TRANSIT";
    public static final String AT_NGO = "AT_NGO";
    public static final String DELIVERED = "DELIVERED";
    public static final String COMPLETED = "COMPLETED";
    public static final String VOLUNTEER_REJECTED = "VOLUNTEER_REJECTED";
    public static final String REASSIGNMENT_REQUIRED = "REASSIGNMENT_REQUIRED";
    public static final String CANCELLED = "CANCELLED";
    public static final String EXPIRED = "EXPIRED";
    public static final String REJECTED_FOOD_SAFETY = "REJECTED_FOOD_SAFETY";
    public static final String SAFETY_REVIEW_PENDING = "SAFETY_REVIEW_PENDING";

    public static final String NGO_OFFERED = "NGO_OFFERED";
    public static final String WAITING_FOR_NGO = "WAITING_FOR_NGO";

    private static final Map<String, Set<String>> VALID_TRANSITIONS = new HashMap<>();

    static {
        // CREATED / AVAILABLE can transition to NGO offer, waiting for NGO, NGO claim, CANCELLED, or EXPIRED
        Set<String> fromCreated = Set.of(NGO_OFFERED, WAITING_FOR_NGO, NGO_ACCEPTED, CLAIMED_BY_NGO, CANCELLED, EXPIRED);
        VALID_TRANSITIONS.put(CREATED, fromCreated);
        VALID_TRANSITIONS.put(AVAILABLE, fromCreated);

        // NGO_OFFERED / WAITING_FOR_NGO
        VALID_TRANSITIONS.put(NGO_OFFERED, Set.of(NGO_OFFERED, WAITING_FOR_NGO, NGO_ACCEPTED, CLAIMED_BY_NGO, CANCELLED, EXPIRED));
        VALID_TRANSITIONS.put(WAITING_FOR_NGO, Set.of(NGO_OFFERED, NGO_ACCEPTED, CLAIMED_BY_NGO, CANCELLED, EXPIRED));

        // NGO_ACCEPTED / CLAIMED_BY_NGO can transition to assignment pending or volunteer assigned
        Set<String> fromClaimed = Set.of(
                VOLUNTEER_ASSIGNED,
                VOLUNTEER_ASSIGNMENT_PENDING,
                WAITING_FOR_VOLUNTEER,
                VOLUNTEER_ACCEPTED,
                EN_ROUTE_TO_DONOR,
                AT_DONOR,
                PICKED_UP,
                CANCELLED,
                EXPIRED
        );
        VALID_TRANSITIONS.put(NGO_ACCEPTED, fromClaimed);
        VALID_TRANSITIONS.put(CLAIMED_BY_NGO, fromClaimed);

        // WAITING_FOR_VOLUNTEER / VOLUNTEER_ASSIGNMENT_PENDING
        Set<String> fromPending = Set.of(
                VOLUNTEER_ASSIGNED,
                VOLUNTEER_ACCEPTED,
                NGO_ACCEPTED,
                CLAIMED_BY_NGO,
                CANCELLED,
                EXPIRED
        );
        VALID_TRANSITIONS.put(WAITING_FOR_VOLUNTEER, fromPending);
        VALID_TRANSITIONS.put(VOLUNTEER_ASSIGNMENT_PENDING, fromPending);

        // VOLUNTEER_ASSIGNED
        Set<String> fromAssigned = Set.of(
                VOLUNTEER_ACCEPTED,
                VOLUNTEER_REJECTED,
                REASSIGNMENT_REQUIRED,
                WAITING_FOR_VOLUNTEER,
                VOLUNTEER_ASSIGNMENT_PENDING,
                EN_ROUTE_TO_DONOR,
                AT_DONOR,
                PICKED_UP,
                CANCELLED,
                EXPIRED
        );
        VALID_TRANSITIONS.put(VOLUNTEER_ASSIGNED, fromAssigned);

        // VOLUNTEER_REJECTED / REASSIGNMENT_REQUIRED
        Set<String> fromRejected = Set.of(
                VOLUNTEER_ASSIGNED,
                WAITING_FOR_VOLUNTEER,
                VOLUNTEER_ASSIGNMENT_PENDING,
                CANCELLED,
                EXPIRED
        );
        VALID_TRANSITIONS.put(VOLUNTEER_REJECTED, fromRejected);
        VALID_TRANSITIONS.put(REASSIGNMENT_REQUIRED, fromRejected);

        // VOLUNTEER_ACCEPTED
        VALID_TRANSITIONS.put(VOLUNTEER_ACCEPTED, Set.of(
                EN_ROUTE_TO_DONOR,
                AT_DONOR,
                PICKED_UP,
                CANCELLED
        ));

        // EN_ROUTE_TO_DONOR
        VALID_TRANSITIONS.put(EN_ROUTE_TO_DONOR, Set.of(
                AT_DONOR,
                PICKED_UP,
                CANCELLED
        ));

        // AT_DONOR
        VALID_TRANSITIONS.put(AT_DONOR, Set.of(
                PICKED_UP,
                SAFETY_REVIEW_PENDING,
                REJECTED_FOOD_SAFETY,
                CANCELLED
        ));

        // SAFETY_REVIEW_PENDING
        VALID_TRANSITIONS.put(SAFETY_REVIEW_PENDING, Set.of(
                AT_DONOR,
                PICKED_UP,
                REJECTED_FOOD_SAFETY,
                CANCELLED
        ));

        // REJECTED_FOOD_SAFETY
        VALID_TRANSITIONS.put(REJECTED_FOOD_SAFETY, Set.of(
                CANCELLED,
                "RETURN_COMPLETED"
        ));

        // PICKED_UP
        VALID_TRANSITIONS.put(PICKED_UP, Set.of(
                IN_TRANSIT,
                CANCELLED,
                "RETURN_INITIATED"
        ));

        // IN_TRANSIT
        VALID_TRANSITIONS.put(IN_TRANSIT, Set.of(
                AT_NGO,
                CANCELLED,
                "RETURN_INITIATED"
        ));

        // AT_NGO
        VALID_TRANSITIONS.put(AT_NGO, Set.of(
                DELIVERED,
                CANCELLED,
                "REJECTED"
        ));

        // DELIVERED
        VALID_TRANSITIONS.put(DELIVERED, Set.of(
                COMPLETED,
                CANCELLED
        ));

        // Terminal states have no outbound transitions
        VALID_TRANSITIONS.put(COMPLETED, Collections.emptySet());
        VALID_TRANSITIONS.put(CANCELLED, Collections.emptySet());
        VALID_TRANSITIONS.put(EXPIRED, Collections.emptySet());
    }

    public static String normalizeStatus(String status) {
        if (status == null) return CREATED;
        String s = status.trim().toUpperCase();
        if ("AVAILABLE".equals(s)) return CREATED;
        return s;
    }

    public static boolean isValidStatus(String status) {
        if (status == null) return false;
        String s = status.trim().toUpperCase();
        return VALID_TRANSITIONS.containsKey(s) || "RETURN_INITIATED".equals(s) || "RETURN_IN_TRANSIT".equals(s) || "RETURN_COMPLETED".equals(s);
    }

    public static boolean isValidTransition(String fromStatus, String toStatus) {
        if (fromStatus == null || toStatus == null) return false;
        String current = fromStatus.trim().toUpperCase();
        String target = toStatus.trim().toUpperCase();

        if (current.equals(target)) return true;

        Set<String> allowed = VALID_TRANSITIONS.get(current);
        if (allowed != null && allowed.contains(target)) {
            return true;
        }

        // Handle equivalent status mappings
        if ("AVAILABLE".equals(current) && VALID_TRANSITIONS.get(CREATED).contains(target)) {
            return true;
        }
        if (("NGO_ACCEPTED".equals(target) || "CLAIMED_BY_NGO".equals(target)) &&
                ("CREATED".equals(current) || "AVAILABLE".equals(current))) {
            return true;
        }

        return false;
    }

    public static void validateTransition(String currentStatus, String targetStatus) {
        if (!isValidStatus(targetStatus)) {
            throw new BadRequestException("Invalid donation status: " + targetStatus);
        }
        if (!isValidTransition(currentStatus, targetStatus)) {
            throw new BadRequestException("Invalid donation status transition from " + currentStatus + " to " + targetStatus);
        }
    }
}
