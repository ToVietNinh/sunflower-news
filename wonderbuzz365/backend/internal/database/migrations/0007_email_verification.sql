-- MySQL can commit the ALTER before the migration runner records it.
SET @has_email_verified_at = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'email_verified_at'
);
SET @email_verification_sql = IF(
  @has_email_verified_at = 0,
  'ALTER TABLE users ADD COLUMN email_verified_at DATETIME(6) NULL',
  'SELECT 1'
);
PREPARE email_verification_statement FROM @email_verification_sql;
EXECUTE email_verification_statement;
DEALLOCATE PREPARE email_verification_statement;

CREATE TABLE IF NOT EXISTS registration_tokens (
  email VARCHAR(255) COLLATE utf8mb4_bin NOT NULL,
  token_hash BINARY(32) NOT NULL,
  expires_at DATETIME(6) NOT NULL,
  requested_at DATETIME(6) NOT NULL,
  PRIMARY KEY (email),
  UNIQUE KEY uq_registration_token_hash (token_hash),
  KEY idx_registration_token_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
