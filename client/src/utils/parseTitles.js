// The model replies with a bulleted or numbered list, sometimes with bold or quotes.
export const parseTitles = (text) => {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const bullet = /^(?:[-*\u2022]|\d+[.)])\s+/;
  const listed = lines.filter((line) => bullet.test(line));

  return (listed.length ? listed : lines)
    .map((line) => line.replace(bullet, "").replace(/\*\*/g, "").replace(/^["\u201c]|["\u201d]$/g, "").trim())
    .filter(Boolean);
};
