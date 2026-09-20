package com.foodbridge.core;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class FoodBridgeCoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(FoodBridgeCoreApplication.class, args);
    }
}

