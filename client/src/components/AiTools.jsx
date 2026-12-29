import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { AiToolsData } from "../assets/assets";

// One large tile for the main workflow, four smaller ones beside it and one full row below.
const ToolGrid = () => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {AiToolsData.map((tool, index) => (
      // Signed-out visitors are sent to sign in, then on to the tool they chose.
      <Link
        key={tool.path}
        to={tool.path}
        className={`panel group flex min-w-0 flex-col p-5 transition-colors hover:border-accent ${
          index === 0 ? "sm:col-span-2 lg:row-span-2 lg:p-8" : index === 5 ? "sm:col-span-2 lg:col-span-4" : ""
        }`}
      >
        <span className="flex items-start justify-between gap-4">
          <tool.Icon aria-hidden="true" className="h-5 w-5 text-accent" />
          <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-accent" />
        </span>
        <span className={`mt-6 block font-semibold tracking-tight ${index === 0 ? "text-2xl" : "text-base"}`}>{tool.title}</span>
        <span className="mt-2 block text-sm leading-6 text-muted">{tool.detail}</span>
      </Link>
    ))}
  </div>
);

const AiTools = () => (
  <section id="tools" aria-labelledby="tools-heading" className="scroll-mt-16 px-4 py-24 sm:px-12">
    <div className="mx-auto max-w-6xl">
      <h2 id="tools-heading" className="mb-8 text-3xl font-semibold tracking-tight">
        The tools
      </h2>
      <ToolGrid />
    </div>
  </section>
);

export default AiTools;
