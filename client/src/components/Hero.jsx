import { Link } from "react-router-dom";
import { ArrowRight, Copy, Download, Layers, Printer } from "lucide-react";

const titles = ["Seven habits for a better workday", "Working from home without burning out", "The quiet routine that protects focus"];

// An illustration of the Content Studio layout with example text. Not interactive.
const Preview = () => (
  <figure className="min-w-0">
    <div aria-hidden="true" className="panel overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Layers className="h-4 w-4 text-accent" />
        <span className="text-sm font-semibold">Content Studio</span>
        <span className="meta ml-auto">Saved</span>
      </div>
      <div className="grid sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="space-y-4 border-b border-line p-4 sm:border-b-0 sm:border-r">
          <div>
            <p className="meta">01 Topic</p>
            <p className="field mt-1">Remote work habits</p>
          </div>
          <div>
            <p className="meta">02 Title</p>
            <ul className="mt-1 divide-y divide-line rounded-lg border border-line">
              {titles.map((title, index) => (
                <li key={title} className={`px-3 py-2 text-xs ${index ? "text-muted" : "bg-accent-soft font-medium"}`}>
                  {title}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="min-w-0 p-4">
          <div className="flex justify-end gap-3 text-muted">
            <Copy className="h-4 w-4" />
            <Download className="h-4 w-4" />
            <Printer className="h-4 w-4" />
          </div>
          <p className="mt-2 text-lg font-semibold leading-snug tracking-tight">{titles[0]}</p>
          <p className="mt-3 text-sm font-semibold">Start at the same time</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            A fixed start gives the day an edge. Without a commute, that edge has to be made on purpose.
          </p>
          <p className="mt-3 text-sm font-semibold">Give work a place</p>
          <p className="mt-1 text-sm leading-6 text-muted">One chair and one desk are enough to tell you when you are at work.</p>
        </div>
      </div>
    </div>
    <figcaption className="meta mt-2">Content Studio, shown with example text.</figcaption>
  </figure>
);

const Hero = () => (
  <section className="border-b border-line px-4 pb-24 pt-32 sm:px-12 lg:pt-40">
    <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h1 className="text-5xl font-extralight leading-none tracking-tight sm:text-7xl">
          Write, design and <span className="font-extrabold text-accent">publish.</span>
        </h1>
        <p className="mt-8 max-w-sm text-base leading-7 text-muted">
          Zenith AI turns a topic into an article with a cover, and also makes images, cuts out backgrounds and reviews resumes.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/ai" className="btn btn-primary h-12 px-6">
            Start creating
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a href="#how" className="btn btn-secondary h-12 px-6">
            How it works
          </a>
        </div>
      </div>
      <div className="min-w-0 lg:col-span-7">
        <Preview />
      </div>
    </div>
  </section>
);

export default Hero;
