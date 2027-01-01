import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import CreationItem, { CreationCard } from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { EmptyState, Page, SectionHeader } from "../components/Page";
import ToolTiles from "../components/ToolTiles";
import { RowsSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/auth";
import api from "../lib/api";
import { formatDate } from "../utils/creations";
import RecentWork from "../features/workspace/RecentWork";

// Starts a new draft in Content Studio with the topic already filled in.
const QuickStart = ({ name }) => {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");

  const start = (event) => {
    event.preventDefault();
    navigate("/ai/content-studio", { state: topic.trim() ? { topic: topic.trim() } : { fresh: true } });
  };

  return (
    <header className="text-center lg:pt-4">
      <h1 className="sr-only">Dashboard</h1>
      <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">What would you like to make{name ? `, ${name}` : ""}?</h2>
      <form onSubmit={start} className="panel mx-auto mt-6 flex max-w-2xl flex-col gap-2 p-2 sm:flex-row">
        <input
          aria-label="Topic for a new post"
          maxLength={300}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Start with a topic, such as healthy remote work"
          className="field h-12 flex-1 border-transparent"
        />
        <button className="btn btn-primary h-12 px-6">
          Start writing
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </header>
  );
};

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
      <QuickStart name={user?.name?.split(" ")[0]} />
      <div className="mt-8">
        <ToolTiles usage={data?.usage} />
        {data && <p className="meta mt-3 text-center">Counts include drafts and items you've deleted.</p>}
      </div>

      <div className="mt-12 space-y-8">
        {error ? (
          <LoadError onRetry={load} message={error} />
        ) : !data ? (
          <RowsSkeleton />
        ) : (
          <>
            <section>
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-2xl font-semibold tracking-tight">Pick up where you left off</h2>
                <Link to="/ai/projects" className="inline-flex min-h-11 items-center text-sm font-medium text-accent">
                  View all
                </Link>
              </div>
              {data.recent.length === 0 ? (
                <EmptyState
                  boxed
                  as="h3"
                  icon={Sparkles}
                  title="Nothing here yet"
                  description="Start with a topic above, or pick a tool. Your results will be listed here."
                />
              ) : (
                <div className="mt-2 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4">
                  {data.recent.slice(0, 4).map((item) => (
                    <CreationCard key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>

            <RecentWork />

            {/* Side by side when both exist; either one alone takes the whole row. */}
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
              {data.drafts.length > 0 && (
                <section className="panel min-w-0 flex-1 p-4">
                  <SectionHeader title="Continue writing" />
                  {data.drafts.map((draft) => (
                    <Link
                      key={draft.id}
                      to="/ai/content-studio"
                      state={{ projectId: draft.id }}
                      className="group flex min-h-11 items-center justify-between gap-4 border-b border-line py-3 last:border-0"
                    >
                      <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{draft.name}</span>
                      <span className="meta shrink-0">{formatDate(draft.updated_at)}</span>
                    </Link>
                  ))}
                </section>
              )}

              {data.recent.length > 4 && (
                <section className="panel min-w-0 flex-[2] p-4 [&>:last-child]:border-0">
                  <SectionHeader title="Activity history" />
                  {data.recent.slice(4).map((item) => (
                    <CreationItem key={item.id} item={item} />
                  ))}
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </Page>
  );
};

export default Dashboard;
