-- Safe to retry if MySQL committed the ALTER before the migration was recorded.
SET @has_session_version = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'session_version'
);
SET @session_version_sql = IF(
  @has_session_version = 0,
  'ALTER TABLE users ADD COLUMN session_version BIGINT UNSIGNED NOT NULL DEFAULT 0',
  'SELECT 1'
);
PREPARE session_version_statement FROM @session_version_sql;
EXECUTE session_version_statement;
DEALLOCATE PREPARE session_version_statement;
