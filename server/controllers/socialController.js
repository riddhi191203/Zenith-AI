import sql from "../configs/db.js";
import { generate } from "../services/ai/aiService.js";
import { captionMessages, parseCaptions } from "../services/prompts.js";
import { recordUsage } from "../services/usage.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

// The list is searched and exported in the browser, so it has to stay complete.
export const MAX_DRAFTS = 500;

export const generatePosts = async (req, res) => {
  const input = parse(schemas.socialGenerate, req.body);
  const reply = await generate({ userId: req.userId, task: "captions", messages: captionMessages(input) });
  const { captions, hashtags } = parseCaptions(reply);
  if (!captions.length) throw new HttpError(502, "No posts came back. Try again.");
  await recordUsage(req.userId, "captions");
  res.json({ success: true, captions: captions.slice(0, input.count), hashtags });
};

export const listDrafts = async (req, res) => {
  const drafts = await sql`
    SELECT id, platform, campaign, body, scheduled_at, updated_at FROM social_drafts
    WHERE user_id = ${req.userId} ORDER BY updated_at DESC, id DESC LIMIT ${MAX_DRAFTS}
  `;
  res.json({ success: true, drafts });
};

export const getDraft = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [draft] = await sql`
    SELECT id, platform, campaign, body, scheduled_at, updated_at FROM social_drafts
    WHERE id = ${id} AND user_id = ${req.userId}
  `;
  if (!draft) throw new HttpError(404, "Draft not found");
  res.json({ success: true, draft });
};

export const createDraft = async (req, res) => {
  const { key, platform, campaign, body, scheduledAt } = parse(schemas.newSocialDraft, req.body);
  // The same press sent twice returns the draft already made.
  const [existing] = await sql`SELECT id FROM social_drafts WHERE user_id = ${req.userId} AND key = ${key}`;
  if (existing) return res.json({ success: true, id: existing.id });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM social_drafts WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_DRAFTS) throw new HttpError(409, `You have ${MAX_DRAFTS} drafts. Delete some to add more.`);

  const [draft] = await sql`
    INSERT INTO social_drafts (user_id, key, platform, campaign, body, scheduled_at)
    VALUES (${req.userId}, ${key}, ${platform}, ${campaign}, ${body}, ${scheduledAt})
    ON CONFLICT (user_id, key) DO UPDATE SET key = EXCLUDED.key
    RETURNING id
  `;
  res.json({ success: true, id: draft.id, message: "Draft saved" });
};

export const updateDraft = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const { platform, campaign, body, scheduledAt } = parse(schemas.socialDraft, req.body);
  const [draft] = await sql`
    UPDATE social_drafts
    SET platform = ${platform}, campaign = ${campaign}, body = ${body}, scheduled_at = ${scheduledAt}, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${req.userId}
    RETURNING id
  `;
  if (!draft) throw new HttpError(404, "Draft not found");
  res.json({ success: true, id: draft.id });
};

export const deleteDraft = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`DELETE FROM social_drafts WHERE id = ${id} AND user_id = ${req.userId} RETURNING id`;
  if (!gone) throw new HttpError(404, "Draft not found");
  res.json({ success: true, message: "Draft deleted" });
};
