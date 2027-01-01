-- Already on the hosted database; recorded here so a rebuilt one matches.
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token_hash ON password_reset_tokens (token_hash);
