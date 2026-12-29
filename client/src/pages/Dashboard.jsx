import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import CreationItem from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { RowsSkeleton } from "../components/Skeleton";
import { AiToolsData } from "../assets/assets";
import { useAuth } from "../context/auth";
import api from "../lib/api";
import { formatDate } from "../utils/creations";

const generations = [
  ["article", "Articles"],
  ["blog-title", "Title sets"],
  ["image", "Images"],
  ["background-removal", "Backgrounds removed"],
  ["resume-review", "Resume reviews"],
];

const Usage = ({ usage }) => (
  <table className="mt-12 w-full text-left text-sm">
    <caption className="pb-3 text-left">
      <span className="block font-semibold">Generations</span>
      <span className="meta">Includes drafts and items you've deleted</span>
    </caption>
    <thead>
      <tr className="border-b border-ink">
        <th scope="col" className="py-2 font-medium">
          Tool
        </th>
        <th scope="col" className="w-28 py-2 text-right font-medium">
          30 days
        </th>
        <th scope="col" className="w-28 py-2 text-right font-medium">
          All time
        </th>
      </tr>
    </thead>
    <tbody>
      {generations.map(([action, label]) => (
        <tr key={action} className="border-b border-line">
          <th scope="row" className="py-3 font-normal">
            {label}
          </th>
          <td className="py-3 text-right font-mono tabular-nums">{usage[action]?.last30Days || 0}</td>
          <td className="py-3 text-right font-mono tabular-nums">{usage[action]?.allTime || 0}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [stats, projects] = await Promise.all([api.get("/api/user/stats"), api.get("/api/projects")]);
      setData({ ...stats.data, drafts: projects.data.projects.filter((p) => p.status === "draft").slice(0, 3) });
    } catch (error) {
      setFailed(true);
      toast.error(error.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // What is saved in the account right now.
  const metrics = [
    ["Saved items", data?.total],
    ["Posts", data && (data.counts.post || 0)],
    ["Articles", data && (data.counts.article || 0)],
    ["Images", data && (data.counts.image || 0)],
    ["Resume reviews", data && (data.counts["resume-review"] || 0)],
  ];

  return (
    <section className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-5xl px-6 py-8 lg:px-12 lg:py-12">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
            <p className="mt-2 text-sm text-muted">Hello, {user?.name?.split(" ")[0]}.</p>
          </div>
          <Link to="/ai/content-studio" className="btn btn-primary">
            New post
            <ArrowRight className="h-4 w-4" />
          </Link>
        </header>

        <nav aria-label="Quick start" className="mt-8 flex flex-wrap gap-2">
          {AiToolsData.map((tool) => (
            <Link key={tool.path} to={tool.path} className="btn btn-secondary">
              <tool.Icon className="h-4 w-4 text-muted" />
              {tool.title}
            </Link>
          ))}
        </nav>

        <dl className="mt-8 grid grid-cols-2 border-y border-line sm:grid-cols-5">
          {metrics.map(([label, value]) => (
            <div key={label} className="py-6">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-2 font-mono text-3xl tabular-nums">{value ?? "–"}</dd>
            </div>
          ))}
        </dl>

        {failed ? (
          <LoadError onRetry={load} />
        ) : !data ? (
          <RowsSkeleton />
        ) : (
          <>
            {data.drafts.length > 0 && (
              <>
                <h2 className="mt-12 border-b border-ink pb-3 text-sm font-semibold">Continue writing</h2>
                {data.drafts.map((draft) => (
                  <Link
                    key={draft.id}
                    to="/ai/content-studio"
                    state={{ projectId: draft.id }}
                    className="flex items-center justify-between gap-4 border-b border-line py-4 hover:text-accent"
                  >
                    <span className="line-clamp-2 text-sm font-medium">{draft.name}</span>
                    <span className="meta">{formatDate(draft.updated_at)}</span>
                  </Link>
                ))}
              </>
            )}

            <div className="mt-12 flex items-end justify-between gap-4 border-b border-ink pb-3">
              <h2 className="text-sm font-semibold">Recent work</h2>
              <Link to="/ai/projects" className="text-sm text-accent">
                All projects
              </Link>
            </div>

            {data.recent.length === 0 ? (
              <div className="py-12">
                <h3 className="text-base font-semibold">Nothing here yet</h3>
                <p className="mt-2 text-sm text-muted">Your results will be listed here.</p>
              </div>
            ) : (
              data.recent.map((item) => <CreationItem key={item.id} item={item} />)
            )}

            <Usage usage={data.usage} />
          </>
        )}
      </div>
    </section>
  );
};

export default Dashboard;
