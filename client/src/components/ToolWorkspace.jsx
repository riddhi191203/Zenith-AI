import React from "react";
import Markdown from "./Markdown";
import { Check, Copy, Download, Upload } from "lucide-react";

export function ToolWorkspace({ form, result }) {
  const EmptyIcon = result.emptyIcon || result.icon;

  return (
    <section className="h-full overflow-y-auto bg-canvas xl:overflow-hidden">
      <div className="grid h-auto min-h-0 grid-cols-1 xl:h-full xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <form onSubmit={form.onSubmit} className="overflow-y-auto border-line p-6 lg:p-8 xl:border-r">
          <PanelHeader title={form.title} description={form.description} />

          <div className="mt-8 space-y-6">{form.children}</div>

          <button disabled={form.loading || form.disabled} className="btn btn-primary mt-8 h-12 w-full">
            {form.loading ? <span className="spinner" /> : form.submitLabel}
          </button>
        </form>

        <div className="flex min-h-[400px] flex-col border-t border-line bg-surface p-6 lg:p-8 xl:h-full xl:min-h-0 xl:overflow-hidden xl:border-t-0">
          <PanelHeader as="h2" title={result.title} description={result.description} action={result.action} />

          {!result.content ? (
            <div className="mt-8 flex flex-1 flex-col items-start justify-center rounded-lg border border-dashed border-line p-8">
              <span className="panel mb-4 flex h-12 w-12 items-center justify-center text-muted">
                <EmptyIcon className="h-5 w-5" />
              </span>
              <h3 className="text-base font-semibold">{result.emptyTitle}</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{result.emptyDescription}</p>
            </div>
          ) : (
            <div className="mt-8 min-h-0 flex-1">{result.children}</div>
          )}
        </div>
      </div>
    </section>
  );
}

export function PanelHeader({ title, description, action, as = "h1" }) {
  const Heading = as;
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <Heading className="text-2xl font-semibold tracking-tight">{title}</Heading>
        <p className="mt-2 text-sm text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  );
}

export function OptionGroup({ options, value, onChange, getKey = (item) => item }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((item) => {
        const key = getKey(item);
        const selected = key === value;

        return (
          <button
            type="button"
            key={key}
            onClick={() => onChange(item)}
            className={`cursor-pointer rounded-md border px-3 py-2 text-left text-sm transition-colors ${
              selected
                ? "border-accent bg-surface font-medium text-accent"
                : "border-line bg-surface text-muted hover:border-ink hover:text-ink"
            }`}
          >
            {item.text || item}
            {item.desc && <span className="meta ml-2">{item.desc}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function ToggleRow({ checked, onChange, title, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border-y border-line py-4">
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-sm text-muted">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-accent"
      />
    </label>
  );
}

// Click, keyboard or drag and drop. `details` shows under the chosen file.
export function UploadBox({ accept, preview, fileName, label, hint, details, onChange, onRemove }) {
  const pick = (files) => files?.[0] && onChange(files[0]);

  return (
    <div>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files);
        }}
        className="flex min-h-56 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-surface transition-colors focus-within:border-accent hover:border-ink"
      >
        <input
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            pick(e.target.files);
            // Lets the same file be chosen again after removing it.
            e.target.value = "";
          }}
        />
        {preview ? (
          <img src={preview} alt="Preview" className="h-64 w-full object-contain p-2" />
        ) : (
          <div className="p-6 text-center">
            <Upload className="mx-auto h-6 w-6 text-muted" />
            <h3 className="mt-4 text-sm font-medium break-all">{fileName || label}</h3>
            <p className="meta mt-2">{fileName ? "Click or drop to replace" : hint}</p>
          </div>
        )}
      </label>
      {fileName && (
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="meta min-w-0 break-all">
            {fileName} · {details}
          </p>
          <button type="button" onClick={onRemove} className="btn btn-secondary">
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

export function ResultAction({ type = "copy", onClick, href, copied }) {
  const Icon = type === "download" ? Download : copied ? Check : Copy;
  const label = type === "download" ? "Download" : copied ? "Copied" : "Copy";

  return type === "download" ? (
    <a href={href} download className="btn btn-secondary">
      <Icon className="h-4 w-4" />
      {label}
    </a>
  ) : (
    <button type="button" onClick={onClick} className="btn btn-secondary">
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

export function MarkdownResult({ children }) {
  return (
    <div className="min-h-[350px] border-t border-line pt-6 xl:h-full xl:overflow-y-auto">
      <div className="prose prose-neutral max-w-[68ch] text-ink">
        <Markdown>{children}</Markdown>
      </div>
    </div>
  );
}

export function ImageResult({ src, alt, transparent = false }) {
  return (
    <div
      className={`flex min-h-[350px] items-center justify-center overflow-hidden rounded-lg border border-line p-4 xl:h-full ${
        transparent ? "bg-canvas" : "bg-surface"
      }`}
    >
      <img src={src} alt={alt} className="max-h-[calc(100vh-16rem)] w-full object-contain" />
    </div>
  );
}
