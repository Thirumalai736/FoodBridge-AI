-- ==========================================================
-- FoodBridge Auth Service - V1 Baseline Schema
-- ==========================================================

CREATE TABLE IF NOT EXISTS fb_users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    full_name VARCHAR(120),
    email VARCHAR(160) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('donor','ngo','volunteer','admin') NOT NULL,
    phone VARCHAR(20),
    vehicle_type VARCHAR(30),
    vehicle_number VARCHAR(30),
    organization_name VARCHAR(100),
    contact_person VARCHAR(100),
    donor_type VARCHAR(40),
    ngo_name VARCHAR(140),
    registration_number VARCHAR(100),
    authorized_person_name VARCHAR(120),
    capacity_kg INT,
    address VARCHAR(500),
    latitude DOUBLE,
    longitude DOUBLE,
    profile_photo LONGTEXT,
    id_number VARCHAR(80),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    otp VARCHAR(10),
    otp_expiry DATETIME,
    otp_attempts INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS authorized_ngos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    registration_number VARCHAR(255) NOT NULL UNIQUE,
    ngo_name VARCHAR(255) NOT NULL,
    authorized_person_name VARCHAR(255),
    registered_email VARCHAR(255),
    registered_phone VARCHAR(255),
    address VARCHAR(255),
    status VARCHAR(255) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME
);
