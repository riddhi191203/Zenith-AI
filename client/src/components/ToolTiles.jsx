import { Link } from "react-router-dom";
import { AiToolsData } from "../assets/assets";

// The key each tool's generations are counted under.
const counted = {
  "/ai/content-studio": "article",
  "/ai/blog-titles": "blog-title",
  "/ai/generate-images": "image",
  "/ai/remove-background": "background-removal",
  "/ai/review-resume": "resume-review",
  "/ai/prompt-lab": "prompt",
};

// All six tools, equal in weight, each with its own colour chip. `usage` adds the user's counts.
const ToolTiles = ({ usage }) => (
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
);

export default ToolTiles;
