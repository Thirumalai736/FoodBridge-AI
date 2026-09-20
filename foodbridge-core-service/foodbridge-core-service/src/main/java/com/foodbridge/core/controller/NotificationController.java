package com.foodbridge.core.controller;

import com.foodbridge.core.entity.Notification;
import com.foodbridge.core.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private static final Logger log = LoggerFactory.getLogger(NotificationController.class);

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    private Long getAuthUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Number num) {
                return num.longValue();
            }
        } catch (Exception e) {
            log.debug("Could not resolve auth user ID: {}", e.getMessage());
        }
        return null;
    }

    private boolean isAdmin() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getAuthorities() != null) {
                return auth.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equalsIgnoreCase("ROLE_ADMIN") || a.getAuthority().equalsIgnoreCase("ADMIN"));
            }
        } catch (Exception e) {
            log.debug("Could not check admin authority: {}", e.getMessage());
        }
        return false;
    }

    @GetMapping("/me")
    public ResponseEntity<?> getMyNotifications() {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        return ResponseEntity.ok(notificationService.getUserNotifications(userId));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getUserNotifications(@PathVariable Long userId) {
        Long authUserId = getAuthUserId();
        if (authUserId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        if (!authUserId.equals(userId) && !isAdmin()) {
            return ResponseEntity.status(403).body(Map.of("message", "Forbidden: Cannot access another user's notifications"));
        }
        return ResponseEntity.ok(notificationService.getUserNotifications(userId));
    }

    @GetMapping
    public ResponseEntity<?> getAllNotifications() {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        return ResponseEntity.ok(notificationService.getUserNotifications(userId));
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Long id) {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        return ResponseEntity.ok(notificationService.markAsRead(id, userId));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markReadPut(@PathVariable Long id) {
        return markRead(id);
    }

    @PostMapping("/read-all")
    public ResponseEntity<?> markAllRead() {
        Long userId = getAuthUserId();
        if (userId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }
        notificationService.markAllAsRead(userId);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PutMapping("/read-all")
    public ResponseEntity<?> markAllReadPut() {
        return markAllRead();
    }
}
