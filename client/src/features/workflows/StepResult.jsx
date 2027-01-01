import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Download } from "lucide-react";
import api from "../../lib/api";
import Markdown from "../../components/Markdown";
import PrintButton from "../../components/PrintButton";
import { Field } from "../../components/ToolWorkspace";
import { attachmentUrl, downloadText } from "../../utils/article";
import { copyToClipboard, inputClass } from "../../utils/toolWorkspace";

const Items = ({ items }) => (
  <ul className="divide-y divide-line border-y border-line">
    {items.map((item, index) => (
      <li key={index} className="flex items-start justify-between gap-3 py-3">
        <span className="min-w-0 whitespace-pre-wrap text-sm break-words">{item}</span>
        <button type="button" onClick={() => copyToClipboard(item, "Copied")} aria-label={`Copy item ${index + 1}`} className="btn btn-icon btn-ghost">
          <Copy className="h-4 w-4" />
        </button>
      </li>
    ))}
  </ul>
);

const Document = ({ output }) => {
  const [saved, setSaved] = useState(false);
  const save = async () => {
    try {
      await api.post("/api/user/save-article", { title: output.title, content: output.text });
      setSaved(true);
      toast.success("Saved to your library");
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => copyToClipboard(output.text, "Document copied")} className="btn btn-secondary">
          <Copy className="h-4 w-4" /> Copy
        </button>
        <button type="button" onClick={() => downloadText(output.title, output.text)} className="btn btn-secondary">
          <Download className="h-4 w-4" /> Markdown
        </button>
        <PrintButton article={output.text} />
        {/* The library keeps documents up to 50,000 characters. */}
        <button type="button" disabled={saved || output.text.length > 50000} onClick={save} className="btn btn-secondary">
          {saved ? "Saved" : "Save to library"}
        </button>
      </div>
      <div tabIndex={0} role="region" aria-label="Document" className="prose max-h-96 max-w-none overflow-y-auto break-words">
        <Markdown>{output.text}</Markdown>
      </div>
    </div>
  );
};

export const StepResult = ({ type, output }) => {
  if (type === "article") {
    return (
      <div tabIndex={0} role="region" aria-label="Article text" className="prose max-h-96 max-w-none overflow-y-auto break-words">
        <h3>{output.title}</h3>
        <Markdown>{output.text}</Markdown>
      </div>
    );
  }
  if (type === "titles" || type === "captions") return <Items items={output.items} />;
  if (type === "image") {
    return (
      <div className="space-y-3">
        <img src={output.url} alt="Generated for this run" className="max-h-80 w-full rounded-lg border border-line object-contain" />
        <a href={attachmentUrl(output.url)} className="btn btn-secondary">
          <Download className="h-4 w-4" /> Download
        </a>
      </div>
    );
  }
  return <Document output={output} />;
};

// Captions can run over several lines, so each item gets its own box.
export const EditForm = ({ type, output, busy, onSave, onCancel }) => {
  const [value, setValue] = useState(output);
  const set = (changes) => setValue({ ...value, ...changes });

  const submit = (event) => {
    event.preventDefault();
    if (type === "article") onSave({ title: value.title, text: value.text });
    else if (type === "export") onSave({ text: value.text });
    else onSave({ items: value.items.map((item) => item.trim()).filter(Boolean) });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      {type === "article" && (
        <Field label="Heading">
          <input required maxLength={200} value={value.title} onChange={(e) => set({ title: e.target.value })} className={inputClass} />
        </Field>
      )}
      {value.items ? (
        value.items.map((item, index) => (
          <textarea
            key={index}
            rows={type === "captions" ? 4 : 2}
            maxLength={3000}
            aria-label={`Item ${index + 1}`}
            value={item}
            onChange={(e) => set({ items: value.items.map((old, i) => (i === index ? e.target.value : old)) })}
            className={`${inputClass} resize-y`}
          />
        ))
      ) : (
        <textarea required rows={14} aria-label="Text in markdown" value={value.text} onChange={(e) => set({ text: e.target.value })} className={`${inputClass} font-mono`} />
      )}
      <div className="flex gap-2">
        <button disabled={busy} className="btn btn-primary">
          Save changes
        </button>
        <button type="button" onClick={onCancel} className="btn btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
};
