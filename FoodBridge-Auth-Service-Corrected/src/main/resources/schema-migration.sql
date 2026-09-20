-- ==========================================================
-- FoodBridge Auth Service Schema Migration
-- OTP & Password-Reset Security & Token Version
-- ==========================================================

-- If the columns exist with older names, rename or add new columns
-- For MySQL 8.0+:
ALTER TABLE fb_users MODIFY COLUMN otp_hash VARCHAR(120);
ALTER TABLE fb_users MODIFY COLUMN reset_token_hash VARCHAR(100);
ALTER TABLE fb_users ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 1;
