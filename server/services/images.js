import { v2 as cloudinary } from "cloudinary";
import sql from "../configs/db.js";

// Deletes a stored image once nothing refers to it. Failures are logged, not shown.
export const removeUnusedImages = async (urls) => {
  const ours = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`;

  for (const url of new Set(urls.filter((item) => item?.startsWith(ours)))) {
    try {
      const [used] = await sql`
        SELECT 1 AS used FROM creations WHERE content = ${url} OR cover_url = ${url}
        UNION ALL
        SELECT 1 FROM projects WHERE data->>'cover' = ${url}
        UNION ALL
        SELECT 1 FROM workflow_run_steps WHERE output->>'url' = ${url}
        UNION ALL
        SELECT 1 FROM presentations WHERE slides @> jsonb_build_array(jsonb_build_object('image', ${url}::text))
        LIMIT 1
      `;
      if (used) continue;

      const publicId = url.slice(ours.length).replace(/^v\d+\//, "").replace(/\.\w+$/, "");
      await cloudinary.uploader.destroy(publicId, { invalidate: true });
    } catch (error) {
      console.error("Could not delete a stored image:", error.message);
    }
  }
};
