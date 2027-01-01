import sql from "../configs/db.js";
import { generate } from "../services/ai/aiService.js";
import { brandMessages, parseBrand } from "../services/brand.js";
import { recordUsage } from "../services/usage.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const MAX_KITS = 30;
const COLORS = ["#1d4ed8", "#0f766e", "#b45309", "#be123c", "#6d28d9", "#15803d"];

export const listBrands = async (req, res) => {
  const brands = await sql`
    SELECT id, data->>'name' AS name, data->>'tagline' AS tagline, data->>'color' AS color, updated_at FROM brand_kits
    WHERE user_id = ${req.userId} ORDER BY updated_at DESC, id DESC
  `;
  res.json({ success: true, brands });
};

// Written from a brief, or blank when there is none.
export const createBrand = async (req, res) => {
  const input = parse(schemas.newBrand, req.body);
  const [existing] = await sql`SELECT id FROM brand_kits WHERE user_id = ${req.userId} AND key = ${input.key}`;
  if (existing) return res.json({ success: true, id: existing.id });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM brand_kits WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_KITS) throw new HttpError(409, `You can keep ${MAX_KITS} brand kits. Delete one first.`);

  let written = { names: [], taglines: [], name: "Untitled brand", tagline: "", description: "", audience: input.audience || "", personality: [], voiceDo: [], voiceDont: [] };
  if (input.brief) {
    const reply = await generate({ userId: req.userId, task: "brand", messages: brandMessages(input) });
    written = parseBrand(reply);
    if (!written) throw new HttpError(502, "No brand ideas came back. Try again.");
    await recordUsage(req.userId, "brand");
  }
  // The same brief always starts from the same colour.
  const color = COLORS[[...input.brief].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % COLORS.length];
  const data = { ...written, brief: input.brief, color, scheme: "complement", fonts: "modern", mark: "circle" };

  const [brand] = await sql`
    INSERT INTO brand_kits (user_id, key, data) VALUES (${req.userId}, ${input.key}, ${JSON.stringify(data)}::jsonb)
    ON CONFLICT (user_id, key) DO UPDATE SET key = EXCLUDED.key
    RETURNING id
  `;
  res.json({ success: true, id: brand.id });
};

export const getBrand = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [brand] = await sql`SELECT id, data FROM brand_kits WHERE id = ${id} AND user_id = ${req.userId}`;
  if (!brand) throw new HttpError(404, "Brand kit not found");
  res.json({ success: true, brand });
};

export const updateBrand = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const data = parse(schemas.brand, req.body);
  const [brand] = await sql`
    UPDATE brand_kits SET data = ${JSON.stringify(data)}::jsonb, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${req.userId} RETURNING id
  `;
  if (!brand) throw new HttpError(404, "Brand kit not found");
  res.json({ success: true, id: brand.id });
};

export const deleteBrand = async (req, res) => {
  const { id } = parse(schemas.id, req.params);
  const [gone] = await sql`DELETE FROM brand_kits WHERE id = ${id} AND user_id = ${req.userId} RETURNING id`;
  if (!gone) throw new HttpError(404, "Brand kit not found");
  res.json({ success: true, message: "Brand kit deleted" });
};
