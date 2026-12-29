import { useState } from "react";

// Checkerboard behind the cut-out, so transparency is visible.
const checker = {
  backgroundImage: "repeating-conic-gradient(var(--color-line) 0 25%, var(--color-surface) 0 50%)",
  backgroundSize: "16px 16px",
};

const BeforeAfter = ({ before, after }) => {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative h-[26rem] overflow-hidden rounded-lg border border-line" style={checker}>
        <img src={after} alt="Background removed" className="absolute inset-0 h-full w-full object-contain" />
        <div className="absolute inset-0 bg-surface" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
          <img src={before} alt="Original" className="h-full w-full object-contain" />
        </div>
        <div className="absolute inset-y-0 w-0.5 bg-accent" style={{ left: `${position}%` }} />
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={position}
        aria-label="Compare before and after"
        onChange={(e) => setPosition(Number(e.target.value))}
        className="w-full accent-accent"
      />
      <p className="meta flex justify-between">
        <span>Before</span>
        <span>After</span>
      </p>
    </div>
  );
};

export default BeforeAfter;
