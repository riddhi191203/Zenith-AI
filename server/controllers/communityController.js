import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const PAGE_SIZE = 12;
// Distinct people who must report a post before it leaves the feed.
const HIDE_AFTER = 3;

/*
 * One query serves the feed and a single post. It never returns prompts that were
 * replaced by a caption, or who liked, saved or reported anything.
 */
const findPosts = (me, { id = null, like = null, type = null, style = null, creator = null, view = "all", sort = "latest", limit, offset = 0 }) => sql`
  SELECT c.id, c.type, c.style, c.tags, c.cover_url, c.content, c.hidden,
    COALESCE(c.caption, c.prompt) AS caption,
    COALESCE(c.published_at, c.created_at) AS published_at,
    u.id AS creator_id, u.name AS creator_name,
    c.user_id = ${me} AS mine,
    COALESCE(cardinality(c.likes), 0) AS like_count,
    COALESCE(${me}::text = ANY(c.likes), FALSE) AS liked,
    (SELECT COUNT(*) FROM comments m WHERE m.creation_id = c.id) AS comment_count,
    EXISTS (SELECT 1 FROM bookmarks b WHERE b.creation_id = c.id AND b.user_id = ${me}) AS saved
  FROM creations c JOIN users u ON u.id = c.user_id
  WHERE c.publish = TRUE AND c.type IN ('image', 'post')
    AND (NOT c.hidden OR c.user_id = ${me})
    AND (${id}::bigint IS NULL OR c.id = ${id})
    AND (${type}::text IS NULL OR c.type = ${type})
    AND (${style}::text IS NULL OR c.style = ${style})
    AND (${creator}::text IS NULL OR c.user_id = ${creator})
    AND (${view}::text <> 'mine' OR c.user_id = ${me})
    AND (${view}::text <> 'saved' OR EXISTS (SELECT 1 FROM bookmarks b WHERE b.creation_id = c.id AND b.user_id = ${me}))
    AND (${like}::text IS NULL OR COALESCE(c.caption, c.prompt) ILIKE ${like} OR u.name ILIKE ${like}
      OR EXISTS (SELECT 1 FROM unnest(c.tags) AS t WHERE t ILIKE ${like}))
  ORDER BY
    CASE WHEN ${sort}::text = 'liked' THEN COALESCE(cardinality(c.likes), 0) END DESC,
    CASE WHEN ${sort}::text = 'trending' THEN
      (COALESCE(cardinality(c.likes), 0) + 2 * (SELECT COUNT(*) FROM comments m WHERE m.creation_id = c.id) + 1)
      / POWER(EXTRACT(EPOCH FROM (NOW() - COALESCE(c.published_at, c.created_at))) / 3600 + 2, 1.5)
    END DESC,
    COALESCE(c.published_at, c.created_at) DESC, c.id DESC
  LIMIT ${limit} OFFSET ${offset}
`;

const visiblePost = async (req) => {
  const { id } = parse(schemas.id, req.params);
  const [post] = await findPosts(req.userId, { id, limit: 1 });
  if (!post) throw new HttpError(404, "Post not found");
  return post;
};

export const getFeed = async (req, res) => {
  const { q, page, ...filters } = parse(schemas.feed, req.query);
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const rows = await findPosts(req.userId, { ...filters, like, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE });

  let creator = null;
  if (filters.creator) {
    const [found] = await sql`
      SELECT u.name, COUNT(c.id) AS posts
      FROM users u LEFT JOIN creations c
        ON c.user_id = u.id AND c.publish AND NOT c.hidden AND c.type IN ('image', 'post')
      WHERE u.id = ${filters.creator}
      GROUP BY u.name
    `;
    if (found) creator = { name: found.name, posts: Number(found.posts) };
  }

  res.json({ success: true, posts: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE, creator });
};

export const getPost = async (req, res) => {
  const post = await visiblePost(req);
  const comments = await sql`
    SELECT m.id, m.body, m.created_at, u.id AS creator_id, u.name AS creator_name,
      (m.user_id = ${req.userId} OR ${post.mine}::boolean) AS removable
    FROM comments m JOIN users u ON u.id = m.user_id
    WHERE m.creation_id = ${post.id}
    ORDER BY m.created_at ASC, m.id ASC
    LIMIT 200
  `;
  res.json({ success: true, post, comments });
};

export const toggleLike = async (req, res) => {
  const post = await visiblePost(req);
  // One statement, so two likes at the same moment can't overwrite each other.
  const [result] = await sql`
    UPDATE creations SET likes = CASE
      WHEN ${req.userId}::text = ANY(likes) THEN array_remove(likes, ${req.userId}::text)
      ELSE array_append(likes, ${req.userId}::text)
    END
    WHERE id = ${post.id}
    RETURNING COALESCE(${req.userId}::text = ANY(likes), FALSE) AS liked, COALESCE(cardinality(likes), 0) AS like_count
  `;
  res.json({ success: true, liked: result.liked, like_count: result.like_count });
};

export const toggleBookmark = async (req, res) => {
  const post = await visiblePost(req);
  const [removed] = await sql`
    DELETE FROM bookmarks WHERE user_id = ${req.userId} AND creation_id = ${post.id} RETURNING creation_id
  `;
  if (!removed) {
    await sql`INSERT INTO bookmarks (user_id, creation_id) VALUES (${req.userId}, ${post.id}) ON CONFLICT DO NOTHING`;
  }
  res.json({ success: true, saved: !removed });
};

export const addComment = async (req, res) => {
  const { text } = parse(schemas.comment, req.body);
  const post = await visiblePost(req);

  const [repeat] = await sql`
    SELECT 1 AS repeat FROM comments
    WHERE creation_id = ${post.id} AND user_id = ${req.userId} AND body = ${text}
      AND created_at > NOW() - INTERVAL '10 minutes'
    LIMIT 1
  `;
  if (repeat) throw new HttpError(409, "You already posted that comment.");

  await sql`INSERT INTO comments (creation_id, user_id, body) VALUES (${post.id}, ${req.userId}, ${text})`;
  res.json({ success: true });
};

// The comment's author and the post's owner can remove it.
export const deleteComment = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`
    DELETE FROM comments m WHERE m.id = ${id} AND (
      m.user_id = ${req.userId}
      OR EXISTS (SELECT 1 FROM creations c WHERE c.id = m.creation_id AND c.user_id = ${req.userId})
    ) RETURNING m.id
  `;
  if (!gone) throw new HttpError(404, "Comment not found");
  res.json({ success: true, message: "Comment removed" });
};

export const reportPost = async (req, res) => {
  const { reason } = parse(schemas.report, req.body);
  const post = await visiblePost(req);
  if (post.mine) throw new HttpError(400, "You can't report your own post.");

  await sql`
    INSERT INTO reports (user_id, creation_id, reason) VALUES (${req.userId}, ${post.id}, ${reason})
    ON CONFLICT DO NOTHING
  `;
  await sql`
    UPDATE creations SET hidden = TRUE
    WHERE id = ${post.id} AND (SELECT COUNT(*) FROM reports WHERE creation_id = ${post.id}) >= ${HIDE_AFTER}
  `;
  res.json({ success: true, message: "Thanks. The report was recorded." });
};

export const editPost = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { caption, tags } = parse(schemas.postDetails, req.body);
  const [post] = await sql`
    UPDATE creations SET caption = ${caption || null}, tags = ${tags}::text[]
    WHERE id = ${id} AND user_id = ${req.userId} AND publish = TRUE
    RETURNING id
  `;
  if (!post) throw new HttpError(404, "Post not found");
  res.json({ success: true, message: "Post updated" });
};
