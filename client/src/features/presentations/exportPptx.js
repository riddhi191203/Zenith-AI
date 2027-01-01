import { THEMES, boxes, cropped } from "./deck";

const asDataUrl = async (url) => {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error("image");
  const blob = await reply.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Builds a real PowerPoint file in the browser. Returns how many pictures couldn't be added.
export const exportPptx = async ({ title, theme, slides }) => {
  // Downloaded only when someone exports.
  const { default: PptxGenJS } = await import("pptxgenjs");
  const colors = THEMES[theme];
  const file = new PptxGenJS();
  file.layout = "LAYOUT_16x9";
  file.title = title;
  let missing = 0;

  for (const slide of slides) {
    const page = file.addSlide();
    page.background = { color: colors.background };

    for (const item of boxes(slide)) {
      const place = { x: item.x, y: item.y, w: item.w, h: item.h };
      const type = { ...place, fontSize: item.size, color: colors.text, align: item.align || "left", valign: "top", margin: 0, fit: "shrink" };
      if (item.kind === "accent") page.addShape("rect", { ...place, fill: { color: colors.accent } });
      if (item.kind === "title") page.addText(item.text || " ", { ...type, bold: true, valign: item.bottom ? "bottom" : "top" });
      if (item.kind === "text" && item.text) page.addText(item.text, { ...type, color: colors.muted });
      if (item.kind === "bullets" && item.items.length) {
        page.addText(
          item.items.map((text) => ({ text, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 8 } })),
          type
        );
      }
      if (item.kind === "image") {
        try {
          page.addImage({ ...place, data: await asDataUrl(cropped(item.url, item.w, item.h)) });
        } catch {
          missing += 1;
        }
      }
    }
    if (slide.notes) page.addNotes(slide.notes);
  }

  await file.writeFile({ fileName: `${title.replace(/[\\/:*?"<>|]+/g, " ").trim() || "presentation"}.pptx` });
  return missing;
};
