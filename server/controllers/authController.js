import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes, randomUUID } from "crypto";
import sql from "../configs/db.js";
import { isEmailConfigured, sendPasswordResetEmail } from "../configs/email.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const TOKEN_EXPIRES_IN = "1d";
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const sendSession = (res, user) => {
  const safeUser = { id: user.id, name: user.name, email: user.email };
  const token = jwt.sign({ ...safeUser, tv: user.token_version || 0 }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_EXPIRES_IN,
  });
  res.json({ success: true, token, user: safeUser });
};

export const register = async (req, res) => {
  const { name, email, password } = parse(schemas.register, req.body);
  const hashed = await bcrypt.hash(password, 10);

  const [user] = await sql`
    INSERT INTO users (id, name, email, password)
    VALUES (${`user_${randomUUID()}`}, ${name}, ${email}, ${hashed})
    ON CONFLICT (email) DO NOTHING
    RETURNING id, name, email, token_version
  `;
  if (!user) throw new HttpError(409, "Email is already registered");

  sendSession(res, user);
};

export const login = async (req, res) => {
  const { email, password } = parse(schemas.login, req.body);
  const [user] = await sql`SELECT * FROM users WHERE email = ${email}`;

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, "Invalid email or password");
  }

  sendSession(res, user);
};

export const forgotPassword = async (req, res) => {
  const { email } = parse(schemas.forgotPassword, req.body);

  if (!isEmailConfigured()) throw new HttpError(503, "Password reset is not available right now");

  // Same reply whether or not the account exists, so emails can't be probed.
  const reply = { success: true, message: "If an account exists for this email, a reset link has been sent." };

  const [user] = await sql`SELECT id, name, email FROM users WHERE email = ${email}`;
  if (!user) return res.json(reply);

  // One email per minute per account.
  const [recent] = await sql`
    SELECT id FROM password_reset_tokens
    WHERE user_id = ${user.id} AND created_at > NOW() - INTERVAL '1 minute'
    LIMIT 1
  `;
  if (recent) return res.json(reply);

  const token = randomBytes(32).toString("hex");
  await sql`
    INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
    VALUES (${`reset_${randomUUID()}`}, ${user.id}, ${hashToken(token)}, NOW() + INTERVAL '15 minutes')
  `;

  // Not awaited: response time shouldn't reveal whether the account exists.
  sendPasswordResetEmail({ to: user.email, name: user.name, token }).catch((error) =>
    console.error("Password reset email failed:", error.message)
  );

  res.json(reply);
};

export const resetPassword = async (req, res) => {
  const { token, password } = parse(schemas.resetPassword, req.body);
  const hashed = await bcrypt.hash(password, 10);

  // Claimed in one statement, so a link can't be used twice at once.
  const [reset] = await sql`
    UPDATE password_reset_tokens SET used_at = NOW()
    WHERE token_hash = ${hashToken(token)} AND used_at IS NULL AND expires_at > NOW()
    RETURNING user_id
  `;
  if (!reset) throw new HttpError(400, "Reset link is invalid or expired");

  await sql`UPDATE users SET password = ${hashed}, token_version = token_version + 1 WHERE id = ${reset.user_id}`;
  await sql`UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = ${reset.user_id} AND used_at IS NULL`;

  res.json({ success: true, message: "Password updated. You can sign in now." });
};

export const me = async (req, res) => {
  res.json({ success: true, user: req.user });
};

export const updateProfile = async (req, res) => {
  const { name } = parse(schemas.profile, req.body);
  await sql`UPDATE users SET name = ${name} WHERE id = ${req.userId}`;
  res.json({ success: true, user: { ...req.user, name }, message: "Profile saved" });
};

export const changePassword = async (req, res) => {
  const { currentPassword, password } = parse(schemas.changePassword, req.body);
  const [user] = await sql`SELECT * FROM users WHERE id = ${req.userId}`;

  // 400, not 401: a typo here must not sign the person out.
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Current password is wrong.");
  }

  const hashed = await bcrypt.hash(password, 10);
  const [updated] = await sql`
    UPDATE users SET password = ${hashed}, token_version = token_version + 1
    WHERE id = ${req.userId}
    RETURNING id, name, email, token_version
  `;

  // Other devices are signed out; this one gets a fresh session.
  sendSession(res, updated);
};
