-- One row per successful generation, for statistics only. Deleting an item keeps its row.
CREATE TABLE IF NOT EXISTS usage_events (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS usage_events_user ON usage_events (user_id, created_at);

-- Start from the work already saved, so the counts don't begin at zero.
INSERT INTO usage_events (user_id, action, created_at)
SELECT user_id,
  CASE
    WHEN type = 'image' AND prompt = 'Background removed' THEN 'background-removal'
    ELSE type
  END,
  COALESCE(created_at, NOW())
FROM creations
WHERE type IN ('article', 'blog-title', 'image', 'resume-review')
  AND NOT EXISTS (SELECT 1 FROM usage_events);
