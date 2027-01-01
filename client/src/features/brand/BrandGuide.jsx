import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FONTS, lockupSvg, palette, svgUrl } from "./brand";

const Block = ({ title, children }) => (
  <section style={{ breakInside: "avoid" }} className="mt-6">
    <h2 className="text-sm font-semibold uppercase">{title}</h2>
    <div className="mt-2 text-sm leading-6">{children}</div>
  </section>
);

// The browser's print dialog saves this as PDF.
const BrandGuide = ({ brand, onDone }) => {
  const ref = useRef(null);
  const colors = palette(brand.color, brand.scheme);
  const fonts = FONTS[brand.fonts];

  useEffect(() => {
    let cancelled = false;
    Promise.all([document.fonts.ready, ...[...ref.current.querySelectorAll("img")].map((image) => image.decode().catch(() => {}))]).then(() => {
      if (cancelled) return;
      const previous = document.title;
      document.title = `${brand.name} brand guide`;
      window.print();
      document.title = previous;
      onDone();
    });
    return () => {
      cancelled = true;
    };
  }, [brand.name, onDone]);

  return createPortal(
    <div ref={ref} className="print-only p-2" style={{ fontFamily: `"${fonts.body}", sans-serif`, printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
      <img src={svgUrl(lockupSvg(brand.mark, brand.name, colors))} alt={brand.name} className="h-20 max-w-full object-contain object-left" />
      <h1 className="mt-4 text-3xl font-bold" style={{ fontFamily: `"${fonts.heading}", sans-serif` }}>
        {brand.tagline}
      </h1>
      {brand.description && <Block title="About">{brand.description}</Block>}
      {brand.audience && <Block title="Audience">{brand.audience}</Block>}
      {[["Personality", brand.personality], ["Voice: do", brand.voiceDo], ["Voice: don't", brand.voiceDont]].map(([title, items]) =>
        items.some((item) => item.trim()) ? (
          <Block key={title} title={title}>
            {items.filter((item) => item.trim()).join(" · ")}
          </Block>
        ) : null
      )}
      <Block title="Colours">
        <div className="flex flex-wrap gap-3">
          {Object.entries(colors).map(([role, value]) => (
            <div key={role}>
              <div className="h-16 w-24 rounded border" style={{ background: value }} />
              <p>
                {role}
                <br />
                {value}
              </p>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Type">
        Headings: {fonts.heading}. Body: {fonts.body}.
      </Block>
      <p className="mt-8 text-xs">The name has not been checked for trademarks or domain availability.</p>
    </div>,
    document.body
  );
};

export default BrandGuide;
