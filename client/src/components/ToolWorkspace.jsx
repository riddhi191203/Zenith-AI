import React, { useState } from "react";
import { Page, PageHeader } from "./Page";
import { Check, Copy, Download, Upload } from "lucide-react";

// Below `lg` the settings and the result are two views, so neither is buried under the other.
export function PaneTabs({ pane, setPane, labels = ["Settings", "Result"] }) {
  return (
    <div role="group" aria-label="View" className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-hover p-1 lg:hidden">
      {["form", "result"].map((key, index) => (
        <button
          key={key}
          type="button"
          aria-pressed={pane === key}
          onClick={() => setPane(key)}
          className="min-h-11 cursor-pointer rounded-md text-sm text-muted aria-pressed:bg-surface aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-soft"
        >
          {labels[index]}
        </button>
      ))}
    </div>
  );
}

// A tool's heading, then its settings beside its result.
// `layout`: "split" has a narrow settings column; "compare" gives long input and output equal room.
export function ToolWorkspace({ form, result, nav, layout = "split" }) {
  const EmptyIcon = result.emptyIcon || result.icon;
  const [pane, setPane] = useState("form");
  const [wasLoading, setWasLoading] = useState(false);

  // Starting work shows where the result will appear.
  if (Boolean(form.loading) !== wasLoading) {
    setWasLoading(Boolean(form.loading));
    if (form.loading) setPane("result");
  }

  return (
    <Page width="wide">
      <PageHeader title={form.title} description={form.description}>
        {nav}
      </PageHeader>

      <PaneTabs pane={pane} setPane={setPane} />

      <div className={`mt-4 grid gap-5 lg:mt-6 lg:items-start ${layout === "compare" ? "lg:grid-cols-2" : "lg:grid-cols-[23rem_minmax(0,1fr)]"}`}>
        <form
          onSubmit={form.onSubmit}
          className={`panel min-w-0 space-y-5 p-4 sm:p-5 lg:block ${pane === "form" ? "" : "hidden"}`}
        >
          {form.children}
          <button disabled={form.loading || form.disabled} className="btn btn-primary h-11 w-full">
            {form.loading && <span className="spinner" />}
            {form.loading ? form.loadingLabel || "Working…" : form.submitLabel}
          </button>
        </form>

        <div aria-busy={form.loading} className={`min-w-0 flex-col gap-5 lg:flex ${pane === "result" ? "flex" : "hidden"}`}>
          <div className="panel flex min-h-[28rem] flex-col p-4 sm:p-6">
            <PanelHeader as="h2" title={result.title} description={result.description} action={result.action} />

            {form.loading ? (
              <Progress bare label={form.loadingLabel || "Working…"} />
            ) : !result.content ? (
              <ExampleFrame icon={EmptyIcon} title={result.emptyTitle} description={result.emptyDescription}>
                {result.example}
              </ExampleFrame>
            ) : (
              <div className="mt-5">{result.children}</div>
            )}
          </div>

          {result.footer}
        </div>
      </div>
    </Page>
  );
}

// What an empty result says, over a sample of what will appear. The sample is hidden from
// screen readers, so it can't be mistaken for the user's own work.
export function ExampleFrame({ icon, title, description, children }) {
  return (
    <div className="mt-6 flex min-h-80 flex-1 flex-col overflow-hidden rounded-lg border border-line">
      <div className={`flex items-start gap-3 bg-hover p-4 ${children ? "border-b border-line" : "flex-1 flex-col items-center justify-center text-center"}`}>
        {React.createElement(icon, { "aria-hidden": true, className: "mt-0.5 h-5 w-5 shrink-0 text-muted" })}
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="text-sm leading-6 text-muted">
            {description}
            {children && " Below is an example."}
          </p>
        </div>
      </div>
      {children && (
        <div aria-hidden="true" inert className="flex-1">
          {children}
        </div>
      )}
    </div>
  );
}

// Providers report no percentage, so this shows that work is running without inventing one.
export function Progress({ label, bare = false }) {
  return (
    <div role="status" className={`mt-6 flex-1 space-y-3 ${bare ? "min-h-80" : "panel p-6"}`}>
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
        <Heading className="text-base font-semibold">{title}</Heading>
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
            className={`min-h-11 cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition-colors lg:min-h-10 ${
              selected
                ? "border-accent bg-accent-soft font-medium text-accent"
                : "border-edge bg-surface text-muted hover:border-control hover:text-ink"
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

