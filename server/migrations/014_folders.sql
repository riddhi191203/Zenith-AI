-- Named projects. An item of any kind can sit in one; the items' own tables are not changed.
CREATE TABLE IF NOT EXISTS folders (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, key)
);

CREATE TABLE IF NOT EXISTS folder_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  item_id BIGINT NOT NULL,
  folder_id BIGINT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, type, item_id)
);

CREATE INDEX IF NOT EXISTS folder_items_by_folder ON folder_items (folder_id);

-- Everything a person has made, in one shape. A finished Content Studio project is listed as its saved post.
CREATE OR REPLACE VIEW work_items AS
  SELECT user_id, type, id::bigint AS id, prompt AS title, created_at::timestamptz AS updated_at FROM creations
  UNION ALL SELECT user_id, 'draft', id, name, updated_at FROM projects WHERE status = 'draft'
  UNION ALL SELECT user_id, 'social', id, COALESCE(NULLIF(LEFT(body, 120), ''), 'Empty draft'), updated_at FROM social_drafts
  UNION ALL SELECT user_id, 'document', id, name, created_at FROM documents
  UNION ALL SELECT user_id, 'presentation', id, title, updated_at FROM presentations
  UNION ALL SELECT user_id, 'brand', id, data->>'name', updated_at FROM brand_kits
  UNION ALL SELECT user_id, 'workflow', id, name, updated_at FROM workflows;
