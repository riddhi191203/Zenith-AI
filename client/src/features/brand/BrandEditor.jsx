import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Copy, Download, Printer } from "lucide-react";
import api from "../../lib/api";
import LoadError from "../../components/LoadError";
import { BackLink, Page } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field } from "../../components/ToolWorkspace";
import { copyToClipboard, inputClass } from "../../utils/toolWorkspace";
import { useAutosave } from "../../utils/useAutosave";
import BrandGuide from "./BrandGuide";
import { FONTS, MARKS, SCHEMES, checks, cssVariables, fontsUrl, kitFiles, markSvg, palette, svgUrl } from "./brand";
import { download } from "../../utils/download";

// A list edited as one line each.
const Lines = ({ label, value, onChange }) => (
  <Field label={label}>
    <textarea rows={3} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n").slice(0, 8))} className={inputClass} />
  </Field>
);

const Ideas = ({ label, items, chosen, onChoose }) =>
  items.length > 0 && (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button key={item} type="button" aria-pressed={item === chosen} onClick={() => onChoose(item)} className={`btn ${item === chosen ? "btn-primary" : "btn-secondary"}`}>
          {item}
        </button>
      ))}
    </div>
  );

const Editor = ({ id }) => {
  const load = useCallback(async () => (await api.get(`/api/brands/${id}`)).data.brand.data, [id]);
  const save = useCallback((brand) => api.patch(`/api/brands/${id}`, { ...brand, name: brand.name.trim() || "Untitled brand" }), [id]);
  const { value: brand, change, error, reload, flush, failed, label } = useAutosave(load, save);
  const [zipping, setZipping] = useState(false);
  const [printing, setPrinting] = useState(false);
  const done = useCallback(() => setPrinting(false), []);

  if (error || !brand) {
    return (
      <Page width="narrow">
        <BackLink to="/ai/brand">All brand kits</BackLink>
        {error ? <LoadError onRetry={reload} message={error} /> : <RowsSkeleton />}
      </Page>
    );
  }

  const colors = palette(brand.color, brand.scheme);
  const fonts = FONTS[brand.fonts];

  const exportZip = async () => {
    setZipping(true);
    try {
      // Downloaded only when someone exports.
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (const [path, text] of Object.entries(kitFiles(brand))) zip.file(path, text);
      const name = brand.name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "brand";
      download(`${name} brand kit.zip`, await zip.generateAsync({ type: "blob" }));
    } catch {
      toast.error("Couldn't make the ZIP file. Try again.");
    } finally {
      setZipping(false);
    }
  };

  return (
    <Page>
      {/* Only the two families in use are fetched. */}
      <link rel="stylesheet" href={fontsUrl(fonts)} />
      <BackLink to="/ai/brand">All brand kits</BackLink>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto min-w-0 text-2xl font-semibold tracking-tight break-all lg:text-3xl">{brand.name || "Untitled brand"}</h1>
        <button type="button" disabled={zipping} onClick={exportZip} className="btn btn-primary">
          <Download className="h-4 w-4" /> {zipping ? "Preparing…" : "ZIP"}
        </button>
        <button type="button" onClick={() => setPrinting(true)} className="btn btn-secondary">
          <Printer className="h-4 w-4" /> Guide PDF
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <p role="status" className={`text-sm ${failed ? "text-danger" : "text-muted"}`}>
          {label}
        </p>
        {failed && (
          <button type="button" onClick={flush} className="btn btn-secondary">
            Try again
          </button>
        )}
      </div>

      <nav aria-label="Brand kit sections" className="tabs mt-4">
        {[["words", "Name and words"], ["colours", "Colours"], ["type", "Logo and type"]].map(([id, label]) => (
          <button key={id} type="button" className="tab" onClick={() => document.getElementById(`brand-${id}`).scrollIntoView({ block: "start" })}>
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-6 space-y-10">
        <section aria-label="Preview" className="overflow-hidden rounded-xl border border-line p-6 sm:p-8" style={{ background: colors.background, color: colors.text, fontFamily: `"${fonts.body}", sans-serif` }}>
          <div className="flex flex-wrap items-center gap-4">
            <img src={svgUrl(markSvg(brand.mark, brand.name, colors))} alt="Logo mark" className="h-16 w-16" />
            <p className="min-w-0 text-3xl font-bold break-words" style={{ fontFamily: `"${fonts.heading}", sans-serif` }}>
              {brand.name}
            </p>
          </div>
          <p className="mt-4 text-lg break-words" style={{ color: colors.secondary }}>
            {brand.tagline}
          </p>
          <p className="mt-2 text-sm leading-6 break-words">{brand.description}</p>
        </section>

        <section id="brand-words" aria-labelledby="brand-words-title" className="grid gap-4 border-t border-line pt-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
          <h2 id="brand-words-title" className="font-display text-lg font-semibold">Name and words</h2>
          <div className="min-w-0 space-y-4">
          <Field label="Name">
            <input maxLength={60} value={brand.name} onChange={(e) => change({ name: e.target.value })} className={inputClass} />
          </Field>
          <Ideas label="Name ideas" items={brand.names} chosen={brand.name} onChoose={(name) => change({ name })} />
          <p className="text-sm text-muted">Name ideas are not checked for trademarks or domain availability. Search before you use one.</p>
          <Field label="Tagline">
            <input maxLength={120} value={brand.tagline} onChange={(e) => change({ tagline: e.target.value })} className={inputClass} />
          </Field>
          <Ideas label="Tagline ideas" items={brand.taglines} chosen={brand.tagline} onChoose={(tagline) => change({ tagline })} />
          <Field label="Description">
            <textarea rows={3} maxLength={1000} value={brand.description} onChange={(e) => change({ description: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Audience">
            <textarea rows={2} maxLength={500} value={brand.audience} onChange={(e) => change({ audience: e.target.value })} className={inputClass} />
          </Field>
          <Lines label="Personality, one per line" value={brand.personality} onChange={(personality) => change({ personality })} />
          <Lines label="Voice: do" value={brand.voiceDo} onChange={(voiceDo) => change({ voiceDo })} />
          <Lines label="Voice: don't" value={brand.voiceDont} onChange={(voiceDont) => change({ voiceDont })} />
          </div>
        </section>

        <section id="brand-colours" aria-labelledby="brand-colours-title" className="grid gap-4 border-t border-line pt-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
          <h2 id="brand-colours-title" className="font-display text-lg font-semibold">Colours</h2>
          <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Main colour">
              <input type="color" value={brand.color} onChange={(e) => change({ color: e.target.value })} className="h-11 w-full cursor-pointer rounded-lg border border-edge bg-surface" />
            </Field>
            <Field label="Other colours">
              <select value={brand.scheme} onChange={(e) => change({ scheme: e.target.value })} className={inputClass}>
                {Object.entries(SCHEMES).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {Object.entries(colors).map(([role, value]) => (
              <li key={role}>
                <button type="button" onClick={() => copyToClipboard(value)} aria-label={`Copy ${role} ${value}`} className="block w-full cursor-pointer overflow-hidden rounded-lg border border-line text-left">
                  <span aria-hidden="true" className="block h-16" style={{ background: value }} />
                  <span className="block p-2 text-xs">
                    <span className="block font-medium">{role}</span>
                    <span className="meta">{value}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <ul className="divide-y divide-line border-y border-line">
            {checks(colors).map((check) => (
              <li key={check.label} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <span aria-hidden="true" className="flex h-8 w-10 items-center justify-center rounded border border-line font-semibold" style={{ background: check.back, color: check.front }}>
                  Aa
                </span>
                <span className="mr-auto">{check.label}</span>
                <span className="meta">
                  {check.ratio.toFixed(1)}:1 · {check.verdict}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => copyToClipboard(cssVariables(brand, colors), "CSS copied")} className="btn btn-secondary">
            <Copy className="h-4 w-4" /> Copy CSS variables
          </button>
          </div>
        </section>

        <section id="brand-type" aria-labelledby="brand-type-title" className="grid gap-4 border-t border-line pt-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
          <h2 id="brand-type-title" className="font-display text-lg font-semibold">Logo and type</h2>
          <div className="min-w-0 space-y-4">
          <div role="group" aria-label="Logo mark" className="flex flex-wrap gap-3">
            {Object.entries(MARKS).map(([key, name]) => (
              <button key={key} type="button" aria-pressed={brand.mark === key} onClick={() => change({ mark: key })} className={`cursor-pointer rounded-lg border-2 bg-white p-3 ${brand.mark === key ? "border-accent" : "border-line"}`}>
                <img src={svgUrl(markSvg(key, brand.name, colors))} alt="" className="h-14 w-14" />
                <span className="sr-only">{name}</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">Simple starting marks, drawn from your name and colours.</p>
          <Field label="Type">
            <select value={brand.fonts} onChange={(e) => change({ fonts: e.target.value })} className={inputClass}>
              {Object.entries(FONTS).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.name}: {item.heading} and {item.body}
                </option>
              ))}
            </select>
          </Field>
          <div aria-hidden="true" className="rounded-xl border border-line p-5 break-words">
            <p className="text-4xl font-bold" style={{ fontFamily: `"${fonts.heading}", sans-serif` }}>{fonts.heading}</p>
            <p className="mt-2 text-base leading-7" style={{ fontFamily: `"${fonts.body}", sans-serif` }}>{fonts.body}: Aa Bb Cc Dd Ee Ff Gg 0123456789</p>
          </div>
          </div>
        </section>
      </div>

      {printing && <BrandGuide brand={brand} onDone={done} />}
    </Page>
  );
};

// Keyed by id, so another kit starts fresh.
const BrandEditor = () => {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
};

export default BrandEditor;
