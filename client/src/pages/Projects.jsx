import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { FolderOpen, LayoutGrid, List, Plus, Search, Trash2 } from "lucide-react";
import api from "../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import CreationItem, { CreationCard } from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { EmptyState, Page, PageHeader, SectionHeader } from "../components/Page";
import { RowsSkeleton } from "../components/Skeleton";
import { formatDate, typeLabels } from "../utils/creations";
import { OptionGroup } from "../components/ToolWorkspace";
import { inputClass } from "../utils/toolWorkspace";
import ProjectsNav from "../features/workspace/ProjectsNav";

const PREVIEW_COUNT = 4;
const VIEW_KEY = "library-view";

const StudioProjects = () => {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState("");
  const [doomed, setDoomed] = useState(null);
  const [all, setAll] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/projects");
      setProjects(data.projects);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (project) => {
    try {
      const { data } = await api.delete(`/api/projects/${project.id}`);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      toast.success(data.message);
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <section className="mt-8">
      <SectionHeader
        title="Content Studio"
        action={
          projects?.length > PREVIEW_COUNT && (
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="cursor-pointer text-sm text-accent">
              {all ? "Show fewer" : `Show all ${projects.length}`}
            </button>
          )
        }
      />
      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !projects ? (
        <RowsSkeleton rows={2} />
      ) : projects.length === 0 ? (
        <p className="py-6 text-sm text-muted">Work you start in Content Studio is saved here.</p>
      ) : (
        <ul>
          {(all ? projects : projects.slice(0, PREVIEW_COUNT)).map((project) => (
            <li key={project.id} className="flex items-center gap-2 border-b border-line py-2">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium break-all">{project.name}</p>
                <p className="meta">
                  {project.status === "complete" ? "Saved post" : "Draft"} · {formatDate(project.updated_at)}
                </p>
              </div>
              <Link to="/ai/content-studio" state={{ projectId: project.id }} aria-label={`Open project: ${project.name}`} className="btn btn-secondary">
                Open
              </Link>
              <button
                type="button"
                aria-label={`Delete project: ${project.name}`}
                title="Delete"
                onClick={() => setDoomed(project)}
                className="btn btn-icon btn-ghost hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {doomed && (
        <ConfirmDialog
          danger
          title="Delete this project?"
          confirmLabel="Delete"
          onConfirm={() => remove(doomed)}
          onClose={() => setDoomed(null)}
        >
          <p>"{doomed.name}" will be removed for good. A post already saved from it stays in your library.</p>
        </ConfirmDialog>
      )}
    </section>
  );
};

const views = [
  ["list", "List view", List],
  ["grid", "Grid view", LayoutGrid],
];

const Library = () => {
  // The top bar's search arrives here.
  const { state } = useLocation();
  const [filters, setFilters] = useState({ q: state?.q || "", type: "", sort: "newest" });
  const [view, setView] = useState(() => (localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid"));
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [doomed, setDoomed] = useState(null);
  const latest = useRef(0);

  const load = useCallback(
    async (nextPage) => {
      const request = ++latest.current;
      setStatus("loading");
      try {
        const { data } = await api.get("/api/user/history", {
          params: { q: filters.q.trim() || undefined, type: filters.type || undefined, sort: filters.sort, page: nextPage },
        });
        // A slower reply to an older search must not overwrite a newer one.
        if (request !== latest.current) return;
        setItems((current) => (nextPage === 1 ? data.creations : [...current, ...data.creations]));
        setHasMore(data.hasMore);
        setPage(nextPage);
        setStatus("ready");
      } catch (loadError) {
        if (request !== latest.current) return;
        if (nextPage === 1) setItems([]);
        setError(loadError.message);
        setStatus("failed");
      }
    },
    [filters]
  );

  // Waits for a pause in typing.
  useEffect(() => {
    const timer = setTimeout(() => load(1), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const change = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));
  const types = [{ key: "", text: "All" }, ...Object.entries(typeLabels).map(([key, text]) => ({ key, text }))];
  const filtered = filters.q || filters.type;

  const chooseView = (next) => {
    localStorage.setItem(VIEW_KEY, next);
    setView(next);
  };

  const remove = async (item) => {
    try {
      const { data } = await api.delete(`/api/user/creations/${item.id}`);
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast.success(data.message);
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <section className="mt-12">
      <SectionHeader
        title="Library"
        action={
          <div role="group" aria-label="Layout" className="flex">
            {views.map(([key, label, icon]) => (
              <button
                key={key}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === key}
                onClick={() => chooseView(key)}
                className={`btn btn-icon ${view === key ? "bg-hover text-ink" : "btn-ghost"}`}
              >
                {createElement(icon, { className: "h-4 w-4" })}
              </button>
            ))}
          </div>
        }
      />

      <div className="mt-4">
        <OptionGroup
          label="Type"
          options={types}
          value={filters.type}
          onChange={(item) => setFilters((current) => ({ ...current, type: item.key }))}
          getKey={(item) => item.key}
        />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Search your work"
            maxLength={100}
            value={filters.q}
            onChange={change("q")}
            placeholder="Search"
            className={`${inputClass} pl-10`}
          />
        </div>
        <select aria-label="Sort" value={filters.sort} onChange={change("sort")} className={inputClass}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <div className={view === "grid" ? "mt-4 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "mt-2"}>
        {items.map((item) =>
          view === "grid" ? (
            <CreationCard key={item.id} item={item} onDelete={setDoomed} />
          ) : (
            <CreationItem key={item.id} item={item} onDelete={setDoomed} />
          )
        )}
      </div>

      {status === "loading" && <RowsSkeleton />}
      {status === "failed" && <LoadError onRetry={() => load(1)} message={error} />}
      {status === "ready" && items.length === 0 && (
        <EmptyState
          boxed
          as="h3"
          icon={FolderOpen}
          title={filtered ? "Nothing matches" : "Your library is empty"}
          description={filtered ? "Try another word or type." : "Results from every tool are listed here."}
        >
          {filtered ? (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, q: "", type: "" })}
              className="btn btn-secondary"
            >
              Clear filters
            </button>
          ) : (
            <Link to="/ai/generate-images" className="btn btn-secondary">
              Create an image
            </Link>
          )}
        </EmptyState>
      )}
      {status === "ready" && hasMore && (
        <button type="button" onClick={() => load(page + 1)} className="btn btn-secondary mt-4">
          Load more
        </button>
      )}

      {doomed && (
        <ConfirmDialog
          danger
          title="Delete this item?"
          confirmLabel="Delete"
          onConfirm={() => remove(doomed)}
          onClose={() => setDoomed(null)}
        >
          <p>"{doomed.prompt.slice(0, 120)}" will be removed for good. This can't be undone.</p>
        </ConfirmDialog>
      )}
    </section>
  );
};

const Projects = () => {
  const { key } = useLocation();

  return (
  <Page width="wide">
    <PageHeader
      title="Projects"
      description="Your drafts, and everything you've made."
      actions={
        <Link to="/ai/content-studio" state={{ fresh: true }} className="btn btn-primary">
          <Plus className="h-4 w-4" />
          New post
        </Link>
      }
    >
      <ProjectsNav />
    </PageHeader>
    <StudioProjects />
    {/* Keyed, so a new search from the top bar applies while already here. */}
    <Library key={key} />
  </Page>
  );
};

export default Projects;
