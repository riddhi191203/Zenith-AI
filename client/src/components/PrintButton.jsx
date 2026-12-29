import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import PostView from "./PostView";

// The browser's print dialog saves as PDF, so no PDF library is needed.
const PrintButton = ({ title, article, cover }) => {
  const [printing, setPrinting] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!printing) return undefined;
    let cancelled = false;
    const images = [...ref.current.querySelectorAll("img")];

    Promise.all(images.map((image) => image.decode().catch(() => {}))).then(() => {
      if (cancelled) return;
      const previous = document.title;
      // Becomes the suggested file name.
      document.title = title || previous;
      window.print();
      document.title = previous;
      setPrinting(false);
    });

    return () => {
      cancelled = true;
    };
  }, [printing, title]);

  return (
    <>
      <button type="button" onClick={() => setPrinting(true)} className="btn btn-secondary">
        <Printer className="h-4 w-4" /> PDF
      </button>
      {printing &&
        createPortal(
          <div ref={ref} className="print-only">
            <PostView title={title} cover={cover} article={article} />
          </div>,
          document.body
        )}
    </>
  );
};

export default PrintButton;
