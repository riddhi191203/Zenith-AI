import { createElement } from "react";
import { Link } from "react-router-dom";
import { Studio } from "./Screens";
import { navItems } from "../utils/navigation";

const shown = ["/ai", "/ai/content-studio", "/ai/social", "/ai/generate-images", "/ai/presentations", "/ai/documents", "/ai/workflows", "/ai/projects"];

const Hero = () => (
  <section className="px-4 pt-28 sm:px-12 lg:pt-36">
    <div className="mx-auto max-w-6xl">
      <h1 className="max-w-4xl text-[clamp(2.5rem,7vw,5rem)] font-semibold leading-[1.02]">
        One workspace for everything you make with AI.
      </h1>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <p className="max-w-xl text-base leading-7 text-muted sm:text-lg">
          Write articles and posts, design images, slides and brand kits, question your documents, and chain the steps into workflows. Your work stays private until you publish it.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/ai" className="btn btn-primary h-12 px-6">
            Start creating
          </Link>
          <a href="#tools" className="btn btn-secondary h-12 px-6">
            See the tools
          </a>
        </div>
      </div>

      <figure className="mt-12">
        <div aria-hidden="true" inert className="overflow-hidden rounded-2xl border border-line bg-surface shadow-float">
          <div className="flex h-12 items-center justify-between gap-4 border-b border-line px-4 text-sm">
            <span className="text-muted">
              Create / <span className="font-medium text-ink">Content Studio</span>
            </span>
            <span className="kbd">Ctrl K</span>
          </div>
          <div className="grid md:grid-cols-[13rem_minmax(0,1fr)]">
            <ul className="hidden space-y-1 border-r border-line p-3 md:block">
              {navItems
                .filter(({ to }) => shown.includes(to))
                .map(({ to, label, Icon }) => (
                  <li
                    key={to}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${to === "/ai/content-studio" ? "bg-accent-soft font-medium [&>svg]:text-accent" : "text-muted"}`}
                  >
                    {createElement(Icon, { className: "h-4 w-4 shrink-0" })}
                    {label}
                  </li>
                ))}
            </ul>
            <Studio />
          </div>
        </div>
        <figcaption className="meta mt-3">Example content.</figcaption>
      </figure>
    </div>
  </section>
);

export default Hero;
