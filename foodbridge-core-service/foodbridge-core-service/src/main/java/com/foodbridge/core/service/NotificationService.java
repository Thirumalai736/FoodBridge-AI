package com.foodbridge.core.service;

import com.foodbridge.core.entity.Notification;
import com.foodbridge.core.exception.BadRequestException;
import com.foodbridge.core.exception.ResourceNotFoundException;
import com.foodbridge.core.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public Notification sendNotification(Long userId, String role, String title, String message, String type, Long referenceId) {
        Notification notification = Notification.builder()
                .id(System.currentTimeMillis() + (long)(Math.random() * 1000))
                .userId(userId)
                .role(role)
                .title(title)
                .message(message)
                .type(type)
                .referenceId(referenceId)
                .isRead(false)
                .createdAt(LocalDateTime.now())
                .build();

        return notificationRepository.save(notification);
    }

    public Notification sendNotification(Long userId, String role, String title, String message, String type) {
        return sendNotification(userId, role, title, message, type, null);
    }

    public List<Notification> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Notification markAsRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));
        if (userId != null && n.getUserId() != null && !n.getUserId().equals(userId)) {
            throw new BadRequestException("Notification belongs to another user.");
        }
        n.setIsRead(true);
        return notificationRepository.save(n);
    }

    public void markAllAsRead(Long userId) {
        List<Notification> userNotifs = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        userNotifs.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(userNotifs);
    }
}
