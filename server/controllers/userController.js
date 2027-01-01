import sql from "../configs/db.js";
import { removeUnusedImages } from "../services/images.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

export const savePost = async (req, res) => {
  const { id, title, article, coverUrl, publish } = parse(schemas.post, req.body);

  // Only images we generated, so nobody can publish an arbitrary link.
  const ownImages = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;
  if (coverUrl && !coverUrl.startsWith(ownImages)) throw new HttpError(400, "Invalid cover image");

  const [before] = id ? await sql`SELECT cover_url FROM creations WHERE id = ${id} AND user_id = ${req.userId}` : [];

  // Saving a reopened project updates its post. A deleted post is simply created again.
  let [saved] = id
    ? await sql`
        UPDATE creations SET prompt = ${title}, content = ${article}, publish = ${publish}, cover_url = ${coverUrl || null},
          published_at = CASE WHEN ${publish}::boolean THEN COALESCE(published_at, NOW()) ELSE published_at END
        WHERE id = ${id} AND user_id = ${req.userId} AND type = 'post'
        RETURNING id
      `
    : [];
  if (!saved) {
    [saved] = await sql`
      INSERT INTO creations (user_id, prompt, content, type, publish, cover_url, published_at)
      VALUES (${req.userId}, ${title}, ${article}, 'post', ${publish}, ${coverUrl || null},
        CASE WHEN ${publish}::boolean THEN NOW() END)
      RETURNING id
    `;
  }

  if (before && before.cover_url !== (coverUrl || null)) await removeUnusedImages([before.cover_url]);

  res.json({ success: true, id: Number(saved.id), message: publish ? "Post published" : "Post saved" });
};

// Creates an article, or updates one of the person's own after editing.
export const saveArticle = async (req, res) => {
  const { id, title, content } = parse(schemas.saveArticle, req.body);

  const [saved] = id
    ? await sql`
        UPDATE creations SET prompt = ${title}, content = ${content}
        WHERE id = ${id} AND user_id = ${req.userId} AND type = 'article'
        RETURNING id
      `
    : await sql`
        INSERT INTO creations (user_id, prompt, content, type)
        VALUES (${req.userId}, ${title}, ${content}, 'article')
        RETURNING id
      `;
  if (!saved) throw new HttpError(404, "Article not found");

  res.json({ success: true, id: saved.id, message: "Article saved" });
};

export const setPublish = async (req, res) => {
  const { id, publish, caption, tags } = parse(schemas.publish, req.body);

  // Caption and tags are only changed when sent.
  const [creation] = await sql`
    UPDATE creations SET publish = ${publish},
      caption = COALESCE(${caption || null}::text, caption),
      tags = COALESCE(${tags?.length ? tags : null}::text[], tags),
      published_at = CASE WHEN ${publish}::boolean THEN COALESCE(published_at, NOW()) ELSE published_at END
    WHERE id = ${id} AND user_id = ${req.userId} AND type IN ('image', 'post')
    RETURNING id
  `;
  if (!creation) throw new HttpError(404, "Creation not found");

  res.json({ success: true, message: publish ? "Published to Community" : "Removed from Community" });
};
