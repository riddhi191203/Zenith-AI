import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const PAGE_SIZE = 30;
const MAX_FOLDERS = 50;

export const listWork = async (req, res) => {
  const { q, type = null, folder = null, sort, page } = parse(schemas.work, req.query);
  // Searched text is matched literally, not as a pattern.
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const oldest = sort === "oldest";
  const byName = sort === "name";

  const rows = await sql`
    SELECT w.type, w.id, w.title, w.updated_at, i.folder_id FROM work_items w
    LEFT JOIN folder_items i ON i.user_id = w.user_id AND i.type = w.type AND i.item_id = w.id
    WHERE w.user_id = ${req.userId}
      AND (${type}::text IS NULL OR w.type = ${type})
      AND (${like}::text IS NULL OR w.title ILIKE ${like})
      AND (${folder}::text IS NULL OR COALESCE(i.folder_id::text, 'none') = ${folder})
    ORDER BY
      CASE WHEN ${byName}::boolean THEN LOWER(w.title) END ASC,
      CASE WHEN ${oldest}::boolean THEN w.updated_at END ASC,
      w.updated_at DESC, w.type, w.id DESC
    LIMIT ${PAGE_SIZE + 1} OFFSET ${(page - 1) * PAGE_SIZE}
  `;
  res.json({ success: true, items: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE });
};

export const listFolders = async (req, res) => {
  // Counted through the view, so deleted items don't count.
  const folders = await sql`
    SELECT f.id, f.name, COUNT(w.id)::int AS count FROM folders f
    LEFT JOIN folder_items i ON i.folder_id = f.id
    LEFT JOIN work_items w ON w.user_id = i.user_id AND w.type = i.type AND w.id = i.item_id
    WHERE f.user_id = ${req.userId}
    GROUP BY f.id, f.name ORDER BY LOWER(f.name), f.id
  `;
  res.json({ success: true, folders });
};

export const createFolder = async (req, res) => {
  const { key, name } = parse(schemas.newFolder, req.body);
  const [existing] = await sql`SELECT id FROM folders WHERE user_id = ${req.userId} AND key = ${key}`;
  if (existing) return res.json({ success: true, id: existing.id });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM folders WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_FOLDERS) throw new HttpError(409, `You can have ${MAX_FOLDERS} projects. Delete one first.`);

  const [folder] = await sql`
    INSERT INTO folders (user_id, key, name) VALUES (${req.userId}, ${key}, ${name})
    ON CONFLICT (user_id, key) DO UPDATE SET key = EXCLUDED.key
    RETURNING id
  `;
  res.json({ success: true, id: folder.id, message: "Project created" });
};

export const renameFolder = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { name } = parse(schemas.folderName, req.body);
  const [folder] = await sql`UPDATE folders SET name = ${name} WHERE id = ${id} AND user_id = ${req.userId} RETURNING id`;
  if (!folder) throw new HttpError(404, "Project not found");
  res.json({ success: true, message: "Renamed" });
};

// Only the grouping goes. Everything that was in it stays.
export const deleteFolder = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`DELETE FROM folders WHERE id = ${id} AND user_id = ${req.userId} RETURNING id`;
  if (!gone) throw new HttpError(404, "Project not found");
  res.json({ success: true, message: "Project deleted. Its items are still here." });
};

export const moveItem = async (req, res) => {
  const { type, id, folderId } = parse(schemas.move, req.body);
  const [item] = await sql`SELECT 1 AS found FROM work_items WHERE user_id = ${req.userId} AND type = ${type} AND id = ${id}`;
  if (!item) throw new HttpError(404, "Item not found");

  if (folderId === null) {
    await sql`DELETE FROM folder_items WHERE user_id = ${req.userId} AND type = ${type} AND item_id = ${id}`;
    return res.json({ success: true, message: "Removed from the project" });
  }
  const [folder] = await sql`SELECT name FROM folders WHERE id = ${folderId} AND user_id = ${req.userId}`;
  if (!folder) throw new HttpError(404, "Project not found");
  await sql`
    INSERT INTO folder_items (user_id, type, item_id, folder_id) VALUES (${req.userId}, ${type}, ${id}, ${folderId})
    ON CONFLICT (user_id, type, item_id) DO UPDATE SET folder_id = EXCLUDED.folder_id
  `;
  res.json({ success: true, message: `Added to ${folder.name}` });
};
