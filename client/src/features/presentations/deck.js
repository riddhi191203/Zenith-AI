// Themes and slide layouts. The preview, the PDF and the PowerPoint file are all drawn from these.
export const THEMES = {
  light: { name: "Light", background: "FFFFFF", text: "0E1322", muted: "5D6578", accent: "1D4ED8" },
  dark: { name: "Dark", background: "111827", text: "F9FAFB", muted: "B6BECC", accent: "7AA2FF" },
  warm: { name: "Warm", background: "FBF6EF", text: "2B1D12", muted: "6E5845", accent: "B4491F" },
  forest: { name: "Forest", background: "F3F7F2", text: "142318", muted: "4B6352", accent: "1F7A45" },
};

export const LAYOUTS = { title: "Title", bullets: "Bullets", split: "Text and image", image: "Large image" };

// A slide is 10 by 5.625 inches. Boxes are in inches and type in points.
export const WIDTH = 10;
export const HEIGHT = 5.625;

const box = (kind, x, y, w, h, extra = {}) => ({ kind, x, y, w, h, ...extra });

export const boxes = (slide) => {
  const bullets = slide.bullets.map((item) => item.trim()).filter(Boolean);
  const heading = (x, y, w, h, size, extra) => box("title", x, y, w, h, { text: slide.title, size, ...extra });

  if (slide.layout === "title") {
    return [
      heading(0.7, 1.4, 8.6, 1.6, 40, { align: "center", bottom: true }),
      box("accent", 4.5, 3.2, 1, 0.08),
      box("text", 0.7, 3.45, 8.6, 1.2, { text: bullets.join("\n"), size: 18, align: "center" }),
    ];
  }
  // Without a picture, every other layout is a plain bullet slide.
  if (slide.layout === "image" && slide.image) {
    return [box("image", 0, 0, WIDTH, 4.2, { url: slide.image }), heading(0.6, 4.4, 8.8, 0.9, 26)];
  }
  const split = slide.layout === "split" && slide.image;
  const width = split ? 4.5 : 8.8;
  return [
    box("accent", 0.6, 0.5, 0.9, 0.08),
    heading(0.6, 0.7, width, 1.1, split ? 24 : 28),
    box("bullets", 0.6, 1.95, width, 3.2, { items: bullets, size: split ? 15 : 18 }),
    ...(split ? [box("image", 5.5, 0, 4.5, HEIGHT, { url: slide.image })] : []),
  ];
};

// Asks the image host for a copy cropped to the box, so nothing is stretched.
export const cropped = (url, w, h) => url.replace("/image/upload/", `/image/upload/c_fill,w_${Math.round(w * 160)},h_${Math.round(h * 160)},f_jpg/`);

export const newSlide = () => ({ id: `s${Math.random().toString(36).slice(2, 9)}`, layout: "bullets", title: "New slide", bullets: [], notes: "", image: "" });

export const move = (list, from, to) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
