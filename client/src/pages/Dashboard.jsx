import { createElement, useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Hash, Image, Layers, Megaphone, Sparkles, WandSparkles } from "lucide-react";
import { CreationCard } from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { EmptyState, Page } from "../components/Page";
import { RowsSkeleton } from "../components/Skeleton";
import ToolIndex from "../components/ToolIndex";
import { useAuth } from "../context/auth";
import api from "../lib/api";
import { formatDate } from "../utils/creations";
import RecentWork from "../features/workspace/RecentWork";

// What the box can start. `field` is the name the tool expects the text under.
const intents = [
  { key: "article", label: "Article", Icon: Layers, to: "/ai/content-studio", field: "topic", max: 300, action: "Start writing", hint: "A topic, such as healthy remote work" },
  { key: "titles", label: "Titles", Icon: Hash, to: "/ai/blog-titles", field: "topic", max: 200, action: "Get titles", hint: "A topic or keyword to title" },
  { key: "image", label: "Image", Icon: Image, to: "/ai/generate-images", field: "description", max: 1000, action: "Set up image", hint: "Describe the picture you want" },
  { key: "post", label: "Social post", Icon: Megaphone, to: "/ai/social", field: "source", max: 2000, action: "Draft posts", hint: "What is the post about?" },
  { key: "prompt", label: "Prompt", Icon: WandSparkles, to: "/ai/prompt-lab", field: "idea", max: 2000, action: "Build prompt", hint: "Your idea, in plain words" },
];

const Composer = () => {
  const navigate = useNavigate();
  const [intent, setIntent] = useState(intents[0]);
  const [text, setText] = useState("");

  const start = (event) => {
    event?.preventDefault();
    const value = text.trim();
    const state = value ? { [intent.field]: value } : intent.key === "article" ? { fresh: true } : undefined;
    navigate(intent.to, { state });
  };

  return (
    <form onSubmit={start} className="mt-5 rounded-2xl border border-control bg-surface shadow-soft focus-within:border-accent">
      <textarea
        aria-label="Topic for a new post"
        rows={2}
        maxLength={intent.max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && start(e)}
        placeholder={intent.hint}
        className="block w-full resize-none rounded-t-2xl bg-transparent px-4 pb-1 pt-4 text-base outline-none placeholder:text-muted"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 p-2">
        <div role="group" aria-label="What to make" className="flex flex-wrap gap-1">
          {intents.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={intent.key === item.key}
              onClick={() => setIntent(item)}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-hover hover:text-ink aria-pressed:bg-accent-soft aria-pressed:font-medium aria-pressed:text-accent lg:min-h-9"
            >
              {createElement(item.Icon, { "aria-hidden": true, className: "h-4 w-4" })}
              {item.label}
            </button>
          ))}
        </div>
        <button className="btn btn-primary max-sm:w-full">
          {intent.action}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
};

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const name = user?.name?.split(" ")[0];

  const load = useCallback(async () => {
    setError("");
    try {
      const [stats, history, projects] = await Promise.all([api.get("/api/user/stats"), api.get("/api/user/history"), api.get("/api/projects")]);
      setData({
        usage: stats.data.usage,
        recent: history.data.creations.slice(0, 6),
        drafts: projects.data.projects.filter((p) => p.status === "draft").slice(0, 3),
      });
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const made = Object.values(data?.usage || {}).reduce((sum, item) => sum + (item.last30Days || 0), 0);

  return (
    <Page width="wide">
      <div className="grid gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-10">
          <section className="lg:pt-2">
            <h1 className="sr-only">Dashboard</h1>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {greeting()}
              {name ? `, ${name}` : ""}
            </h2>
            <p className="mt-2 text-muted">Start with an idea, or carry on with something below.</p>
            <Composer />
          </section>

          {error ? (
            <LoadError onRetry={load} message={error} />
          ) : !data ? (
            <RowsSkeleton />
          ) : (
            <>
              <section aria-labelledby="continue">
                <div className="flex items-center justify-between gap-4">
                  <h2 id="continue" className="text-base font-semibold">Continue working</h2>
                  <Link to="/ai/projects" className="inline-flex min-h-11 items-center text-sm font-medium text-accent">
                    View all
                  </Link>
                </div>

                {data.drafts.length > 0 && (
                  <ul className="panel mb-4 divide-y divide-line">
                    {data.drafts.map((draft) => (
                      <li key={draft.id}>
                        <Link to="/ai/content-studio" state={{ projectId: draft.id }} className="group flex min-h-12 items-center gap-3 px-3 py-2">
                          <span aria-hidden="true" className="tool-chip tone-studio h-8 w-8">
                            <Layers className="h-4 w-4" />
                          </span>
                          <span className="line-clamp-1 min-w-0 flex-1 text-sm font-medium break-all group-hover:text-accent">{draft.name}</span>
                          <span className="shrink-0 text-xs text-muted">Draft · {formatDate(draft.updated_at)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                {data.recent.length === 0 ? (
                  <EmptyState
                    boxed
                    as="h3"
                    icon={Sparkles}
                    title="Nothing here yet"
                    description="Start with an idea above, or pick a tool. Your results will be listed here."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
                    {data.recent.map((item) => (
                      <CreationCard key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </section>

              <RecentWork />
            </>
          )}
        </div>

        <aside aria-label="Tools" className="min-w-0 xl:border-l xl:border-line xl:pl-8">
          <ToolIndex usage={data?.usage} />
          {data && (
            <p className="mt-6 text-xs leading-5 text-muted">
              {made} {made === 1 ? "generation" : "generations"} in the last 30 days, including ones you've since deleted.
            </p>
          )}
        </aside>
      </div>
    </Page>
  );
};

export default Dashboard;
