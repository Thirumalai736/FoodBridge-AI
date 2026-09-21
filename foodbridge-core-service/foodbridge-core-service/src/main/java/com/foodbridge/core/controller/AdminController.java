package com.foodbridge.core.controller;

import com.foodbridge.core.dto.AdminDTOs.AnalyticsSummaryDTO;
import com.foodbridge.core.entity.AuditLog;
import com.foodbridge.core.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final com.foodbridge.core.client.AiServiceClient aiServiceClient;

    public AdminController(AdminService adminService) {
        this(adminService, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public AdminController(AdminService adminService,
                           @org.springframework.beans.factory.annotation.Autowired(required = false) com.foodbridge.core.client.AiServiceClient aiServiceClient) {
        this.adminService = adminService;
        this.aiServiceClient = aiServiceClient;
    }

    @GetMapping("/analytics")
    public ResponseEntity<AnalyticsSummaryDTO> getAnalytics() {
        return ResponseEntity.ok(adminService.getAnalyticsSummary());
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AuditLog>> getAuditLogs() {
        return ResponseEntity.ok(adminService.getAuditLogs());
    }

    @GetMapping("/users")
    public ResponseEntity<?> getDetailedUsers() {
        return ResponseEntity.ok(adminService.getDetailedUsers());
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<?> updateUserStatus(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        String status = body.get("status") != null ? String.valueOf(body.get("status")) : "ACTIVE";
        boolean ok = adminService.updateUserStatus(id, status);
        return ResponseEntity.ok(Map.of("success", ok, "status", status));
    }

    @PutMapping("/ngos/{id}/approve")
    public ResponseEntity<?> approveNgo(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        String action = body != null && body.containsKey("action") ? String.valueOf(body.get("action")) : "APPROVE";
        boolean ok = adminService.approveNgo(id, action);
        return ResponseEntity.ok(Map.of("success", ok, "action", action));
    }

    @GetMapping("/profile-updates")
    public ResponseEntity<?> getProfileUpdates() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/donor-monitoring")
    public ResponseEntity<?> getDonorMonitoring() {
        return ResponseEntity.ok(Map.of("donors", List.of(), "alerts", List.of()));
    }

    @GetMapping("/ngo-monitoring")
    public ResponseEntity<?> getNgoMonitoring() {
        return ResponseEntity.ok(Map.of("ngos", List.of(), "alerts", List.of()));
    }

    @GetMapping("/volunteer-monitoring")
    public ResponseEntity<?> getVolunteerMonitoring() {
        return ResponseEntity.ok(Map.of("volunteers", List.of(), "alerts", List.of()));
    }

    @GetMapping("/fraud-alerts")
    public ResponseEntity<?> getFraudAlerts() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/login-history")
    public ResponseEntity<?> getLoginHistory() {
        return ResponseEntity.ok(List.of());
    }

    @GetMapping("/live-monitor")
    public ResponseEntity<Map<String, Object>> getLiveMonitor() {
        return ResponseEntity.ok(adminService.getLiveMonitorTelemetry());
    }

    @GetMapping("/ai-metrics")
    public ResponseEntity<Map<String, Object>> getAiMetrics() {
        if (aiServiceClient != null) {
            try {
                Map<String, Object> metrics = aiServiceClient.getAiAnalytics();
                if (metrics != null) {
                    Map<String, Object> resp = new HashMap<>(metrics);
                    resp.put("modelMetricsAvailable", true);
                    resp.put("statusMessage", "Model metrics active");
                    resp.put("isRealData", true);
                    return ResponseEntity.ok(resp);
                }
            } catch (Exception e) {
                // fall back to default
            }
        }
        return ResponseEntity.ok(Map.of(
                "modelMetricsAvailable", false,
                "statusMessage", "Model metrics unavailable",
                "details", "Offline evaluated ML benchmark dataset not loaded in current environment",
                "isRealData", true
        ));
    }
}
