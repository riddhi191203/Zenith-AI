import sql from "../configs/db.js";
import { removeUnusedImages } from "../services/images.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const PAGE_SIZE = 20;

export const getHistory = async (req, res) => {
  const { q, type = null, sort, page } = parse(schemas.history, req.query);
  // Searched text is matched literally, not as a pattern.
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const oldest = sort === "oldest";

  const rows = await sql`
    SELECT id, prompt, type, publish, created_at,
      CASE WHEN type = 'image' THEN content END AS content,
      CASE WHEN type <> 'image' THEN LEFT(content, 240) END AS preview
    FROM creations
    WHERE user_id = ${req.userId}
      AND (${type}::text IS NULL OR type = ${type})
      AND (${like}::text IS NULL OR prompt ILIKE ${like} OR (type <> 'image' AND content ILIKE ${like}))
    ORDER BY
      CASE WHEN ${oldest}::boolean THEN created_at END ASC,
      created_at DESC, id DESC
    LIMIT ${PAGE_SIZE + 1} OFFSET ${(page - 1) * PAGE_SIZE}
  `;

  res.json({ success: true, creations: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE });
};

export const getStats = async (req, res) => {
  const rows = await sql`
    SELECT type, COUNT(*) AS count FROM creations WHERE user_id = ${req.userId} GROUP BY type
  `;
  const counts = Object.fromEntries(rows.map((row) => [row.type, Number(row.count)]));
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  const recent = await sql`
    SELECT id, prompt, type, publish, created_at, CASE WHEN type = 'image' THEN content END AS content FROM creations
    WHERE user_id = ${req.userId} ORDER BY created_at DESC, id DESC LIMIT 6
  `;

  // Generations made, including drafts never saved and items since deleted.
  const events = await sql`
    SELECT action, COUNT(*) AS all_time,
      COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '30 days') AS last_30_days
    FROM usage_events WHERE user_id = ${req.userId} GROUP BY action
  `;
  const usage = Object.fromEntries(
    events.map((row) => [row.action, { allTime: Number(row.all_time), last30Days: Number(row.last_30_days) }])
  );

  res.json({ success: true, total, counts, recent, usage });
};

export const getCreation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [creation] = await sql`
    SELECT id, prompt, content, type, publish, cover_url, created_at, caption, tags, hidden
    FROM creations WHERE id = ${id} AND user_id = ${req.userId}
  `;
  if (!creation) throw new HttpError(404, "Item not found");
  res.json({ success: true, creation });
};

export const renameCreation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { title } = parse(schemas.rename, req.body);
  const [creation] = await sql`
    UPDATE creations SET prompt = ${title} WHERE id = ${id} AND user_id = ${req.userId} RETURNING id
  `;
  if (!creation) throw new HttpError(404, "Item not found");
  res.json({ success: true, message: "Renamed" });
};

export const deleteCreation = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`
    DELETE FROM creations WHERE id = ${id} AND user_id = ${req.userId}
    RETURNING type, content, cover_url
  `;
  if (!gone) throw new HttpError(404, "Item not found");

  await removeUnusedImages([gone.type === "image" ? gone.content : null, gone.cover_url]);
  res.json({ success: true, message: "Deleted" });
};
