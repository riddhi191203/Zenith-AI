export const wordCount = (text) => (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) || []).length;
export const readingMinutes = (text) => Math.max(1, Math.round(wordCount(text) / 200));

// Splits markdown before each heading (and the keywords line), ignoring code blocks.
export const splitSections = (markdown) => {
  const chunks = [[]];
  let fenced = false;

  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    const starts = !fenced && (/^#{2,3}\s/.test(line) || line.startsWith("**Keywords"));
    if (starts && chunks.at(-1).length) chunks.push([]);
    chunks.at(-1).push(line);
  }

  return chunks.map((lines) => lines.join("\n"));
};

export const sectionLabel = (chunk) => {
  const heading = chunk.match(/^#{2,3}\s+(.+)/);
  return heading ? heading[1].replace(/\*\*/g, "") : "Introduction";
};

export const headingTitle = (markdown) => markdown.match(/^#\s+(.+)/m)?.[1].replace(/\*\*/g, "").trim();
export const withoutHeadingTitle = (markdown) => markdown.replace(/^\s*#\s+.+\n+/, "");

export const downloadText = (name, text) => {
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  link.download = `${slug || "zenith"}.md`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// A smaller, compressed copy from Cloudinary; other addresses are left alone.
export const thumbnail = (url, width) =>
  url?.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, `$1f_auto,q_auto,c_limit,w_${width}/`);

// Browsers ignore `download` across sites, so ask Cloudinary for an attachment.
export const attachmentUrl = (url) => url.replace("/image/upload/", "/image/upload/fl_attachment/");
