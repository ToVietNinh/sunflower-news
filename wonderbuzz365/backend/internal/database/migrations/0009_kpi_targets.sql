-- Monthly targets per team member. A row applies from its month until a later row replaces it.
CREATE TABLE IF NOT EXISTS kpi_targets (
  user_id BIGINT UNSIGNED NOT NULL,
  effective_month CHAR(7) NOT NULL,
  article_target INT UNSIGNED NOT NULL DEFAULT 0,
  view_target INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, effective_month),
  CONSTRAINT fk_kpi_targets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
