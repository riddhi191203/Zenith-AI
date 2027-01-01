import { createElement } from "react";
import { Link } from "react-router-dom";
import { AllToolsData } from "../assets/assets";
import { navGroups } from "../utils/navigation";

// The key each tool's generations are counted under.
const counted = {
  "/ai/content-studio": "article",
  "/ai/blog-titles": "blog-title",
  "/ai/generate-images": "image",
  "/ai/remove-background": "background-removal",
  "/ai/review-resume": "resume-review",
  "/ai/prompt-lab": "prompt",
};

// Every tool, grouped as the sidebar groups them, with what each one does.
const groups = navGroups
  .map(({ group, items }) => [group, items.map((item) => AllToolsData.find((tool) => tool.path === item.to)).filter(Boolean)])
  .filter(([, tools]) => tools.length);

const ToolIndex = ({ usage }) => (
  <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-1">
    {groups.map(([group, tools]) => (
      <nav key={group} aria-label={`${group} tools`}>
        <h2 className="mb-1 text-sm font-semibold">{group}</h2>
        {tools.map((tool) => {
          const used = usage?.[counted[tool.path]];
          return (
          <Link key={tool.path} to={tool.path} className="group -mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-hover">
            <span aria-hidden="true" className={`tool-chip h-8 w-8 ${tool.color}`}>
              {createElement(tool.Icon, { className: "h-4 w-4" })}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{tool.title}</span>
              <span className="block truncate text-xs text-muted">{tool.short}</span>
            </span>
            {used?.allTime > 0 && (
              <span className="meta shrink-0" title={`${used.allTime} made, ${used.last30Days || 0} in 30 days`}>
                {used.allTime}
                <span className="sr-only"> made {used.last30Days || 0} in 30 days</span>
              </span>
            )}
          </Link>
          );
        })}
      </nav>
    ))}
  </div>
);

export default ToolIndex;
