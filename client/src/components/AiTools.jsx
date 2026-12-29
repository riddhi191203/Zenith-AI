import { AiToolsData } from "../assets/assets";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";

const AiTools = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div id="tools" className="scroll-mt-16 px-6 py-24 sm:px-12">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12">
        <h2 className="text-3xl font-semibold tracking-tight lg:col-span-4">The tools</h2>

        <div className="border-t border-ink lg:col-span-8">
          {AiToolsData.map((tool, index) => (
            <Link
              key={index}
              to={isAuthenticated ? tool.path : "/login"}
              className="group grid cursor-pointer grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-4 border-b border-line py-6"
            >
              <span className="meta">0{index + 1}</span>
              <div>
                <h3 className="text-xl font-medium tracking-tight group-hover:text-accent">{tool.title}</h3>
                <p className="mt-1 text-sm text-muted">{tool.description}</p>
              </div>
              <tool.Icon className="h-4 w-4 text-muted" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AiTools;
