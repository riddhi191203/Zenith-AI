import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";

// Static picture of the Content Studio flow.
const steps = [
  ["Topic", "Healthy habits for remote work"],
  ["Title", "Seven habits for a better workday"],
  ["Article", "Streams in as it is written"],
  ["Cover", "Generated from your title"],
];

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="border-b border-line px-6 pb-24 pt-32 sm:px-12 lg:pt-48">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1 className="text-5xl font-extralight leading-none tracking-tight sm:text-7xl">
          Write, design
          <br />
          and <span className="font-extrabold">publish.</span>
          </h1>

          <p className="mt-8 max-w-sm text-base leading-7 text-muted">
            Articles, images, cover art and resume feedback in one workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button onClick={() => navigate("/ai")} className="btn btn-primary h-12 px-6">
              Start creating
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div aria-hidden="true" className="panel lg:col-span-5">
          <p className="border-b border-line px-6 py-4 text-sm font-semibold">Content Studio</p>
          <ol>
            {steps.map(([label, value], index) => (
              <li key={label} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 border-b border-line px-6 py-4 last:border-0">
                <span className="meta pt-1">0{index + 1}</span>
                <span>
                  <span className="block text-sm text-muted">{label}</span>
                  <span className="block text-sm font-medium">{value}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default Hero;