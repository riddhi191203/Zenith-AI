-- Uploaded documents. Only the extracted text is kept, never the file.
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL,
  pages INTEGER,
  chars INTEGER NOT NULL,
  hash TEXT NOT NULL,
  notes JSONB NOT NULL DEFAULT '[]',
  analysis JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, hash)
);

CREATE TABLE IF NOT EXISTS document_chunks (
  document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  ref TEXT NOT NULL,
  text TEXT NOT NULL,
  search TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', text)) STORED,
  PRIMARY KEY (document_id, position)
);

-- Questions and comparisons. Deleting either document removes them.
CREATE TABLE IF NOT EXISTS document_answers (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  other_id BIGINT REFERENCES documents(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS documents_user_recent ON documents (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS document_chunks_search ON document_chunks USING GIN (search);
CREATE INDEX IF NOT EXISTS document_answers_by_document ON document_answers (document_id, created_at DESC);
