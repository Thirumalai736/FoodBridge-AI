package com.foodbridge.core.controller;

import com.foodbridge.core.dto.AdminDTOs.AnalyticsSummaryDTO;
import com.foodbridge.core.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class AnalyticsController {

    private final AdminService adminService;

    public AnalyticsController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/analytics")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AnalyticsSummaryDTO> getAnalytics() {
        return ResponseEntity.ok(adminService.getAnalyticsSummary());
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(java.util.Map.of("status", "UP", "service", "foodbridge-core-service"));
    }
}
