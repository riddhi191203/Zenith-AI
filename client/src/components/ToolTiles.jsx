import { Link } from "react-router-dom";
import { AiToolsData, NewerToolsData } from "../assets/assets";

// The key each tool's generations are counted under.
const counted = {
  "/ai/content-studio": "article",
  "/ai/blog-titles": "blog-title",
  "/ai/generate-images": "image",
  "/ai/remove-background": "background-removal",
  "/ai/review-resume": "resume-review",
  "/ai/prompt-lab": "prompt",
};

// The six tiles, then the newer tools as a compact list. `usage` adds the user's counts.
const ToolTiles = ({ usage }) => (
  <>
    <nav aria-label="Tools" className="grid grid-cols-2 gap-3 text-left sm:grid-cols-3 xl:grid-cols-6">
      {AiToolsData.map((tool) => (
        <Link key={tool.path} to={tool.path} className="panel flex min-w-0 flex-col p-4 transition-colors hover:border-accent">
          <span className={`flex h-10 w-10 items-center justify-center rounded-lg text-white ${tool.color}`}>
            <tool.Icon aria-hidden="true" className="h-5 w-5" />
          </span>
          <span className="mt-4 text-base font-semibold leading-tight">{tool.title}</span>
          <span className="mt-1 text-sm leading-5 text-muted">{tool.short}</span>
          {usage && (
            <span className="meta mt-auto block pt-4">
              {usage[counted[tool.path]]?.allTime || 0} made
              <span className="block">{usage[counted[tool.path]]?.last30Days || 0} in 30 days</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
    <nav aria-label="More tools" className="mt-3 flex flex-wrap justify-center gap-2">
      {NewerToolsData.map((tool) => (
        <Link key={tool.path} to={tool.path} title={tool.short} className="btn btn-secondary justify-start">
          <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-md text-white ${tool.color}`}>
            <tool.Icon className="h-4 w-4" />
          </span>
          {tool.title}
        </Link>
      ))}
    </nav>
  </>
);

export default ToolTiles;
