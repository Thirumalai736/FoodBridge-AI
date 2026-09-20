package com.foodbridge.core.service;

import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.entity.Volunteer;
import com.foodbridge.core.util.DistanceCalculator;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class GoogleMapsService {

    public GoogleMapsService() {
    }

    public double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        return DistanceCalculator.calculateDistanceKm(lat1, lon1, lat2, lon2);
    }

    public Optional<Volunteer> findNearestAvailableVolunteer(List<Volunteer> availableVolunteers, double originLat, double originLon) {
        if (availableVolunteers == null) {
            return Optional.empty();
        }
        return availableVolunteers.stream()
                .filter(v -> v != null && Boolean.TRUE.equals(v.getIsAvailable()) && v.getLatitude() != null && v.getLongitude() != null)
                .min(Comparator.comparingDouble(v -> calculateDistance(originLat, originLon, v.getLatitude(), v.getLongitude())));
    }

    public Optional<Ngo> findNearestNgo(List<Ngo> ngos, double originLat, double originLon) {
        if (ngos == null) {
            return Optional.empty();
        }
        return ngos.stream()
                .filter(n -> n != null && n.getLatitude() != null && n.getLongitude() != null)
                .min(Comparator.comparingDouble(n -> calculateDistance(originLat, originLon, n.getLatitude(), n.getLongitude())));
    }
}
