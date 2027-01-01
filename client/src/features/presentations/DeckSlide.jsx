import { HEIGHT, THEMES, WIDTH, boxes, cropped } from "./deck";

// Type scales with the slide: 1cqw is a hundredth of its width, or 7.2 points.
const size = (points) => `${points / 7.2}cqw`;

const DeckSlide = ({ slide, theme }) => {
  const colors = THEMES[theme];
  return (
    <div className="relative w-full overflow-hidden [container-type:inline-size]" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}`, background: `#${colors.background}`, color: `#${colors.text}` }}>
      {boxes(slide).map((item, index) => {
        const place = {
          left: `${(item.x / WIDTH) * 100}%`,
          top: `${(item.y / HEIGHT) * 100}%`,
          width: `${(item.w / WIDTH) * 100}%`,
          height: `${(item.h / HEIGHT) * 100}%`,
        };
        if (item.kind === "accent") return <div key={index} className="absolute" style={{ ...place, background: `#${colors.accent}` }} />;
        if (item.kind === "image") return <img key={index} src={cropped(item.url, item.w, item.h)} alt="" className="absolute object-cover" style={place} />;

        const type = { ...place, fontSize: size(item.size), textAlign: item.align || "left" };
        if (item.kind === "title") {
          return (
            <div key={index} className={`absolute flex flex-col overflow-hidden leading-tight font-semibold break-words ${item.bottom ? "justify-end" : ""}`} style={type}>
              {item.text}
            </div>
          );
        }
        if (item.kind === "text") {
          return (
            <div key={index} className="absolute overflow-hidden break-words whitespace-pre-line" style={{ ...type, color: `#${colors.muted}` }}>
              {item.text}
            </div>
          );
        }
        return (
          <ul key={index} className="absolute list-disc overflow-hidden pl-[3cqw] leading-snug break-words" style={type}>
            {item.items.map((bullet, i) => (
              <li key={i} className="mb-[1cqw]">
                {bullet}
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
};

export default DeckSlide;
