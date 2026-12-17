package com.foodbridge.core.controller;

import com.foodbridge.core.dto.FoodDonationResponseDTO;
import com.foodbridge.core.entity.FoodDonation;
import com.foodbridge.core.entity.Ngo;
import com.foodbridge.core.service.DonationService;
import com.foodbridge.core.service.NgoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class NgoController {

    private final NgoService ngoService;
    private final DonationService donationService;

    public NgoController(NgoService ngoService, DonationService donationService) {
        this.ngoService = ngoService;
        this.donationService = donationService;
    }

    @GetMapping("/ngos")
    public ResponseEntity<List<Ngo>> getAllNgos() {
        return ResponseEntity.ok(ngoService.getAllNgos());
    }

    @GetMapping("/ngo/{id}")
    public ResponseEntity<Ngo> getNgoById(@PathVariable Long id) {
        return ResponseEntity.ok(ngoService.getNgoById(id));
    }

    @GetMapping("/ngo/{id}/available-donations")
    public ResponseEntity<List<FoodDonationResponseDTO>> getAvailableDonationsForNgo(@PathVariable Long id) {
        return ResponseEntity.ok(donationService.getAvailableDonationsSanitizedDTO(id));
    }

    @GetMapping("/ngo/user/{userId}")
    public ResponseEntity<Ngo> getNgoByUserId(@PathVariable Long userId) {
        return ResponseEntity.ok(ngoService.getNgoByUserId(userId));
    }

    @PostMapping({"/ngo/{id}/sync-status", "/internal/ngos/{id}/sync-status"})
    public ResponseEntity<?> syncNgoStatus(
            @PathVariable Long id,
            @RequestBody(required = false) java.util.Map<String, Object> body) {
        String status = body != null && body.containsKey("status") ? String.valueOf(body.get("status")) : null;
        String reason = body != null && body.containsKey("reason") ? String.valueOf(body.get("reason")) : null;
        donationService.syncNgoStatus(id, status, reason);
        return ResponseEntity.ok(java.util.Map.of("message", "Status synced successfully"));
    }
}
