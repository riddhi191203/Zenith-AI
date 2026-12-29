import { useState } from "react";

const BeforeAfter = ({ before, after }) => {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-3">
      <div className="checker relative h-72 overflow-hidden rounded-lg border border-line sm:h-[26rem]">
        <img src={after} alt="Background removed" className="absolute inset-0 h-full w-full object-contain" />
        <div className="absolute inset-0 bg-canvas" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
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
        className="h-11 w-full accent-accent-solid lg:h-6"
      />
      <p className="meta flex justify-between">
        <span>Before</span>
        <span>After</span>
      </p>
    </div>
  );
};

export default BeforeAfter;
