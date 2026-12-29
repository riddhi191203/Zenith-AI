import sql from "../configs/db.js";

// Statistics must never make a generation that worked look like it failed.
export const recordUsage = async (userId, action) => {
  try {
    await sql`INSERT INTO usage_events (user_id, action) VALUES (${userId}, ${action})`;
  } catch (error) {
    console.error("Could not record usage:", error.message);
  }
};
