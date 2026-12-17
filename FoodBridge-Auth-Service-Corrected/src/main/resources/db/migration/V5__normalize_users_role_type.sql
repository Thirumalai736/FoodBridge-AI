-- Normalize legacy role data to the canonical string values used by the JPA converter.
UPDATE fb_users
SET role = CASE UPPER(role)
    WHEN 'DONOR' THEN 'DONOR'
    WHEN 'NGO' THEN 'NGO'
    WHEN 'VOLUNTEER' THEN 'VOLUNTEER'
    WHEN 'ADMIN' THEN 'ADMIN'
    ELSE UPPER(role)
END
WHERE role IS NOT NULL;

ALTER TABLE fb_users
    MODIFY COLUMN role VARCHAR(20) NOT NULL;
