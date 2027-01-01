import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Download, Megaphone, Plus, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { inputClass } from "../../utils/toolWorkspace";
import SocialNav from "./SocialNav";
import { PLATFORMS, filterDrafts, formatWhen, newKey, toCsv, toMarkdown } from "./social";
import { useDrafts } from "./useDrafts";

const download = (name, type, text) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
};

const SocialDrafts = () => {
  const { drafts, error, load } = useDrafts();
  const [params, setParams] = useSearchParams();
  const [doomed, setDoomed] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const filters = Object.fromEntries(["q", "platform", "campaign", "when"].map((name) => [name, params.get(name) || ""]));
  const setFilter = (name, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };
  const shown = filterDrafts(drafts || [], filters);
  const campaigns = [...new Set((drafts || []).map((draft) => draft.campaign).filter(Boolean))].sort();

  const blank = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/api/social/drafts", { key: newKey(), platform: filters.platform || "Instagram" });
      navigate(`/ai/social/drafts/${data.id}`);
    } catch (blankError) {
      toast.error(blankError.message);
      setBusy(false);
    }
  };

  const remove = async (draft) => {
    try {
      const { data } = await api.delete(`/api/social/drafts/${draft.id}`);
      toast.success(data.message);
      await load();
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  const selects = [
    ["platform", "Platform", [["", "All platforms"], ...PLATFORMS.map((item) => [item, item])]],
    ["campaign", "Campaign", [["", "All campaigns"], ...campaigns.map((item) => [item, item])]],
    ["when", "Planned", [["", "Any date"], ["planned", "Planned"], ["unplanned", "Not planned"]]],
  ];

  return (
    <Page>
      <PageHeader
        title="Drafts"
        description="Your social posts."
        actions={
          <button type="button" disabled={busy} onClick={blank} className="btn btn-primary">
            <Plus className="h-4 w-4" />
            New draft
          </button>
        }
      >
        <SocialNav />
      </PageHeader>

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !drafts ? (
        <RowsSkeleton />
      ) : drafts.length === 0 ? (
        <EmptyState boxed icon={Megaphone} title="No drafts yet" description="Save a post from Create, or start a blank one.">
          <Link to="/ai/social" className="btn btn-secondary">
            Write posts
          </Link>
        </EmptyState>
      ) : (
        <>
          <div role="search" aria-label="Filter drafts" className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <input type="search" aria-label="Search drafts" placeholder="Search drafts" value={filters.q} onChange={(e) => setFilter("q", e.target.value)} className={inputClass} />
            {selects.map(([name, label, options]) => (
              <select key={name} aria-label={label} value={filters[name]} onChange={(e) => setFilter(name, e.target.value)} className={inputClass}>
                {options.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p role="status" className="meta mr-auto">
              {shown.length} of {drafts.length} {drafts.length === 1 ? "draft" : "drafts"}
            </p>
            <button type="button" disabled={!shown.length} onClick={() => download("social-drafts.csv", "text/csv", toCsv(shown))} className="btn btn-secondary">
              <Download className="h-4 w-4" /> CSV
            </button>
            <button type="button" disabled={!shown.length} onClick={() => download("social-drafts.md", "text/markdown", toMarkdown(shown))} className="btn btn-secondary">
              <Download className="h-4 w-4" /> Markdown
            </button>
          </div>

          {shown.length === 0 ? (
            <p className="py-8 text-sm text-muted">No draft matches these filters.</p>
          ) : (
            <ul className="mt-4 border-t border-line">
              {shown.map((draft) => (
                <li key={draft.id} className="flex items-center gap-2 border-b border-line py-3">
                  <Link to={`/ai/social/drafts/${draft.id}`} className="group min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-medium break-words group-hover:text-accent">{draft.body || "Empty draft"}</span>
                    <span className="meta block">
                      {[draft.platform, draft.campaign, draft.scheduled_at ? formatWhen(draft.scheduled_at) : "Not planned"].filter(Boolean).join(" · ")}
                    </span>
                  </Link>
                  <button type="button" aria-label={`Delete draft: ${draft.body.slice(0, 40) || "Empty draft"}`} title="Delete" onClick={() => setDoomed(draft)} className="btn btn-icon btn-ghost hover:text-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {doomed && (
        <ConfirmDialog danger title="Delete this draft?" confirmLabel="Delete" onConfirm={() => remove(doomed)} onClose={() => setDoomed(null)}>
          <p className="line-clamp-3 break-words">{doomed.body || "Empty draft"}</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default SocialDrafts;
