import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import CreationItem from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { EmptyState, Page, PageHeader, SectionHeader } from "../components/Page";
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
  ["prompt", "Prompts"],
];

const Usage = ({ usage }) => (
  <table className="w-full text-left text-sm">
    <caption className="pb-2 text-left">
      <span className="block font-semibold">Generations</span>
      <span className="meta">Includes drafts and items you've deleted</span>
    </caption>
    <thead>
      <tr className="border-b border-line">
        <th scope="col" className="py-2 font-medium">
          Tool
        </th>
        <th scope="col" className="w-20 py-2 text-right font-medium">
          30 days
        </th>
        <th scope="col" className="w-20 py-2 text-right font-medium">
          All time
        </th>
      </tr>
    </thead>
    <tbody>
      {generations.map(([action, label]) => (
        <tr key={action} className="border-b border-line">
          <th scope="row" className="py-2 font-normal">
            {label}
          </th>
          <td className="py-2 text-right font-mono tabular-nums">{usage[action]?.last30Days || 0}</td>
          <td className="py-2 text-right font-mono tabular-nums">{usage[action]?.allTime || 0}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

// Starts a new draft in Content Studio with the topic already filled in.
const QuickStart = ({ name }) => {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");

  const start = (event) => {
    event.preventDefault();
    navigate("/ai/content-studio", { state: topic.trim() ? { topic: topic.trim() } : { fresh: true } });
  };

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight">What are you writing today{name ? `, ${name}` : ""}?</h2>
      <p className="mt-1 text-sm text-muted">Give a topic and get titles, an article and a cover.</p>
      <form onSubmit={start} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          aria-label="Topic for a new post"
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="For example: healthy habits for remote work"
          className="field h-12 flex-1"
        />
        <button className="btn btn-primary h-12 px-6">
          Start writing
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
};

const Tools = () => (
  <nav aria-label="Quick start" className="mt-4 flex flex-wrap gap-2">
    {AiToolsData.slice(1).map((tool) => (
      <Link key={tool.path} to={tool.path} className="btn btn-secondary">
        <tool.Icon aria-hidden="true" className="h-4 w-4" />
        {tool.title}
      </Link>
    ))}
  </nav>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [stats, projects] = await Promise.all([api.get("/api/user/stats"), api.get("/api/projects")]);
      setData({ ...stats.data, drafts: projects.data.projects.filter((p) => p.status === "draft").slice(0, 3) });
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Page width="wide">
      <PageHeader
        title="Dashboard"
        description={data ? `${data.total} saved ${data.total === 1 ? "item" : "items"} in your library.` : "Your workspace."}
      />

      <QuickStart name={user?.name?.split(" ")[0]} />
      <Tools />

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-8 lg:col-span-7 xl:col-span-8">
          {error ? (
            <LoadError onRetry={load} message={error} />
          ) : !data ? (
            <RowsSkeleton />
          ) : (
            <>
              {data.drafts.length > 0 && (
                <section>
                  <SectionHeader title="Continue writing" />
                  {data.drafts.map((draft) => (
                    <Link
                      key={draft.id}
                      to="/ai/content-studio"
                      state={{ projectId: draft.id }}
                      className="group flex items-center justify-between gap-4 border-b border-line py-3 last:border-0"
                    >
                      <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{draft.name}</span>
                      <span className="meta shrink-0">{formatDate(draft.updated_at)}</span>
                    </Link>
                  ))}
                </section>
              )}

              <section>
                <SectionHeader
                  title="Recent work"
                  action={
                    <Link to="/ai/projects" className="-mb-2 inline-flex min-h-11 items-end pb-2 text-sm font-medium text-accent">
                      All projects
                    </Link>
                  }
                />
                {data.recent.length === 0 ? (
                  <EmptyState
                    as="h3"
                    icon={Sparkles}
                    title="Nothing here yet"
                    description="Start with a topic above, or pick a tool. Your results will be listed here."
                  />
                ) : (
                  data.recent.map((item) => <CreationItem key={item.id} item={item} />)
                )}
              </section>
            </>
          )}
        </div>

        {data && (
          <aside className="min-w-0 self-start lg:col-span-5 xl:col-span-4">
            <Usage usage={data.usage} />
          </aside>
        )}
      </div>
    </Page>
  );
};

export default Dashboard;
