// Colours, contrast, logo marks and kit files. All worked out here, so the same choices always give the same result.
export const SCHEMES = { complement: "Opposite", neighbours: "Neighbouring", triad: "Three-way", single: "One colour" };
const OFFSETS = { complement: [180, 30], neighbours: [30, -30], triad: [120, 240], single: [0, 0] };

export const FONTS = {
  modern: { name: "Modern", heading: "Outfit", body: "Inter" },
  editorial: { name: "Editorial", heading: "Playfair Display", body: "Source Sans 3" },
  friendly: { name: "Friendly", heading: "Nunito", body: "Nunito Sans" },
  technical: { name: "Technical", heading: "Space Grotesk", body: "IBM Plex Sans" },
};
export const fontsUrl = ({ heading, body }) =>
  `https://fonts.googleapis.com/css2?${[heading, body].map((name) => `family=${name.replaceAll(" ", "+")}:wght@400;700`).join("&")}&display=swap`;

export const MARKS = { circle: "Circle", square: "Square", stack: "Blocks", wave: "Wave" };

const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const toHsl = (hex) => {
  const [r, g, b] = channels(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  if (max === min) return [0, 0, light];
  const range = max - min;
  const sat = range / (1 - Math.abs(2 * light - 1));
  const hue = max === r ? ((g - b) / range) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [(hue * 60 + 360) % 360, sat, light];
};

const toHex = (hue, sat, light) => {
  const value = (n) => {
    const k = (n + hue / 30) % 12;
    const channel = light - sat * Math.min(light, 1 - light) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(channel * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${value(0)}${value(8)}${value(4)}`;
};

// WCAG contrast between two colours, from 1 to 21.
export const contrast = (one, two) => {
  const luminance = (hex) => {
    const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
};

// Darkens a colour until it can be read on the background.
const readable = (hue, sat, light, background) => {
  let level = light;
  while (level > 0 && contrast(toHex(hue, sat, level), background) < 4.5) level -= 0.02;
  return toHex(hue, sat, Math.max(level, 0));
};

// The chosen colour is never altered; the others are built around it.
export const palette = (color, scheme) => {
  const [hue, sat, light] = toHsl(color);
  const background = toHex(hue, Math.min(sat, 0.4), 0.97);
  const [first, second] = OFFSETS[scheme].map((offset) => (hue + offset + 360) % 360);
  const lift = scheme === "single" ? 0.15 : 0;
  return {
    primary: color.toLowerCase(),
    secondary: readable(first, sat, Math.max(light - lift, 0.15), background),
    accent: readable(second, sat, Math.min(light + lift, 0.7), background),
    background,
    text: toHex(hue, Math.min(sat, 0.3), 0.12),
  };
};

// Black or white, whichever reads better on the colour.
export const inkOn = (color) => (contrast(color, "#ffffff") >= contrast(color, "#000000") ? "#ffffff" : "#000000");

export const checks = (colors) =>
  [
    ["Text on background", colors.text, colors.background],
    [inkOn(colors.primary) === "#ffffff" ? "White on primary" : "Black on primary", inkOn(colors.primary), colors.primary],
    ["Primary on background", colors.primary, colors.background],
    ["Secondary on background", colors.secondary, colors.background],
    ["Accent on background", colors.accent, colors.background],
  ].map(([label, front, back]) => {
    const ratio = contrast(front, back);
    return { label, front, back, ratio, verdict: ratio >= 4.5 ? "Good for text" : ratio >= 3 ? "Large text only" : "Too faint for text" };
  });

const escape = (text) => text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

export const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] || "")
    .join("")
    .toUpperCase();

const shapes = {
  circle: (c, ink, letters) => `<circle cx="60" cy="60" r="56" fill="${c.primary}"/>${letters(ink)}`,
  square: (c, ink, letters) => `<rect x="4" y="4" width="112" height="112" rx="28" fill="${c.primary}"/>${letters(ink)}`,
  stack: (c) =>
    `<rect x="8" y="8" width="64" height="64" rx="12" fill="${c.primary}"/><rect x="48" y="48" width="64" height="64" rx="12" fill="${c.secondary}"/><circle cx="92" cy="28" r="18" fill="${c.accent}"/>`,
  wave: (c) =>
    `<circle cx="60" cy="60" r="56" fill="${c.primary}"/><path d="M10 68q25-24 50 0t50 0" fill="none" stroke="${inkOn(c.primary)}" stroke-width="10" stroke-linecap="round"/><path d="M26 90q17-15 34 0t34 0" fill="none" stroke="${inkOn(c.primary)}" stroke-width="7" stroke-linecap="round"/>`,
};

const svg = (width, height, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escape(label)}">${body}</svg>`;

const drawing = (mark, name, colors) => {
  const letters = (ink) =>
    `<text x="60" y="62" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="${ink}" text-anchor="middle" dominant-baseline="middle">${escape(initials(name))}</text>`;
  return shapes[mark](colors, inkOn(colors.primary), letters);
};

export const markSvg = (mark, name, colors) => svg(120, 120, name, drawing(mark, name, colors));

export const lockupSvg = (mark, name, colors) => {
  const width = 160 + Math.ceil([...name].length * 34);
  return svg(
    width,
    120,
    name,
    `${drawing(mark, name, colors)}<text x="140" y="62" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="700" fill="${colors.text}" dominant-baseline="middle">${escape(name)}</text>`
  );
};

export const svgUrl = (code) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(code)}`;

export const cssVariables = (brand, colors) => {
  const fonts = FONTS[brand.fonts];
  return `:root {\n${Object.entries(colors)
    .map(([role, value]) => `  --brand-${role}: ${value};`)
    .join("\n")}\n  --brand-font-heading: "${fonts.heading}", sans-serif;\n  --brand-font-body: "${fonts.body}", sans-serif;\n}\n`;
};

export const guide = (brand, colors) => {
  const fonts = FONTS[brand.fonts];
  const list = (items) => items.filter((item) => item.trim()).map((item) => `- ${item}`).join("\n");
  const section = (title, body) => (body ? `## ${title}\n\n${body}` : "");
  return [
    `# ${brand.name}`,
    brand.tagline,
    section("About", brand.description),
    section("Audience", brand.audience),
    section("Personality", list(brand.personality)),
    section("Voice: do", list(brand.voiceDo)),
    section("Voice: don't", list(brand.voiceDont)),
    section("Colours", Object.entries(colors).map(([role, value]) => `- ${role}: ${value}`).join("\n")),
    section("Type", `- Headings: ${fonts.heading}\n- Body: ${fonts.body}`),
    "The name has not been checked for trademarks or domain availability.",
  ]
    .filter(Boolean)
    .join("\n\n");
};

// The files in the downloadable kit, by path.
export const kitFiles = (brand) => {
  const colors = palette(brand.color, brand.scheme);
  const mono = { ...colors, primary: "#111111", secondary: "#555555", accent: "#999999", text: "#111111" };
  return {
    "logo/mark.svg": markSvg(brand.mark, brand.name, colors),
    "logo/mark-one-colour.svg": markSvg(brand.mark, brand.name, mono),
    "logo/lockup.svg": lockupSvg(brand.mark, brand.name, colors),
    "colours.css": cssVariables(brand, colors),
    "colours.json": JSON.stringify(colors, null, 2),
    "guide.md": guide(brand, colors),
  };
};
