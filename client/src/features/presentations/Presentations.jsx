import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Presentation, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field } from "../../components/ToolWorkspace";
import { formatDate } from "../../utils/creations";
import { inputClass, toolOptions } from "../../utils/toolWorkspace";
import { THEMES } from "./deck";
import { newKey } from "../../utils/newKey";


const Presentations = () => {
  const [decks, setDecks] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [doomed, setDoomed] = useState(null);
  const [form, setForm] = useState({ topic: "", documentId: "", slides: 8, theme: "light", tone: "", audience: "" });
  const navigate = useNavigate();
  // The same request keeps its key, so a double press or a retry makes one deck.
  const key = useRef({});
  const set = (changes) => setForm((current) => ({ ...current, ...changes }));

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/presentations");
      setDecks(data.presentations);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
    // Documents are only one of the sources, so failing to list them blocks nothing.
    api
      .get("/api/documents")
      .then(({ data }) => setDocuments(data.documents))
      .catch(() => {});
  }, [load]);

  const create = async (body, name) => {
    setBusy(name);
    try {
      const signature = JSON.stringify(body);
      if (key.current.signature !== signature) key.current = { signature, key: newKey("d") };
      const { data } = await api.post("/api/presentations", { ...body, key: key.current.key });
      navigate(`/ai/presentations/${data.id}`);
    } catch (createError) {
      toast.error(createError.message);
      setBusy("");
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const { documentId, topic, ...rest } = form;
    create({ ...rest, ...(documentId ? { documentId } : { topic }) }, "write");
  };

  const remove = async (deck) => {
    try {
      const { data } = await api.delete(`/api/presentations/${deck.id}`);
      toast.success(data.message);
      await load();
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <Page>
      <PageHeader title="Presentations" description="Turn a topic or a document into slides you can edit and download." />

      <form onSubmit={submit} className="panel mt-6 space-y-4 p-4 sm:p-5">
        {documents.length > 0 && (
          <Field label="Start from">
            <select value={form.documentId} onChange={(e) => set({ documentId: e.target.value })} className={inputClass}>
              <option value="">A topic</option>
              {documents.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {!form.documentId && (
          <Field label="Topic">
            <textarea required minLength={3} maxLength={2000} rows={3} value={form.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="Saving water at home" className={inputClass} />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Slides">
            <select value={form.slides} onChange={(e) => set({ slides: Number(e.target.value) })} className={inputClass}>
              {[5, 8, 10, 12].map((count) => (
                <option key={count}>{count}</option>
              ))}
            </select>
          </Field>
          <Field label="Theme">
            <select value={form.theme} onChange={(e) => set({ theme: e.target.value })} className={inputClass}>
              {Object.entries(THEMES).map(([id, { name }]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tone">
            <select value={form.tone} onChange={(e) => set({ tone: e.target.value })} className={inputClass}>
              <option value="">Any</option>
              {toolOptions.tones.map((tone) => (
                <option key={tone}>{tone}</option>
              ))}
            </select>
          </Field>
          <Field label="Audience">
            <input maxLength={100} value={form.audience} onChange={(e) => set({ audience: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={Boolean(busy)} className="btn btn-primary">
            {busy === "write" && <span className="spinner" />}
            {busy === "write" ? "Writing slides…" : "Write slides"}
          </button>
          <button type="button" disabled={Boolean(busy)} onClick={() => create({ theme: form.theme }, "blank")} className="btn btn-secondary">
            Start blank
          </button>
          <p className="text-sm text-muted">Writing slides uses one of your daily AI requests.</p>
        </div>
      </form>

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !decks ? (
        <RowsSkeleton />
      ) : decks.length === 0 ? (
        <EmptyState icon={Presentation} title="No presentations yet" description="Your decks will be listed here." />
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((deck) => {
            const theme = THEMES[deck.theme] || THEMES.light;
            return (
              <li key={deck.id} className="panel flex min-w-0 flex-col overflow-hidden">
                <Link to={`/ai/presentations/${deck.id}`} className="group flex flex-1 flex-col">
                  <span
                    aria-hidden="true"
                    className="flex aspect-video flex-col items-center justify-center gap-3 border-b border-line p-4 text-center"
                    style={{ background: `#${theme.background}`, color: `#${theme.text}` }}
                  >
                    <span className="line-clamp-3 font-display text-lg font-semibold leading-6 break-words">{deck.title}</span>
                    <span className="h-1 w-10 shrink-0" style={{ background: `#${theme.accent}` }} />
                  </span>
                  <span className="line-clamp-1 px-3 pt-3 text-sm font-medium break-all group-hover:text-accent">{deck.title}</span>
                </Link>
                <div className="flex items-center justify-between gap-2 pb-1 pl-3 pr-1">
                  <span className="text-xs text-muted">
                    {deck.count} {deck.count === 1 ? "slide" : "slides"} · {theme.name} · {formatDate(deck.updated_at)}
                  </span>
                  <button type="button" aria-label={`Delete presentation: ${deck.title}`} title="Delete" onClick={() => setDoomed(deck)} className="btn btn-icon btn-ghost hover:text-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {doomed && (
        <ConfirmDialog danger title="Delete this presentation?" confirmLabel="Delete" onConfirm={() => remove(doomed)} onClose={() => setDoomed(null)}>
          <p className="break-words">"{doomed.title}" will be removed. Images in your library stay there.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default Presentations;
