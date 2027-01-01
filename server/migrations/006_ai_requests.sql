-- One row per AI text request, for daily limits. No prompt or reply is stored.
CREATE TABLE IF NOT EXISTS ai_requests (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  task TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  model TEXT,
  tokens INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The same request can't run twice at once.
CREATE UNIQUE INDEX IF NOT EXISTS ai_requests_in_progress ON ai_requests (user_id, input_hash) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS ai_requests_user_recent ON ai_requests (user_id, created_at);
CREATE INDEX IF NOT EXISTS ai_requests_recent ON ai_requests (created_at);
