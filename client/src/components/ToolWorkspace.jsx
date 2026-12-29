import React, { useEffect, useRef, useState } from "react";
import Markdown from "./Markdown";
import { Check, Copy, Download, Upload } from "lucide-react";

// A tool's settings on one side and its result on the other; stacked below `xl`.
export function ToolWorkspace({ form, result }) {
  const EmptyIcon = result.emptyIcon || result.icon;
  const panel = useRef(null);

  // Stacked, the result is below the fold: bring it into view when work starts.
  useEffect(() => {
    if (!form.loading || window.matchMedia("(min-width: 1280px)").matches) return;
    panel.current.scrollIntoView({ block: "nearest" });
  }, [form.loading]);

  return (
    <section className="h-full overflow-y-auto xl:overflow-hidden">
      <div className="grid h-auto min-h-0 grid-cols-1 xl:h-full xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:grid-rows-[minmax(0,1fr)]">
        <form onSubmit={form.onSubmit} className="flex min-h-0 flex-col border-line bg-surface xl:border-r">
          <div className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:flex-1 xl:overflow-y-auto">
            <PanelHeader title={form.title} description={form.description} />
            <div className="mt-6 space-y-6">{form.children}</div>
          </div>
          {/* The main action stays in reach while the settings scroll. */}
          <div className="border-line px-4 pb-6 sm:px-6 lg:px-8 xl:border-t xl:py-4">
            <button disabled={form.loading || form.disabled} className="btn btn-primary h-12 w-full">
              {form.loading && <span className="spinner" />}
              {form.loading ? form.loadingLabel || "Working…" : form.submitLabel}
            </button>
          </div>
        </form>

        <div
          ref={panel}
          aria-busy={form.loading}
          className="flex min-h-[400px] bg-canvas min-w-0 flex-col border-t border-line px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:h-full xl:min-h-0 xl:overflow-y-auto xl:border-t-0"
        >
          <PanelHeader as="h2" title={result.title} description={result.description} action={result.action} />

          {form.loading ? (
            <Progress label={form.loadingLabel || "Working…"} />
          ) : !result.content ? (
            <div className="flex flex-1 items-center justify-center py-8">
              <div className="w-full max-w-sm">
              <EmptyIcon aria-hidden="true" className="mb-4 h-5 w-5 text-muted" />
              <h3 className="text-base font-semibold">{result.emptyTitle}</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">{result.emptyDescription}</p>
              {result.expect && (
                <ul className="mt-6 w-full max-w-sm border-t border-line">
                  {result.expect.map((item) => (
                    <li key={item} className="flex items-center gap-3 border-b border-line py-3 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-accent" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
              </div>
            </div>
          ) : (
            <div className="mt-6 grow">{result.children}</div>
          )}

          {result.footer}
        </div>
      </div>
    </section>
  );
}

// Providers report no percentage, so this shows that work is running without inventing one.
export function Progress({ label }) {
  return (
    <div role="status" className="panel mt-6 flex-1 space-y-3 p-6">
      <p className="flex items-center gap-3 text-sm font-medium">
        <span className="spinner text-accent" />
        {label}
      </p>
      {["w-11/12", "w-4/5", "w-full", "w-2/3"].map((width) => (
        <div key={width} className={`h-3 animate-pulse rounded bg-line ${width}`} />
      ))}
    </div>
  );
}

export function PanelHeader({ title, description, action, as = "h1" }) {
  const Heading = as;
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <Heading className="text-2xl font-semibold tracking-tight">{title}</Heading>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

// `group` is for several controls (chips, an upload): a <label> would hand its clicks to the first one.
export function Field({ label, group = false, children }) {
  const Wrapper = group ? "fieldset" : "label";
  const Name = group ? "legend" : "span";
  return (
    <Wrapper className="block min-w-0">
      <Name className="text-sm font-medium">{label}</Name>
      <div className="mt-2">{children}</div>
    </Wrapper>
  );
}

export function OptionGroup({ options, value, onChange, getKey = (item) => item, label, grid = false }) {
  return (
    <div role="group" aria-label={label} className={grid ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "flex flex-wrap gap-2"}>
      {options.map((item) => {
        const key = getKey(item);
        const selected = key === value;

        return (
          <button
            type="button"
            key={key}
            aria-pressed={selected}
            onClick={() => onChange(item)}
            className={`min-h-11 cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition-colors lg:min-h-9 ${
              selected
                ? "border-accent bg-accent-soft font-medium text-accent"
                : "border-control bg-surface text-muted hover:border-ink hover:text-ink"
            }`}
          >
            {item.icon}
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
        className="h-5 w-5 shrink-0 accent-accent-solid"
      />
    </label>
  );
}

// Click, keyboard or drag and drop. `details` shows under the chosen file.
export function UploadBox({ accept, preview, fileName, label, hint, details, onChange, onRemove }) {
  const [dragging, setDragging] = useState(false);
  const pick = (files) => files?.[0] && onChange(files[0]);

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files);
        }}
        className={`flex min-h-56 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent hover:border-ink ${
          dragging ? "border-accent bg-accent/10" : "border-control bg-surface"
        }`}
      >
        <input
          type="file"
          accept={accept}
          aria-label={fileName ? `Replace ${fileName}` : label}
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
            <Upload className="mx-auto h-5 w-5 text-muted" />
            <p className="mt-4 text-sm font-medium break-all">{dragging ? "Drop to upload" : fileName || label}</p>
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

