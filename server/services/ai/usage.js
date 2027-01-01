import { createHash } from "node:crypto";
import sql from "../../configs/db.js";
import { HttpError } from "../../utils/http.js";

const DAY = 24 * 60 * 60 * 1000;

// Read on each request, so a deployment can change them without code.
const limit = (name, fallback) => {
  const value = Number.parseInt(process.env[name], 10);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
};

const hoursUntil = (oldest) => {
  const hours = Math.max(1, Math.ceil((new Date(oldest).getTime() + DAY - Date.now()) / (60 * 60 * 1000)));
  return hours === 1 ? "in about an hour" : `in about ${hours} hours`;
};

// Pictures have their own allowance, so they don't use up the text one or the other way round.
const IMAGE_TASKS = ["image", "background-removal"];

// Claims a place in the last 24 hours' allowance before the provider is called.
export const reserve = async (userId, task, messages) => {
  const picture = IMAGE_TASKS.includes(task);
  const hash = createHash("sha256").update(JSON.stringify([task, messages])).digest("hex");

  // A request cut short by a restart must not block the same one for ever.
  await sql`
    UPDATE ai_requests SET status = 'failed'
    WHERE user_id = ${userId} AND status = 'pending' AND created_at < NOW() - INTERVAL '5 minutes'
  `;
  const [request] = await sql`
    INSERT INTO ai_requests (user_id, task, input_hash) VALUES (${userId}, ${task}, ${hash})
    ON CONFLICT DO NOTHING
    RETURNING id
  `;
  if (!request) throw new HttpError(409, "That request is already running. Wait for it to finish.");

  // Counted after inserting, and only up to this row, so requests made together can't all slip through.
  const [used] = await sql`
    SELECT COUNT(*) AS everyone,
      COUNT(*) FILTER (WHERE user_id = ${userId}) AS mine,
      MIN(created_at) AS oldest,
      MIN(created_at) FILTER (WHERE user_id = ${userId}) AS my_oldest
    FROM ai_requests
    WHERE status <> 'failed' AND created_at > NOW() - INTERVAL '24 hours' AND id <= ${request.id}
      AND (task = ANY(${IMAGE_TASKS}::text[])) = ${picture}::boolean
  `;
  const perUser = picture ? limit("AI_IMAGE_DAILY_LIMIT_PER_USER", 20) : limit("AI_DAILY_LIMIT_PER_USER", 20);
  const mineOver = Number(used.mine) > perUser;
  if (mineOver || (!picture && Number(used.everyone) > limit("AI_DAILY_LIMIT", 180))) {
    await sql`DELETE FROM ai_requests WHERE id = ${request.id}`;
    throw new HttpError(
      429,
      mineOver
        ? `You've used your ${perUser} free ${picture ? "images" : "AI requests"} for the day. Try again ${hoursUntil(used.my_oldest)}.`
        : `Zenith AI has used its free AI requests for the day. Try again ${hoursUntil(used.oldest)}.`
    );
  }

  return request.id;
};

// `failed` requests don't count against anyone. Bookkeeping must never lose a finished reply.
export const settle = async (id, status, model = null, tokens = null) => {
  try {
    await sql`UPDATE ai_requests SET status = ${status}, model = ${model}, tokens = ${tokens} WHERE id = ${id}`;
  } catch (error) {
    console.error("Could not record an AI request:", error.message);
  }
};

// Runs a picture request inside the daily allowance. A failure gives the place back.
export const withImageAllowance = async (userId, task, input, work) => {
  const id = await reserve(userId, task, input);
  try {
    const result = await work();
    await settle(id, "ok");
    return result;
  } catch (error) {
    await settle(id, "failed");
    throw error;
  }
};
