-- ==========================================================
-- FoodBridge Auth Service - V3 NGO Verification Status & Audit Logs
-- Decoupled account_status and ngo_verification_status
-- ==========================================================

DROP PROCEDURE IF EXISTS add_ngo_column_if_not_exists;

DELIMITER $$

CREATE PROCEDURE add_ngo_column_if_not_exists(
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

-- 1. ngo_verification_status: VARCHAR(30) NULL
CALL add_ngo_column_if_not_exists('fb_users', 'ngo_verification_status', 'VARCHAR(30) NULL', 'VARCHAR(30) NULL');

-- 2. certificate_url: VARCHAR(500) NULL
CALL add_ngo_column_if_not_exists('fb_users', 'certificate_url', 'VARCHAR(500) NULL', 'VARCHAR(500) NULL');

-- 3. created_at: DATETIME NULL
CALL add_ngo_column_if_not_exists('fb_users', 'created_at', 'DATETIME NULL', NULL);

-- Migrate existing NGO records safely:
-- currently approved ACTIVE NGOs -> VERIFIED
UPDATE fb_users 
SET ngo_verification_status = 'VERIFIED' 
WHERE role = 'NGO' AND (status = 'ACTIVE' OR status = 'APPROVED') AND (ngo_verification_status IS NULL OR ngo_verification_status = '');

-- pending NGOs -> PENDING, account status -> ACTIVE so they can log in
UPDATE fb_users 
SET ngo_verification_status = 'PENDING', status = 'ACTIVE' 
WHERE role = 'NGO' AND status = 'PENDING' AND (ngo_verification_status IS NULL OR ngo_verification_status = '');

-- rejected NGOs -> REJECTED, account status -> ACTIVE
UPDATE fb_users 
SET ngo_verification_status = 'REJECTED', status = 'ACTIVE' 
WHERE role = 'NGO' AND status = 'REJECTED' AND (ngo_verification_status IS NULL OR ngo_verification_status = '');

-- suspended NGOs -> SUSPENDED
UPDATE fb_users 
SET ngo_verification_status = 'SUSPENDED', status = 'SUSPENDED' 
WHERE role = 'NGO' AND status = 'SUSPENDED' AND (ngo_verification_status IS NULL OR ngo_verification_status = '');

-- default created_at for users where null
UPDATE fb_users SET created_at = NOW() WHERE created_at IS NULL;

-- 4. Create NGO Verification Audit Logs Table
CREATE TABLE IF NOT EXISTS ngo_verification_audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ngo_id BIGINT NOT NULL,
    admin_id BIGINT NULL,
    admin_username VARCHAR(100) NULL,
    old_status VARCHAR(40) NULL,
    new_status VARCHAR(40) NOT NULL,
    reason VARCHAR(500) NULL,
    action VARCHAR(50) NOT NULL,
    created_at DATETIME NOT NULL,
    INDEX idx_ngo_audit_ngo_id (ngo_id),
    INDEX idx_ngo_audit_created_at (created_at)
);

-- Cleanup temporary procedure
DROP PROCEDURE IF EXISTS add_ngo_column_if_not_exists;
