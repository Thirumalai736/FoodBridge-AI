package com.foodbridge.auth.security;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;

@Service
public class RateLimiterService {

    public static final int MAX_TRACKED_KEYS = 10_000;
    private final ConcurrentHashMap<String, ConcurrentLinkedQueue<Long>> requestLogs = new ConcurrentHashMap<>();

    public boolean isAllowed(String key, int maxRequests, long windowSeconds) {
        if (key == null || key.isBlank()) {
            return true;
        }

        if (requestLogs.size() >= MAX_TRACKED_KEYS) {
            cleanupStaleKeys();
            if (requestLogs.size() >= MAX_TRACKED_KEYS) {
                evictOldestKeys(MAX_TRACKED_KEYS / 5);
            }
        }

        long now = System.currentTimeMillis();
        long windowMillis = windowSeconds * 1000L;
        long cutoff = now - windowMillis;

        ConcurrentLinkedQueue<Long> queue = requestLogs.computeIfAbsent(key, k -> new ConcurrentLinkedQueue<>());

        synchronized (queue) {
            while (!queue.isEmpty() && queue.peek() < cutoff) {
                queue.poll();
            }

            if (queue.size() >= maxRequests) {
                return false;
            }

            queue.offer(now);
            return true;
        }
    }

    @Scheduled(fixedRate = 300_000)
    public void cleanupStaleKeys() {
        long now = System.currentTimeMillis();
        long oneHourAgo = now - 3600000L;
        requestLogs.forEach((key, queue) -> {
            synchronized (queue) {
                while (!queue.isEmpty() && queue.peek() < oneHourAgo) {
                    queue.poll();
                }
                if (queue.isEmpty()) {
                    requestLogs.remove(key);
                }
            }
        });
    }

    private void evictOldestKeys(int countToEvict) {
        Iterator<Map.Entry<String, ConcurrentLinkedQueue<Long>>> it = requestLogs.entrySet().iterator();
        int evicted = 0;
        while (it.hasNext() && evicted < countToEvict) {
            it.next();
            it.remove();
            evicted++;
        }
    }

    public int getTrackedKeyCount() {
        return requestLogs.size();
    }
}