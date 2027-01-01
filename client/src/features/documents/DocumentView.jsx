import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Download } from "lucide-react";
import api from "../../lib/api";
import LoadError from "../../components/LoadError";
import { BackLink, Page, SectionHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field, PaneTabs } from "../../components/ToolWorkspace";
import { formatDate } from "../../utils/creations";
import { inputClass } from "../../utils/toolWorkspace";
import { toMarkdown } from "./export";
import { download } from "../../utils/download";

// The provider's limit is per minute, so a busy reply is worth waiting out once.
const WAIT_MS = 60_000;

const Points = ({ title, items, empty }) => (
  <section>
    <SectionHeader title={title} />
    {items.length === 0 ? (
      <p className="py-3 text-sm text-muted">{empty}</p>
    ) : (
      <ul className="divide-y divide-line">
        {items.map((item, index) => (
          <li key={index} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 basis-60 break-words">{item.text}</span>
            {item.ref && <span className="meta">{item.ref}</span>}
          </li>
        ))}
      </ul>
    )}
  </section>
);

const Entry = ({ entry }) => {
  const { answer } = entry;
  return (
    <li className="panel space-y-3 p-4">
      <h3 className="text-sm font-semibold break-words">{entry.other ? `Compared with ${entry.other}` : entry.question}</h3>
      {answer.similarities ? (
        <>
          {[["In both", answer.similarities], ["Different", answer.differences]].map(([label, items]) => (
            <div key={label}>
              <p className="meta">{label}</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {items.map((item) => (
                  <li key={item} className="break-words">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="meta">Based on the {answer.basis}</p>
        </>
      ) : !answer.found ? (
        <p className="text-sm text-muted">The document doesn't seem to cover this.</p>
      ) : (
        <>
          <p className="text-sm leading-6 break-words whitespace-pre-wrap">{answer.answer}</p>
          {answer.sources.length === 0 ? (
            <p className="text-sm text-danger">No passage was cited. Check this against the document.</p>
          ) : (
            answer.sources.map((source, index) => (
              <details key={index} className="text-sm">
                <summary className="min-h-8 cursor-pointer text-muted">Source: {source.ref}</summary>
                <blockquote className="mt-1 border-l-2 border-line pl-3 break-words text-muted">{source.excerpt}</blockquote>
              </details>
            ))
          )}
        </>
      )}
      <p className="meta">{formatDate(entry.created_at)}</p>
    </li>
  );
};

const View = ({ id }) => {
  const [data, setData] = useState(null);
  const [others, setOthers] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [question, setQuestion] = useState("");
  const [other, setOther] = useState("");
  const [pane, setPane] = useState("form");
  const alive = useRef(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const [document, list] = await Promise.all([api.get(`/api/documents/${id}`), api.get("/api/documents")]);
      setData(document.data);
      setOthers(list.data.documents.filter((item) => String(item.id) !== id));
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [id]);

  // Leaving the page stops the analysis after the request in flight; it resumes later.
  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  const analyse = async () => {
    setBusy("analyse");
    let retried = false;
    while (alive.current) {
      try {
        const { data: step } = await api.post(`/api/documents/${id}/analyse`);
        retried = false;
        setData((current) => ({ ...current, progress: step.progress, document: { ...current.document, analysis: step.analysis } }));
        if (step.analysis) break;
      } catch (stepError) {
        if (retried || !/busy/i.test(stepError.message)) {
          toast.error(stepError.message);
          break;
        }
        retried = true;
        setWaiting(true);
        await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
        setWaiting(false);
      }
    }
    setBusy("");
  };

  const send = async (event, name, url, body) => {
    event.preventDefault();
    setBusy(name);
    try {
      const { data: reply } = await api.post(url, body);
      setData((current) => ({ ...current, answers: [reply.entry, ...current.answers] }));
      setQuestion("");
    } catch (sendError) {
      toast.error(sendError.message);
    } finally {
      setBusy("");
    }
  };

  const exportFile = () => {
    const { document, answers } = data;
    const text = toMarkdown(document.name, document.analysis, answers);
    download(`${document.name.replace(/\.\w+$/, "")}.md`, new Blob([text], { type: "text/markdown" }));
  };

  if (error || !data) {
    return (
      <Page width="narrow">
        <BackLink to="/ai/documents">All documents</BackLink>
        {error ? <LoadError onRetry={load} message={error} /> : <RowsSkeleton />}
      </Page>
    );
  }

  const { document, progress, answers } = data;
  const { analysis } = document;
  const left = progress.total - progress.done;

  return (
    <Page width="wide">
      <BackLink to="/ai/documents">All documents</BackLink>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-all lg:text-3xl">{document.name}</h1>
          <p className="meta mt-1">
            {[document.kind.toUpperCase(), document.pages && `${document.pages} pages`, `${document.chars.toLocaleString()} characters`].filter(Boolean).join(" · ")}
          </p>
        </div>
        {(analysis || answers.length > 0) && (
          <button type="button" onClick={exportFile} className="btn btn-secondary">
            <Download className="h-4 w-4" /> Markdown
          </button>
        )}
      </div>

      <PaneTabs pane={pane} setPane={setPane} labels={["Document", "Assistant"]} />

      <div className="mt-4 grid gap-5 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:items-start">
        <div className={`panel min-w-0 space-y-6 p-4 sm:p-6 lg:block ${pane === "form" ? "" : "hidden"}`}>
        {analysis ? (
          <>
            <section>
              <SectionHeader title="Summary" />
              <p className="py-3 text-sm leading-6 break-words">{analysis.summary}</p>
            </section>
            <Points title="Key points" items={analysis.keyPoints} empty="No key points were found." />
            <Points title="Action items" items={analysis.actions} empty="The document doesn't ask for anything to be done." />
            <p className="text-sm text-muted">Written by AI. Check important points against the document.</p>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">
              Get a summary, key points and action items. This uses {left} of your daily AI requests
              {progress.total > 1 ? " and can take a few minutes. Keep this page open." : "."}
            </p>
            <button type="button" disabled={Boolean(busy)} onClick={analyse} className="btn btn-primary">
              {busy === "analyse" && <span className="spinner" />}
              {busy === "analyse" ? "Analysing…" : progress.done ? "Continue analysis" : "Analyse"}
            </button>
            <p role="status" className="meta">
              {waiting ? "The AI service is busy. Trying again in a minute." : progress.total > 1 ? `${progress.done} of ${progress.total} parts done` : ""}
            </p>
          </div>
        )}

        </div>

        <aside aria-label="Assistant" className={`min-w-0 space-y-4 lg:block ${pane === "result" ? "" : "hidden"}`}>
        <form onSubmit={(e) => send(e, "ask", `/api/documents/${id}/ask`, { question })} className="panel space-y-3 p-4 sm:p-5">
          <Field label="Ask about this document">
            <input required minLength={3} maxLength={500} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What is the deadline?" className={inputClass} />
          </Field>
          <button disabled={Boolean(busy)} className="btn btn-primary">
            {busy === "ask" ? "Reading…" : "Ask"}
          </button>
        </form>

        {others.length > 0 && (
          <form onSubmit={(e) => send(e, "compare", `/api/documents/${id}/compare`, { otherId: other })} className="panel space-y-3 p-4 sm:p-5">
            <Field label="Compare with">
              <select required value={other} onChange={(e) => setOther(e.target.value)} className={inputClass}>
                <option value="">Choose a document</option>
                {others.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <button disabled={Boolean(busy)} className="btn btn-secondary">
              {busy === "compare" ? "Comparing…" : "Compare"}
            </button>
          </form>
        )}

        {answers.length > 0 && (
          <section>
            <SectionHeader title="Questions and comparisons" />
            <ul className="mt-4 space-y-4">
              {answers.map((entry) => (
                <Entry key={entry.id} entry={entry} />
              ))}
            </ul>
          </section>
        )}
        </aside>
      </div>
    </Page>
  );
};

// Keyed by id, so another document starts fresh.
const DocumentView = () => {
  const { id } = useParams();
  return <View key={id} id={id} />;
};

export default DocumentView;
