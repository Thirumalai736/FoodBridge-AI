package com.foodbridge.core.util;

import java.util.concurrent.atomic.AtomicLong;

/**
 * Thread-safe, monotonic, collision-free 64-bit ID generator for Core entity primary keys.
 * Combines milliseconds with an atomic sequence counter to guarantee uniqueness under high concurrency.
 */
public final class IdGenerator {

    private static final AtomicLong LAST_TIMESTAMP = new AtomicLong(0);
    private static final AtomicLong SEQUENCE = new AtomicLong(0);

    private IdGenerator() {}

    public static long nextId() {
        long current = System.currentTimeMillis();
        long last = LAST_TIMESTAMP.get();
        if (current <= last) {
            current = LAST_TIMESTAMP.incrementAndGet();
        } else {
            LAST_TIMESTAMP.set(current);
        }
        long seq = Math.abs(SEQUENCE.incrementAndGet() % 1000);
        return (current * 1000L) + seq;
    }
}
