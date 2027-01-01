import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FileOutput, Hash, Image, Layers, Megaphone, ArrowDown, ArrowUp, Play, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { BackLink, Page, SectionHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field } from "../../components/ToolWorkspace";
import { formatDate } from "../../utils/creations";
import { inputClass } from "../../utils/toolWorkspace";
import { STEP_FIELDS, exampleWorkflow, newId, sourcesFor, STEP_TONES } from "./steps";

const STEP_ICONS = { article: Layers, titles: Hash, captions: Megaphone, image: Image, export: FileOutput };

const MAX_STEPS = 8;

const Setting = ({ field, value, onChange }) => (
  <Field label={field.label}>
    {field.text ? (
      <input maxLength={100} value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    ) : (
      <select
        value={value ?? field.fallback ?? ""}
        onChange={(e) => onChange(field.number ? Number(e.target.value) : e.target.value)}
        className={inputClass}
      >
        {field.options.map(([option, label]) => (
          <option key={option} value={option}>
            {label}
          </option>
        ))}
      </select>
    )}
  </Field>
);

const Editor = ({ id }) => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [draft, setDraft] = useState(() => (id ? null : state?.example ? exampleWorkflow() : { name: "", steps: [] }));
  const [saved, setSaved] = useState("");
  const [types, setTypes] = useState(null);
  const [runs, setRuns] = useState([]);
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [doomed, setDoomed] = useState(null);
  // One key per topic, so a double click starts one run.
  const runKey = useRef({});

  const load = useCallback(async () => {
    setError("");
    try {
      const [meta, workflow, history] = await Promise.all([
        api.get("/api/workflows/step-types"),
        id ? api.get(`/api/workflows/${id}`) : null,
        id ? api.get(`/api/workflows/${id}/runs`) : null,
      ]);
      setTypes(meta.data.types);
      if (!workflow) return;
      const { name, steps } = workflow.data.workflow;
      setDraft({ name, steps });
      setSaved(JSON.stringify({ name, steps }));
      setRuns(history.data.runs);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error || !types || !draft) {
    return (
      <Page>
        <BackLink to="/ai/workflows">All workflows</BackLink>
        {error ? <LoadError onRetry={load} message={error} /> : <RowsSkeleton />}
      </Page>
    );
  }

  const { steps } = draft;
  const dirty = JSON.stringify(draft) !== saved;
  const setSteps = (next) => setDraft({ ...draft, steps: next });
  const setStep = (index, changes) => setSteps(steps.map((step, i) => (i === index ? { ...step, ...changes } : step)));
  const broken = steps.some((step, i) => step.type !== "export" && !sourcesFor(steps, i, types).some(([value]) => value === step.from));
  const ready = draft.name.trim() && steps.length > 0 && !broken;

  const addStep = (type) => {
    const step = { id: newId(), type, from: null, config: {} };
    // Export stays last.
    const end = steps.at(-1)?.type === "export" ? steps.length - 1 : steps.length;
    const next = [...steps.slice(0, end), step, ...steps.slice(end)];
    // Reads the most recent step it can, otherwise the topic.
    if (type !== "export") step.from = sourcesFor(next, end, types).at(-1)?.[0] ?? null;
    setSteps(next);
  };

  const move = (index, by) => {
    const next = [...steps];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setSteps(next);
  };

  // Returns the workflow's id once the latest version is stored.
  const store = async () => {
    if (id && !dirty) return id;
    const { data } = id ? await api.patch(`/api/workflows/${id}`, draft) : await api.post("/api/workflows", draft);
    setSaved(JSON.stringify(draft));
    return data.id;
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy("save");
    try {
      const workflow = await store();
      toast.success("Workflow saved");
      if (!id) navigate(`/ai/workflows/${workflow}`, { replace: true });
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setBusy("");
    }
  };

  const run = async (event) => {
    event.preventDefault();
    setBusy("run");
    try {
      const workflow = await store();
      if (runKey.current.topic !== topic) runKey.current = { topic, key: `${newId()}-${newId()}` };
      const { data } = await api.post(`/api/workflows/${workflow}/runs`, { input: topic, key: runKey.current.key });
      navigate(`/ai/workflows/runs/${data.id}`, { state: { start: true } });
    } catch (runError) {
      toast.error(runError.message);
      setBusy("");
    }
  };

  const removeRun = async (item) => {
    try {
      const { data } = await api.delete(`/api/workflows/runs/${item.id}`);
      setRuns((current) => current.filter((other) => other.id !== item.id));
      toast.success(data.message);
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <Page>
      <BackLink to="/ai/workflows">All workflows</BackLink>
      <h1 className="text-2xl font-semibold lg:text-[28px]">{id ? "Edit workflow" : "New workflow"}</h1>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-12">
        <form onSubmit={save} className="min-w-0 space-y-4 lg:col-span-7">
          <Field label="Name">
            <input
              required
              maxLength={120}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="Weekly blog pack"
              className={inputClass}
            />
          </Field>

          <ol className="space-y-8">
            {steps.map((step, index) => {
              const sources = sourcesFor(steps, index, types);
              const { label } = types[step.type];
              const valid = sources.some(([value]) => value === step.from);
              return (
                <li key={step.id} aria-label={`Step ${index + 1}: ${label}`} className="panel relative space-y-4 p-4 sm:p-5">
                  {index > 0 && <span aria-hidden="true" className="absolute -top-8 left-8 h-8 w-px bg-control" />}
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className={`tool-chip h-8 w-8 ${STEP_TONES[step.type]}`}>
                      {createElement(STEP_ICONS[step.type], { className: "h-4 w-4" })}
                    </span>
                    <h2 className="mr-auto text-sm font-semibold">
                      {index + 1}. {label}
                    </h2>
                    <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move step ${index + 1} up`} className="btn btn-icon btn-ghost">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" disabled={index === steps.length - 1} onClick={() => move(index, 1)} aria-label={`Move step ${index + 1} down`} className="btn btn-icon btn-ghost">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => setSteps(steps.filter((_, i) => i !== index))} aria-label={`Remove step ${index + 1}`} className="btn btn-icon btn-ghost hover:text-danger">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {step.type === "export" ? (
                    <p className="text-sm text-muted">Puts every finished step into one document. Keep it last.</p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Uses">
                        <select value={valid ? step.from : ""} onChange={(e) => setStep(index, { from: e.target.value })} className={inputClass}>
                          {!valid && <option value="">Choose an input</option>}
                          {sources.map(([value, text]) => (
                            <option key={value} value={value}>
                              {text}
                            </option>
                          ))}
                        </select>
                      </Field>
                      {STEP_FIELDS[step.type].map((field) => (
                        <Setting
                          key={field.key}
                          field={field}
                          value={step.config[field.key]}
                          onChange={(value) => setStep(index, { config: { ...step.config, [field.key]: value } })}
                        />
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {steps.length < MAX_STEPS ? (
            <div role="group" aria-label="Add a step" className="flex flex-wrap gap-2">
              {Object.entries(types)
                .filter(([type]) => type !== "export" || !steps.some((step) => step.type === "export"))
                .map(([type, { label }]) => (
                  <button key={type} type="button" onClick={() => addStep(type)} className="btn btn-secondary">
                    Add {label.toLowerCase()}
                  </button>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted">A workflow can have up to {MAX_STEPS} steps.</p>
          )}
          {steps.length === 0 && (
            <button type="button" onClick={() => setDraft(exampleWorkflow())} className="btn btn-ghost">
              Or start from the example
            </button>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <button disabled={Boolean(busy) || !ready || !dirty} className="btn btn-secondary">
              {busy === "save" ? "Saving…" : "Save workflow"}
            </button>
            <p role="status" className="text-sm text-muted">
              {broken ? "A step needs an input." : id && dirty ? "Unsaved changes" : ""}
            </p>
          </div>
        </form>

        <div className="min-w-0 space-y-6 lg:col-span-5">
          <form onSubmit={run} className="panel space-y-4 p-4 sm:p-5">
            <Field label="Topic">
              <input required maxLength={300} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Saving water at home" className={inputClass} />
            </Field>
            <button disabled={Boolean(busy) || !ready} className="btn btn-primary w-full">
              <Play className="h-4 w-4" />
              {busy === "run" ? "Starting…" : "Run workflow"}
            </button>
            <p className="text-sm text-muted">Each text step uses one of your daily AI requests.</p>
          </form>

          {id && (
            <section>
              <SectionHeader title="Run history" />
              {runs.length === 0 ? (
                <p className="py-4 text-sm text-muted">No runs yet.</p>
              ) : (
                <ul>
                  {runs.map((item) => (
                    <li key={item.id} className="flex items-center gap-2 border-b border-line py-2">
                      <Link to={`/ai/workflows/runs/${item.id}`} className="group min-w-0 flex-1">
                        <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.input}</span>
                        <span className="meta block">
                          {item.done}/{item.total} done{item.failed ? ` · ${item.failed} failed` : ""} · {formatDate(item.created_at)}
                        </span>
                      </Link>
                      <button type="button" aria-label={`Delete run: ${item.input}`} title="Delete" onClick={() => setDoomed(item)} className="btn btn-icon btn-ghost hover:text-danger">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      {doomed && (
        <ConfirmDialog danger title="Delete this run?" confirmLabel="Delete" onConfirm={() => removeRun(doomed)} onClose={() => setDoomed(null)}>
          <p>Its results will be removed. Images already in your library stay there.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

// Keyed by id, so another workflow starts fresh.
const WorkflowEditor = () => {
  const { id } = useParams();
  return <Editor key={id || "new"} id={id} />;
};

export default WorkflowEditor;
