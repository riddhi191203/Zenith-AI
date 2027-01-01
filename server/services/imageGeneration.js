import { v2 as cloudinary } from "cloudinary";
import sql from "../configs/db.js";
import { HttpError } from "../utils/http.js";
import { IMAGE_SIZES, imagePrompt } from "./prompts.js";

// Draws an image and stores it. Used by the image tool and by workflows.
export const createImage = async (input) => {
  const seed = Math.floor(Math.random() * 100000);
  const [width, height] = IMAGE_SIZES[input.ratio];
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt(input))}?seed=${seed}&width=${width}&height=${height}`;

  try {
    return (await cloudinary.uploader.upload(url, { timeout: 90_000 })).secure_url;
  } catch (error) {
    // Cloudinary fetches the image, so the free service's refusals surface here.
    console.error("Image generation failed:", error.message);
    throw new HttpError(503, "The free image service is busy. Wait a minute and try again.");
  }
};

// Adds an image to the person's history.
export const saveImage = async (userId, description, url, style, publish = false) => {
  const [saved] = await sql`
    INSERT INTO creations (user_id, prompt, content, type, publish)
    VALUES (${userId}, ${description}, ${url}, 'image', ${publish})
    RETURNING id
  `;
  // The style lets the community be filtered by it.
  await sql`UPDATE creations SET style = ${style}, published_at = CASE WHEN publish THEN NOW() END WHERE id = ${saved.id}`;
  return saved.id;
};
