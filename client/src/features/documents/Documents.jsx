import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FileSearch, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { UploadBox } from "../../components/ToolWorkspace";
import { formatDate } from "../../utils/creations";
import { inputClass } from "../../utils/toolWorkspace";

const MAX_MB = 5;

const Documents = () => {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const [doomed, setDoomed] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/documents", { params: q.trim() ? { q: q.trim() } : {} });
      setDocuments(data.documents);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [q]);

  // Waits for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  const upload = async (file) => {
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`File must be ${MAX_MB}MB or smaller.`);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("document", file);
      const { data } = await api.post("/api/documents", form);
      toast.success(data.message);
      navigate(`/ai/documents/${data.id}`);
    } catch (uploadError) {
      toast.error(uploadError.message);
      setUploading(false);
    }
  };

  const remove = async (item) => {
    try {
      const { data } = await api.delete(`/api/documents/${item.id}`);
      toast.success(data.message);
      await load();
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <Page>
      <PageHeader title="Documents" description="Summarise, question and compare your files." />

      <div className="panel mt-6 p-4 sm:p-5">
        {uploading ? (
          <p role="status" className="flex items-center gap-3 py-8 text-sm font-medium">
            <span className="spinner text-accent" /> Reading the file…
          </p>
        ) : (
          <UploadBox accept=".pdf,.docx,.txt" label="Upload a document" hint={`PDF, DOCX or TXT, up to ${MAX_MB}MB and about 40 pages of text`} onChange={upload} />
        )}
        <p className="mt-3 text-sm text-muted">
          Only the text is kept, not the file. When you analyse, ask or compare, that text is sent to Groq, our AI provider. Asking about a long document also sends its text to Cloudflare, to find the right passages. Don't upload anything you're not allowed to share.
        </p>
      </div>

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !documents ? (
        <RowsSkeleton />
      ) : documents.length === 0 && !q ? (
        <EmptyState icon={FileSearch} title="No documents yet" description="Upload one to get a summary, key points and action items." />
      ) : (
        <>
          <input type="search" aria-label="Search documents" placeholder="Search names and text" maxLength={100} value={q} onChange={(e) => setQ(e.target.value)} className={`${inputClass} mt-6`} />
          {documents.length === 0 ? (
            <p className="py-8 text-sm text-muted">No document matches.</p>
          ) : (
            <ul className="panel mt-4 divide-y divide-line">
              {documents.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2 pl-3 pr-1">
                  <span aria-hidden="true" className="tool-chip tone-documents h-11 w-11 font-mono text-[10px] font-semibold uppercase">
                    {item.kind}
                  </span>
                  <Link to={`/ai/documents/${item.id}`} className="group min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.name}</span>
                    <span className="meta block">
                      {[item.kind.toUpperCase(), item.pages && `${item.pages} ${item.pages === 1 ? "page" : "pages"}`, item.analysed ? "Analysed" : "Not analysed", formatDate(item.created_at)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>
                  <button type="button" aria-label={`Delete document: ${item.name}`} title="Delete" onClick={() => setDoomed(item)} className="btn btn-icon btn-ghost hover:text-danger">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {doomed && (
        <ConfirmDialog danger title="Delete this document?" confirmLabel="Delete" onConfirm={() => remove(doomed)} onClose={() => setDoomed(null)}>
          <p className="break-words">The text of "{doomed.name}", its analysis and its questions will be removed.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default Documents;
