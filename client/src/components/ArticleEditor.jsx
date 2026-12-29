import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Download } from "lucide-react";
import api from "../lib/api";
import PrintButton from "./PrintButton";
import Markdown from "./Markdown";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";
import { downloadText, readingMinutes, sectionLabel, splitSections, wordCount } from "../utils/article";

// Shared by Content Studio and the saved article page.
const ArticleEditor = ({ title, value, onChange, topic, options, cover }) => {
  const [editing, setEditing] = useState(false);
  const [section, setSection] = useState(0);
  const [rewriting, setRewriting] = useState(false);
  const [previous, setPrevious] = useState("");

  const sections = splitSections(value);
  const rewritable = sections
    .map((text, index) => ({ text, index }))
    .filter(({ text }) => !text.startsWith("**Keywords") && wordCount(text) > 5);
  const selected = rewritable.find((item) => item.index === section) || rewritable[0];
  const full = title ? `# ${title}\n\n${value}` : value;

  const rewrite = async () => {
    setRewriting(true);
    try {
      const { data } = await api.post("/api/ai/rewrite-section", {
        ...options,
        topic: topic || title,
        section: selected.text,
      });
      const next = [...sections];
      next[selected.index] = `${data.content.trim()}\n`;
      setPrevious(value);
      onChange(next.join("\n"));
      toast.success("Section rewritten");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRewriting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="meta">
          {wordCount(value)} words · {readingMinutes(value)} min read
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing(!editing)} className="btn btn-secondary">
            {editing ? "Preview" : "Edit text"}
          </button>
          <button
            type="button"
            onClick={async () => toast.success(await copyToClipboard(full, "Article copied"))}
            className="btn btn-secondary"
          >
            <Copy className="h-4 w-4" /> Copy
          </button>
          <button type="button" onClick={() => downloadText(title || topic, full)} className="btn btn-secondary">
            <Download className="h-4 w-4" /> Markdown
          </button>
          <PrintButton title={title} article={value} cover={cover} />
        </div>
      </div>

      {selected && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Section to rewrite"
            value={selected.index}
            onChange={(e) => setSection(Number(e.target.value))}
            className={`${inputClass} min-w-0 flex-1`}
          >
            {rewritable.map(({ text, index }) => (
              <option key={index} value={index}>
                {sectionLabel(text)}
              </option>
            ))}
          </select>
          <button type="button" disabled={rewriting} onClick={rewrite} className="btn btn-secondary">
            {rewriting ? "Rewriting..." : "Rewrite section"}
          </button>
          {previous && (
            <button
              type="button"
              onClick={() => {
                onChange(previous);
                setPrevious("");
              }}
              className="btn btn-secondary"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {editing ? (
        <textarea
          rows={20}
          aria-label="Article text in markdown"
          value={value}
          disabled={rewriting}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} font-mono`}
        />
      ) : (
        <div className="panel p-6">
          <div className="prose prose-neutral max-w-[68ch] text-ink">
            {title && <h1>{title}</h1>}
            <Markdown>{value}</Markdown>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArticleEditor;
