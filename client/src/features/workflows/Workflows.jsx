import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Copy, Plus, Trash2, Workflow } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { formatDate } from "../../utils/creations";

const Workflows = () => {
  const [workflows, setWorkflows] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [doomed, setDoomed] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/workflows");
      setWorkflows(data.workflows);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (task) => {
    setBusy(true);
    try {
      const { data } = await task();
      toast.success(data.message);
      await load();
    } catch (actError) {
      toast.error(actError.message);
    } finally {
      setBusy(false);
    }
  };

  const useExample = () => navigate("/ai/workflows/new", { state: { example: true } });

  return (
    <Page>
      <PageHeader
        title="Workflows"
        description="Chain steps once, then run them on any topic."
        actions={
          <Link to="/ai/workflows/new" className="btn btn-primary">
            <Plus className="h-4 w-4" />
            New workflow
          </Link>
        }
      />

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !workflows ? (
        <RowsSkeleton />
      ) : workflows.length === 0 ? (
        <EmptyState
          boxed
          icon={Workflow}
          title="No workflows yet"
          description="A workflow can turn one topic into an article, titles, captions and an image."
        >
          <button type="button" onClick={useExample} className="btn btn-secondary">
            Start from the example
          </button>
        </EmptyState>
      ) : (
        <ul className="panel mt-6 divide-y divide-line">
          {workflows.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-3 pl-3 pr-2">
              <span aria-hidden="true" className="tool-chip tone-workflows h-10 w-10">
                <Workflow className="h-4 w-4" />
              </span>
              <Link to={`/ai/workflows/${item.id}`} className="group min-w-0 flex-1 basis-60">
                <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.name}</span>
                <span className="meta block">
                  {item.steps.length} {item.steps.length === 1 ? "step" : "steps"} · {item.runs} {item.runs === 1 ? "run" : "runs"} · {formatDate(item.updated_at)}
                </span>
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => act(() => api.post(`/api/workflows/${item.id}/duplicate`))}
                className="btn btn-secondary"
              >
                <Copy className="h-4 w-4" /> Duplicate
              </button>
              <button
                type="button"
                disabled={busy}
                aria-label={`Delete workflow: ${item.name}`}
                title="Delete"
                onClick={() => setDoomed(item)}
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
          title="Delete this workflow?"
          confirmLabel="Delete"
          onConfirm={() => act(() => api.delete(`/api/workflows/${doomed.id}`))}
          onClose={() => setDoomed(null)}
        >
          <p>"{doomed.name}" and its run history will be removed. Images already in your library stay there.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default Workflows;
