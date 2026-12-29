-- A community post is a published creation, so posts and likes made earlier stay as they are.
ALTER TABLE creations ADD COLUMN IF NOT EXISTS caption TEXT;
ALTER TABLE creations ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE creations ADD COLUMN IF NOT EXISTS style TEXT;
ALTER TABLE creations ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE creations ADD COLUMN IF NOT EXISTS hidden BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE creations SET published_at = created_at WHERE publish AND published_at IS NULL;

CREATE TABLE IF NOT EXISTS comments (
  id BIGSERIAL PRIMARY KEY,
  creation_id BIGINT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creation_id BIGINT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, creation_id)
);

CREATE TABLE IF NOT EXISTS reports (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  creation_id BIGINT NOT NULL REFERENCES creations(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, creation_id)
);

CREATE INDEX IF NOT EXISTS comments_by_creation ON comments (creation_id, created_at);
CREATE INDEX IF NOT EXISTS creations_feed ON creations (published_at DESC) WHERE publish AND NOT hidden;
