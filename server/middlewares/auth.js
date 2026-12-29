import jwt from "jsonwebtoken";
import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";

export const auth = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) throw new HttpError(401, "Please sign in.");

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    throw new HttpError(401, error.name === "TokenExpiredError" ? "Session expired. Please sign in again." : "Please sign in.");
  }

  // Checked on every request, so a password change or deleted account takes effect at once.
  const [user] = await sql`SELECT id, name, email, token_version FROM users WHERE id = ${decoded.id}`;
  if (!user || user.token_version !== (decoded.tv || 0)) {
    throw new HttpError(401, "Session expired. Please sign in again.");
  }

  req.userId = user.id;
  req.user = { id: user.id, name: user.name, email: user.email };
  next();
};
