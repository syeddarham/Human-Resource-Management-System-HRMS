INSERT IGNORE INTO ROLE (role_name, description)
VALUES ('Super Admin', 'Platform Super Administrator');
INSERT INTO USER_ACCOUNT (full_name, username, password_hash, role_id, is_active, company_id)
SELECT
    'System Administrator',
    'superadmin@hrms.com',
    'scrypt$static_salt_1234$6ceee4cdcdb2d07273e62806ffe22feb0fe8abd587588e7ca25dd797cae2651991037d29ebe66dc84b3708a0b4a596b5981f4e24d9bb5af782ed05ed36cea7de',
    role_id,
    1,
    NULL
FROM ROLE WHERE role_name = 'Super Admin' LIMIT 1;

-- pass:admin123