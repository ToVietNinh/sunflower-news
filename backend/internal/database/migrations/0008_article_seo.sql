-- Safe to retry after an ALTER commits before the migration ledger is updated.

SET @has_seo_title = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'posts' AND column_name = 'seo_title'
);
SET @seo_title_sql = IF(@has_seo_title = 0, 'ALTER TABLE posts ADD COLUMN seo_title VARCHAR(255) NOT NULL DEFAULT ''''', 'SELECT 1');
PREPARE seo_title_statement FROM @seo_title_sql;
EXECUTE seo_title_statement;
DEALLOCATE PREPARE seo_title_statement;

SET @has_modified_at = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'posts' AND column_name = 'modified_at'
);
SET @modified_at_sql = IF(@has_modified_at = 0, 'ALTER TABLE posts ADD COLUMN modified_at DATETIME NULL', 'SELECT 1');
PREPARE modified_at_statement FROM @modified_at_sql;
EXECUTE modified_at_statement;
DEALLOCATE PREPARE modified_at_statement;
