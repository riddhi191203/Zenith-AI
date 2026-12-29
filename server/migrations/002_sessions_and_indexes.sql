-- Raised on password change or reset, which ends older sessions.
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS creations_user_recent ON creations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS creations_published ON creations (created_at DESC) WHERE publish;
CREATE INDEX IF NOT EXISTS reset_tokens_user ON password_reset_tokens (user_id);
