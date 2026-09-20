-- ==========================================================
-- FoodBridge Auth Service - V2 Security Enhancements
-- Idempotent Migration: OTP & Reset Token Security, Token Version
-- ==========================================================

DROP PROCEDURE IF EXISTS add_security_column_if_not_exists;

DELIMITER $$

CREATE PROCEDURE add_security_column_if_not_exists(
    IN p_table_name VARCHAR(64),
    IN p_column_name VARCHAR(64),
    IN p_add_definition VARCHAR(255),
    IN p_modify_definition VARCHAR(255)
)
BEGIN
    DECLARE col_count INT;

    SELECT COUNT(*) INTO col_count
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = p_table_name
      AND column_name = p_column_name;

    IF col_count = 0 THEN
        SET @ddl = CONCAT('ALTER TABLE `', p_table_name, '` ADD COLUMN `', p_column_name, '` ', p_add_definition);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    ELSEIF p_modify_definition IS NOT NULL AND p_modify_definition <> '' THEN
        SET @ddl = CONCAT('ALTER TABLE `', p_table_name, '` MODIFY COLUMN `', p_column_name, '` ', p_modify_definition);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$

DELIMITER ;

-- 1. otp_hash: VARCHAR(120) NULL
CALL add_security_column_if_not_exists('fb_users', 'otp_hash', 'VARCHAR(120) NULL', 'VARCHAR(120) NULL');

-- 2. reset_token_hash: VARCHAR(100) NULL
CALL add_security_column_if_not_exists('fb_users', 'reset_token_hash', 'VARCHAR(100) NULL', 'VARCHAR(100) NULL');

-- 3. reset_token_expiry: DATETIME NULL
CALL add_security_column_if_not_exists('fb_users', 'reset_token_expiry', 'DATETIME NULL', NULL);

-- 4. token_version: INT NOT NULL DEFAULT 1
CALL add_security_column_if_not_exists('fb_users', 'token_version', 'INT NOT NULL DEFAULT 1', NULL);

-- Ensure all existing rows have token_version set to 1 if null
UPDATE fb_users SET token_version = 1 WHERE token_version IS NULL;

-- Cleanup temporary procedure
DROP PROCEDURE IF EXISTS add_security_column_if_not_exists;
