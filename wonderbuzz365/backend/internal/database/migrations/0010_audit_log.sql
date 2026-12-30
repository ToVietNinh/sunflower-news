-- Changes that affect access, article credit or targets. Names are copied and there are no
-- foreign keys, so entries stay readable after an account or article is removed.
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actor_id BIGINT UNSIGNED NOT NULL,
  actor_name VARCHAR(150) NOT NULL,
  action VARCHAR(40) NOT NULL,
  subject_id BIGINT UNSIGNED NOT NULL,
  subject_name VARCHAR(320) NOT NULL,
  old_value VARCHAR(255) NOT NULL DEFAULT '',
  new_value VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
