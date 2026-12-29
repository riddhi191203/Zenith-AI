import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";
import api from "../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import CreationItem from "../components/CreationItem";
import LoadError from "../components/LoadError";
import { RowsSkeleton } from "../components/Skeleton";
import { formatDate, typeLabels } from "../utils/creations";
import { inputClass } from "../utils/toolWorkspace";

const StudioProjects = () => {
  const [projects, setProjects] = useState(null);
  const [failed, setFailed] = useState(false);
  const [doomed, setDoomed] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/api/projects");
      setProjects(data.projects);
      setFailed(false);
    } catch (error) {
      setFailed(true);
      toast.error(error.message);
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
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <section className="mt-8">
      <h2 className="border-b border-ink pb-3 text-sm font-semibold">Content Studio</h2>
      {failed ? (
        <LoadError onRetry={load} />
      ) : !projects ? (
        <RowsSkeleton />
      ) : projects.length === 0 ? (
        <p className="py-6 text-sm text-muted">Work you start in Content Studio is saved here.</p>
      ) : (
        <ul>
          {projects.map((project) => (
            <li key={project.id} className="flex items-center gap-3 border-b border-line py-3">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium">{project.name}</p>
                <p className="meta mt-1">
                  {project.status === "complete" ? "Saved post" : "Draft"} · {formatDate(project.updated_at)}
                </p>
              </div>
              <Link to="/ai/content-studio" state={{ projectId: project.id }} className="btn btn-secondary">
                Open
              </Link>
              <button
                type="button"
                aria-label={`Delete project: ${project.name}`}
                onClick={() => setDoomed(project)}
                className="btn w-11 px-0 text-muted hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {doomed && (
        <ConfirmDialog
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

const Library = () => {
  const [filters, setFilters] = useState({ q: "", type: "", sort: "newest" });
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");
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
      } catch (error) {
        if (request !== latest.current) return;
        setStatus("failed");
        toast.error(error.message);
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
  const filtered = filters.q || filters.type;

  return (
    <section className="mt-12">
      <h2 className="text-sm font-semibold">Library</h2>
      <div className="mt-3 grid gap-2 border-b border-ink pb-3 sm:grid-cols-[minmax(0,1fr)_12rem_10rem]">
        <input
          type="search"
          aria-label="Search your work"
          maxLength={100}
          value={filters.q}
          onChange={change("q")}
          placeholder="Search"
          className={inputClass}
        />
        <select aria-label="Type" value={filters.type} onChange={change("type")} className={inputClass}>
          <option value="">All types</option>
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={filters.sort} onChange={change("sort")} className={inputClass}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {items.map((item) => (
        <CreationItem key={item.id} item={item} />
      ))}

      {status === "loading" && <RowsSkeleton />}
      {status === "failed" && <LoadError onRetry={() => load(1)} />}
      {status === "ready" && items.length === 0 && (
        <p className="py-6 text-sm text-muted">{filtered ? "Nothing matches." : "Your results will be listed here."}</p>
      )}
      {status === "ready" && hasMore && (
        <button type="button" onClick={() => load(page + 1)} className="btn btn-secondary mt-4">
          Load more
        </button>
      )}
    </section>
  );
};

const Projects = () => (
  <section className="h-full overflow-y-auto bg-canvas">
    <div className="mx-auto max-w-5xl px-6 py-8 lg:px-12 lg:py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
      <StudioProjects />
      <Library />
    </div>
  </section>
);

export default Projects;
