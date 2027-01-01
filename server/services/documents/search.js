import sql from "../../configs/db.js";
import { embed } from "./embeddings.js";

// Stores vectors for any passage that has none yet, then returns one for the question.
const vectorFor = async (documentId, question) => {
  const missing = await sql`
    SELECT position, text FROM document_chunks WHERE document_id = ${documentId} AND embedding IS NULL ORDER BY position
  `;
  const vectors = await embed([question, ...missing.map((chunk) => chunk.text)]);
  if (!vectors) return null;

  const [query, ...rest] = vectors.map((vector) => JSON.stringify(vector));
  if (missing.length) {
    const rows = missing.map((chunk, index) => ({ position: chunk.position, embedding: rest[index] }));
    await sql`
      UPDATE document_chunks c SET embedding = (item->>'embedding')::vector
      FROM jsonb_array_elements(${JSON.stringify(rows)}::jsonb) AS item
      WHERE c.document_id = ${documentId} AND c.position = (item->>'position')::int
    `;
  }
  return query;
};

// The passages of a long document most likely to answer: shared words and similar meaning, ranked together.
export const findPassages = async (documentId, question) => {
  const vector = await vectorFor(documentId, question);
  return sql`
    WITH query AS (
      SELECT NULLIF(replace(plainto_tsquery('english', ${question})::text, '&', '|'), '')::tsquery AS q
    ), words AS (
      SELECT position, ROW_NUMBER() OVER (ORDER BY ts_rank(search, q) DESC, position) AS place
      FROM document_chunks, query WHERE document_id = ${documentId} AND search @@ q
      ORDER BY place LIMIT 20
    ), meaning AS (
      SELECT position, ROW_NUMBER() OVER (ORDER BY embedding <=> ${vector}::vector, position) AS place
      FROM document_chunks WHERE document_id = ${documentId} AND embedding IS NOT NULL AND ${vector}::text IS NOT NULL
      ORDER BY place LIMIT 20
    ), best AS (
      SELECT position, SUM(1.0 / (60 + place)) AS score
      FROM (SELECT * FROM words UNION ALL SELECT * FROM meaning) AS found
      GROUP BY position ORDER BY score DESC, position LIMIT 8
    )
    SELECT c.ref, c.text FROM best JOIN document_chunks c ON c.position = best.position AND c.document_id = ${documentId}
    ORDER BY best.score DESC, c.position
  `;
};
