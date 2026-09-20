package com.foodbridge.core.util;

import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import static org.junit.jupiter.api.Assertions.*;

class IdGeneratorTest {

    @Test
    void testNextIdPositiveAndNonZero() {
        long id = IdGenerator.nextId();
        assertTrue(id > 0, "Generated ID must be positive");
    }

    @Test
    void testNextIdMonotonicUnderSingleThread() {
        long id1 = IdGenerator.nextId();
        long id2 = IdGenerator.nextId();
        long id3 = IdGenerator.nextId();

        assertTrue(id2 > id1, "Subsequent ID must be strictly greater");
        assertTrue(id3 > id2, "Subsequent ID must be strictly greater");
    }

    @Test
    void testNextIdCollisionFreeUnderHighConcurrency() throws InterruptedException {
        int threadCount = 10;
        int idsPerThread = 1000;
        int totalExpectedIds = threadCount * idsPerThread;

        Set<Long> generatedIds = Collections.newSetFromMap(new ConcurrentHashMap<>());
        CountDownLatch startLatch = new CountDownLatch(1);
        CountDownLatch doneLatch = new CountDownLatch(threadCount);
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);

        for (int i = 0; i < threadCount; i++) {
            executor.submit(() -> {
                try {
                    startLatch.await();
                    for (int j = 0; j < idsPerThread; j++) {
                        long id = IdGenerator.nextId();
                        generatedIds.add(id);
                    }
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                } finally {
                    doneLatch.countDown();
                }
            });
        }

        startLatch.countDown();
        doneLatch.await();
        executor.shutdown();

        assertEquals(totalExpectedIds, generatedIds.size(),
                "All concurrently generated IDs must be strictly unique with zero collisions");
    }
}
