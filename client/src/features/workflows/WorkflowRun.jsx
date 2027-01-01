import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FileOutput, Hash, Image, Layers, Megaphone, Check, ChevronDown, CircleAlert, Play, RefreshCw } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { BackLink, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { formatDate } from "../../utils/creations";
import { EditForm, StepResult } from "./StepResult";
import { editable, STEP_TONES } from "./steps";

const STEP_ICONS = { article: Layers, titles: Hash, captions: Megaphone, image: Image, export: FileOutput };

const LABELS = { article: "Article", titles: "Blog titles", captions: "Social captions", image: "Image", export: "Export" };
// A step still "running" after this was cut short, and can be started again.
const STALE_MS = 5 * 60 * 1000;

const isRunning = (step) => step.status === "running" && Date.now() - new Date(step.started_at).getTime() < STALE_MS;

// Whether the step has what it reads from.
const canRun = (steps, index) => {
  const step = steps[index];
  const earlier = steps.slice(0, index);
  if (step.type === "export") return earlier.some((item) => item.status === "done");
  return step.from === "input" || earlier.some((item) => item.id === step.from && item.status === "done");
};

const RunView = ({ id }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [run, setRun] = useState(null);
  const [error, setError] = useState("");
  const [active, setActive] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [redo, setRedo] = useState(null);
  const left = useRef(false);
  const started = useRef(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/workflows/runs/${id}`);
      setRun(data.run);
      setError("");
      return data.run;
    } catch (loadError) {
      setError(loadError.message);
      return null;
    }
  }, [id]);

  // Runs one step and returns the run as it now is, with the error if it failed.
  const runStep = useCallback(
    async (position) => {
      setActive(position);
      setEditing(null);
      let failure = null;
      try {
        await api.post(`/api/workflows/runs/${id}/steps/${position}/run`);
      } catch (stepError) {
        failure = stepError;
        toast.error(stepError.message, { id: "step-error" });
      }
      return { run: await load(), failure };
    },
    [id, load]
  );

  // Every step that hasn't finished, in order. One that fails only holds back those that need it.
  const runAll = useCallback(
    async (from) => {
      let current = from;
      for (let position = 0; current && position < current.steps.length; position += 1) {
        if (left.current) break;
        const step = current.steps[position];
        if (step.status === "done" || isRunning(step) || !canRun(current.steps, position)) continue;
        const result = await runStep(position);
        current = result.run;
        // Out of requests: the rest would fail the same way.
        if (result.failure?.response?.status === 429) break;
      }
      setActive(null);
    },
    [runStep]
  );

  useEffect(() => {
    left.current = false;
    load().then((loaded) => {
      // Arriving from "Run workflow" starts straight away, once.
      if (!loaded || !location.state?.start || started.current) return;
      started.current = true;
      navigate(location.pathname, { replace: true, state: null });
      runAll(loaded);
    });
    // Leaving the page stops the sequence after the step in progress.
    return () => {
      left.current = true;
    };
    // Only when the run changes: clearing the navigation state must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!run) {
    return (
      <Page>
        <BackLink to="/ai/workflows">All workflows</BackLink>
        {error ? <LoadError onRetry={load} message={error} /> : <RowsSkeleton />}
      </Page>
    );
  }

  const busy = active !== null;
  const one = async (position) => {
    await runStep(position);
    setActive(null);
  };

  const saveEdit = async (position, output) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/api/workflows/runs/${id}/steps/${position}`, { output });
      toast.success(data.message);
      setEditing(null);
      await load();
    } catch (editError) {
      toast.error(editError.message);
    } finally {
      setSaving(false);
    }
  };

  const done = run.steps.filter((step) => step.status === "done").length;

  return (
    <Page>
      <BackLink to={`/ai/workflows/${run.workflow_id}`}>{run.name}</BackLink>
      <PageHeader
        title={run.input}
        actions={
          done < run.steps.length && (
            <button type="button" disabled={busy} onClick={() => runAll(run)} className="btn btn-primary">
              <Play className="h-4 w-4" />
              {busy ? "Running…" : done ? "Continue" : "Run all steps"}
            </button>
          )
        }
      >
        <p role="status" className="meta mt-1">
          {done} of {run.steps.length} steps done · {formatDate(run.created_at)}
          {busy && " · Keep this page open"}
        </p>
      </PageHeader>

      <ol className="mt-6 space-y-6">
        {run.steps.map((step, index) => {
          const working = active === index || isRunning(step);
          const status = working ? "Running…" : step.status === "done" ? (step.edited ? "Done, edited" : "Done") : step.status === "failed" ? "Failed" : "Waiting";
          return (
            <li key={step.id} aria-label={`Step ${index + 1}: ${LABELS[step.type]}`} aria-busy={working} className={`panel relative space-y-4 p-4 sm:p-5 ${working ? "border-accent" : step.status === "failed" ? "border-danger" : ""}`}>
              {index > 0 && <span aria-hidden="true" className={`absolute -top-6 left-8 h-6 w-px ${run.steps[index - 1].status === "done" ? "bg-accent" : "bg-control"}`} />}
              <div className="flex flex-wrap items-center gap-3">
                <span aria-hidden="true" className={`tool-chip h-8 w-8 ${STEP_TONES[step.type]}`}>
                  {createElement(STEP_ICONS[step.type], { className: "h-4 w-4" })}
                </span>
                <div className="mr-auto">
                  <h2 className="text-sm font-semibold">
                    {index + 1}. {LABELS[step.type]}
                  </h2>
                  <p className={`mt-0.5 flex items-center gap-1.5 text-xs text-muted ${step.status === "failed" && !working ? "text-danger!" : step.status === "done" && !working ? "text-success!" : ""}`}>
                    {working ? <span className="spinner text-accent" /> : step.status === "done" ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : step.status === "failed" ? <CircleAlert aria-hidden="true" className="h-3.5 w-3.5" /> : null}
                    {status}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {step.output && editable(step.type) && editing !== index && (
                    <button type="button" disabled={busy} onClick={() => setEditing(index)} className="btn btn-secondary">
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy || working || !canRun(run.steps, index)}
                    // Running again replaces the result, so ask before losing an edit.
                    onClick={() => (step.edited ? setRedo(index) : one(index))}
                    className="btn btn-secondary"
                  >
                    {step.status === "pending" ? <Play className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
                    {step.status === "pending" ? "Run" : step.status === "failed" ? "Retry" : "Run again"}
                  </button>
                </div>
              </div>

              {step.status === "failed" && !working && <p className="text-sm text-danger">{step.error}</p>}
              {step.output &&
                (editing === index ? (
                  <EditForm type={step.type} output={step.output} busy={saving} onSave={(output) => saveEdit(index, output)} onCancel={() => setEditing(null)} />
                ) : (
                  <details open className="group border-t border-line pt-1">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                      <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
                      Result
                    </summary>
                    <StepResult key={step.finished_at} type={step.type} output={step.output} />
                  </details>
                ))}
            </li>
          );
        })}
      </ol>

      {redo !== null && (
        <ConfirmDialog danger title="Replace your edit?" confirmLabel="Run again" onConfirm={() => one(redo)} onClose={() => setRedo(null)}>
          <p>Running the step again replaces the text you changed.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

// Keyed by id, so another run starts fresh.
const WorkflowRun = () => {
  const { id } = useParams();
  return <RunView key={id} id={id} />;
};

export default WorkflowRun;
