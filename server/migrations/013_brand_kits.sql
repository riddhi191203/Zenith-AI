-- Brand kits. Palettes, logos and files are worked out in the browser from what is stored here.
CREATE TABLE IF NOT EXISTS brand_kits (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, key)
);

CREATE INDEX IF NOT EXISTS brand_kits_user_recent ON brand_kits (user_id, updated_at DESC);
