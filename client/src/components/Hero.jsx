import { Link } from "react-router-dom";
import { Studio } from "./Screens";
import ToolTiles from "./ToolTiles";

const Hero = () => (
  <section className="wash px-4 pt-32 sm:px-12 lg:pt-40">
    <div className="mx-auto max-w-6xl text-center">
      <h1 className="text-5xl font-semibold leading-none tracking-tight sm:text-7xl lg:text-8xl">Write, design and publish.</h1>
      <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
        AI tools for writing, images, documents, slides and brand kits, with your work kept private until you publish it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/ai" className="btn btn-primary h-12 px-6">
          Start creating
        </Link>
        <a href="#how" className="btn btn-secondary h-12 px-6">
          How it works
        </a>
      </div>
      <div className="mt-12">
        <ToolTiles />
      </div>
      <figure className="mt-12 text-left">
        <div aria-hidden="true" className="panel overflow-hidden">
          <div className="border-b border-line px-5 py-3">
            <span className="meta">Content Studio</span>
          </div>
          <Studio />
        </div>
        <figcaption className="meta mt-3">Example content.</figcaption>
      </figure>
    </div>
  </section>
);

export default Hero;
