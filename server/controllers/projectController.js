import sql from "../configs/db.js";
import { removeUnusedImages } from "../services/images.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const MAX_PROJECTS = 200;

const nameOf = (data) => (data.title || data.topic || "Untitled").slice(0, 200);

export const listProjects = async (req, res) => {
  const projects = await sql`
    SELECT id, name, status, updated_at FROM projects
    WHERE user_id = ${req.userId} ORDER BY updated_at DESC LIMIT 100
  `;
  res.json({ success: true, projects });
};

export const getProject = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [project] = await sql`
    SELECT id, name, status, data FROM projects WHERE id = ${id} AND user_id = ${req.userId}
  `;
  if (!project) throw new HttpError(404, "Project not found");
  res.json({ success: true, project });
};

export const createProject = async (req, res) => {
  const { data, status } = parse(schemas.project, req.body);
  // The same draft saved twice (a lost reply, a closed page) stays one project.
  const [existing] = data.key
    ? await sql`
        UPDATE projects
        SET name = ${nameOf(data)}, status = ${status}, data = ${JSON.stringify(data)}::jsonb, updated_at = NOW()
        WHERE user_id = ${req.userId} AND data->>'key' = ${data.key}
        RETURNING id
      `
    : [];
  if (existing) return res.json({ success: true, id: existing.id });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM projects WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_PROJECTS) throw new HttpError(409, `You can keep ${MAX_PROJECTS} drafts. Delete some first.`);

  const [project] = await sql`
    INSERT INTO projects (user_id, name, status, data)
    VALUES (${req.userId}, ${nameOf(data)}, ${status}, ${JSON.stringify(data)}::jsonb)
    RETURNING id
  `;
  res.json({ success: true, id: project.id });
};

export const updateProject = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { data, status } = parse(schemas.project, req.body);
  const [before] = await sql`SELECT data->>'cover' AS cover FROM projects WHERE id = ${id} AND user_id = ${req.userId}`;
  const [project] = await sql`
    UPDATE projects
    SET name = ${nameOf(data)}, status = ${status}, data = ${JSON.stringify(data)}::jsonb, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${req.userId}
    RETURNING id
  `;
  if (!project) throw new HttpError(404, "Project not found");
  if (before?.cover !== data.cover) await removeUnusedImages([before?.cover]);
  res.json({ success: true, id: project.id });
};

export const deleteProject = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`
    DELETE FROM projects WHERE id = ${id} AND user_id = ${req.userId} RETURNING data
  `;
  if (!gone) throw new HttpError(404, "Project not found");

  await removeUnusedImages([gone.data.cover]);
  res.json({ success: true, message: "Project deleted" });
};
