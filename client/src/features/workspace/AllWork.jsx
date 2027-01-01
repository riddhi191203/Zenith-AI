import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { formatDate } from "../../utils/creations";
import { inputClass } from "../../utils/toolWorkspace";
import ProjectsNav from "./ProjectsNav";
import { WORK, linkTo } from "./work";
import { newKey } from "../../utils/newKey";


const AllWork = () => {
  const [params, setParams] = useSearchParams();
  const [folders, setFolders] = useState([]);
  const [items, setItems] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState(null);
  const [doomed, setDoomed] = useState(null);
  const latest = useRef(0);
  const key = useRef({});

  const q = params.get("q") || "";
  const type = params.get("type") || "";
  const folder = params.get("folder") || "";
  const sort = params.get("sort") || "newest";
  const setFilter = (filter, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(filter, value);
    else next.delete(filter);
    setParams(next, { replace: true });
  };

  const load = useCallback(
    async (nextPage) => {
      const request = ++latest.current;
      setError("");
      try {
        const [work, list] = await Promise.all([
          api.get("/api/workspace/items", { params: { q: q.trim() || undefined, type: type || undefined, folder: folder || undefined, sort, page: nextPage } }),
          api.get("/api/workspace/folders"),
        ]);
        // A slower reply to an older search must not overwrite a newer one.
        if (request !== latest.current) return;
        setItems((current) => (nextPage === 1 ? work.data.items : [...(current || []), ...work.data.items]));
        setHasMore(work.data.hasMore);
        setFolders(list.data.folders);
        setPage(nextPage);
      } catch (loadError) {
        if (request === latest.current) setError(loadError.message);
      }
    },
    [q, type, folder, sort]
  );

  // Waits for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => load(1), q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  const act = async (task) => {
    setBusy(true);
    try {
      const { data } = await task();
      toast.success(data.message);
      await load(1);
      return data;
    } catch (actError) {
      toast.error(actError.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const create = async (event) => {
    event.preventDefault();
    // The same name keeps its key, so a double press makes one project.
    if (key.current.name !== name) key.current = { name, key: newKey("f") };
    const made = await act(() => api.post("/api/workspace/folders", { name, key: key.current.key }));
    if (!made) return;
    setName("");
    key.current = {};
  };

  const chosen = folders.find((item) => String(item.id) === folder);
  const views = [["", "Everything"], ["none", "Not in a project"], ...folders.map((item) => [String(item.id), `${item.name} (${item.count})`])];
  const filtered = q || type || folder;

  return (
    <Page width="wide">
      <PageHeader title="Projects" description="Everything you've made, grouped your way.">
        <ProjectsNav />
      </PageHeader>

      <div className="mt-6 space-y-3">
        <div role="group" aria-label="Project" className="flex flex-wrap gap-2">
          {views.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={folder === value} onClick={() => setFilter("folder", value)} className={`btn max-w-full ${folder === value ? "btn-primary" : "btn-secondary"}`}>
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={create} className="flex min-w-0 flex-1 basis-72 gap-2">
            <input required maxLength={60} aria-label="New project name" placeholder="New project name" value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} min-w-0 flex-1`} />
            <button disabled={busy} className="btn btn-secondary">
              <Plus className="h-4 w-4" /> Create
            </button>
          </form>
          {chosen && (
            <>
              <button type="button" onClick={() => setRenaming({ id: chosen.id, name: chosen.name })} className="btn btn-ghost">
                <Pencil className="h-4 w-4" /> Rename
              </button>
              <button type="button" onClick={() => setDoomed(chosen)} className="btn btn-ghost hover:text-danger">
                <Trash2 className="h-4 w-4" /> Delete project
              </button>
            </>
          )}
        </div>
      </div>

      <div role="search" aria-label="Filter your work" className="mt-6 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <input type="search" aria-label="Search all work" maxLength={100} placeholder="Search titles" value={q} onChange={(e) => setFilter("q", e.target.value)} className={inputClass} />
        <select aria-label="Type" value={type} onChange={(e) => setFilter("type", e.target.value)} className={inputClass}>
          <option value="">All types</option>
          {Object.entries(WORK).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setFilter("sort", e.target.value === "newest" ? "" : e.target.value)} className={inputClass}>
          <option value="newest">Recently updated</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name</option>
        </select>
      </div>

      {error ? (
        <LoadError onRetry={() => load(1)} message={error} />
      ) : !items ? (
        <RowsSkeleton />
      ) : items.length === 0 ? (
        <EmptyState boxed icon={FolderOpen} title={filtered ? "Nothing matches" : "Nothing here yet"} description={filtered ? "Try another project, type or word." : "Things you make in any tool are listed here."} />
      ) : (
        <ul className="panel mt-4 divide-y divide-line">
          {items.map((item) => (
            <li key={`${item.type}-${item.id}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <span aria-hidden="true" className={`tool-chip h-9 w-9 ${WORK[item.type].tone}`}>
                {createElement(WORK[item.type].Icon, { className: "h-4 w-4" })}
              </span>
              <Link {...linkTo(item)} className="group min-w-0 flex-1 basis-60">
                <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.title || "Untitled"}</span>
                <span className="meta block">
                  {WORK[item.type].label} · {formatDate(item.updated_at)}
                </span>
              </Link>
              <select
                aria-label={`Project for ${(item.title || "Untitled").slice(0, 60)}`}
                value={item.folder_id ?? ""}
                disabled={busy || folders.length === 0}
                onChange={(e) => act(() => api.put("/api/workspace/items/folder", { type: item.type, id: item.id, folderId: e.target.value ? Number(e.target.value) : null }))}
                className={`${inputClass} w-full sm:w-48`}
              >
                <option value="">No project</option>
                {folders.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      )}
      {!error && hasMore && (
        <button type="button" onClick={() => load(page + 1)} className="btn btn-secondary mt-4">
          Load more
        </button>
      )}

      {renaming && (
        <ConfirmDialog
          title="Rename this project"
          confirmLabel="Save"
          onConfirm={() => renaming.name.trim() && act(() => api.patch(`/api/workspace/folders/${renaming.id}`, { name: renaming.name }))}
          onClose={() => setRenaming(null)}
        >
          <input aria-label="Project name" maxLength={60} value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} className={`${inputClass} w-full`} />
        </ConfirmDialog>
      )}
      {doomed && (
        <ConfirmDialog
          danger
          title="Delete this project?"
          confirmLabel="Delete"
          onConfirm={() => {
            setFilter("folder", "");
            act(() => api.delete(`/api/workspace/folders/${doomed.id}`));
          }}
          onClose={() => setDoomed(null)}
        >
          <p className="break-words">Only the project "{doomed.name}" is removed. Everything in it stays.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default AllWork;
