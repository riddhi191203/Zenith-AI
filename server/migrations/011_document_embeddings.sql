-- Lets a question find passages by meaning. Filled in when a long document is first asked about.
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS embedding vector(1024);
