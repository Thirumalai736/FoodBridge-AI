package com.foodbridge.auth.security;

import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

@Service
public class RateLimiterService {

    private final ConcurrentHashMap<String, ConcurrentLinkedQueue<Long>> requestLogs = new ConcurrentHashMap<>();

    public boolean isAllowed(String key, int maxRequests, long windowSeconds) {
        long now = System.currentTimeMillis();
        long windowMillis = windowSeconds * 1000L;
        long cutoff = now - windowMillis;

        ConcurrentLinkedQueue<Long> queue = requestLogs.computeIfAbsent(key, k -> new ConcurrentLinkedQueue<>());

        while (!queue.isEmpty() && queue.peek() < cutoff) {
            queue.poll();
        }

        if (queue.size() >= maxRequests) {
            return false;
        }

        queue.offer(now);
        return true;
    }

    public void cleanupStaleKeys() {
        long now = System.currentTimeMillis();
        long oneHourAgo = now - 3600000L;
        requestLogs.forEach((key, queue) -> {
            while (!queue.isEmpty() && queue.peek() < oneHourAgo) {
                queue.poll();
            }
            if (queue.isEmpty()) {
                requestLogs.remove(key);
            }
        });
    }
}