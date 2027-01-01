import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import DeckSlide from "./DeckSlide";

// The browser's print dialog saves as PDF: one slide to a page.
const PrintDeck = ({ deck, onDone }) => {
  const ref = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([...ref.current.querySelectorAll("img")].map((image) => image.decode().catch(() => {}))).then(() => {
      if (cancelled) return;
      const previous = document.title;
      // Becomes the suggested file name.
      document.title = deck.title || previous;
      window.print();
      document.title = previous;
      onDone();
    });
    return () => {
      cancelled = true;
    };
  }, [deck.title, onDone]);

  return createPortal(
    <div ref={ref} className="print-only">
      <style>{"@page { size: 10in 5.625in; margin: 0 } body { margin: 0 }"}</style>
      {deck.slides.map((slide) => (
        <div key={slide.id} style={{ width: "10in", height: "5.62in", overflow: "hidden", breakAfter: "page", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
          <DeckSlide slide={slide} theme={deck.theme} />
        </div>
      ))}
    </div>,
    document.body
  );
};

export default PrintDeck;
