export const parseTags = (text) =>
  text
    .split(/[,\n]/)
    .map((tag) => tag.replace(/#/g, "").trim())
    .filter(Boolean);
