import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowDown, ArrowUp, Download, Plus, Printer, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { BackLink, Page } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field } from "../../components/ToolWorkspace";
import { thumbnail } from "../../utils/article";
import { inputClass } from "../../utils/toolWorkspace";
import { useAutosave } from "../../utils/useAutosave";
import DeckSlide from "./DeckSlide";
import PrintDeck from "./PrintDeck";
import { LAYOUTS, THEMES, move, newSlide } from "./deck";
import { exportPptx } from "./exportPptx";

const MAX_SLIDES = 30;

const pick = ({ title, theme, slides }) => ({ title, theme, slides });

// Pictures already in the person's library; none are generated here.
const ImagePicker = ({ value, onChange }) => {
  const [images, setImages] = useState(null);

  useEffect(() => {
    api
      .get("/api/user/history", { params: { type: "image" } })
      .then(({ data }) => setImages(data.creations))
      .catch(() => setImages([]));
  }, []);

  if (!images) return <p className="meta">Loading your images…</p>;
  if (!images.length && !value) {
    return (
      <p className="text-sm text-muted">
        You have no images yet.{" "}
        <Link to="/ai/generate-images" className="underline">
          Generate one
        </Link>
        , then pick it here.
      </p>
    );
  }
  return (
    <div role="group" aria-label="Slide image" className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={!value} onClick={() => onChange("")} className={`btn ${value ? "btn-secondary" : "btn-primary"}`}>
        No image
      </button>
      {images.map((image) => (
        <button
          key={image.id}
          type="button"
          aria-pressed={value === image.content}
          aria-label={`Use image: ${image.prompt.slice(0, 60)}`}
          onClick={() => onChange(image.content)}
          className={`h-14 w-14 cursor-pointer overflow-hidden rounded-md border-2 ${value === image.content ? "border-accent" : "border-transparent"}`}
        >
          <img src={thumbnail(image.content, 120)} alt="" className="h-full w-full object-cover" />
        </button>
      ))}
    </div>
  );
};

const Editor = ({ id }) => {
  const load = useCallback(async () => pick((await api.get(`/api/presentations/${id}`)).data.presentation), [id]);
  const save = useCallback((deck) => api.patch(`/api/presentations/${id}`, { ...deck, title: deck.title.trim() || "Untitled presentation" }), [id]);
  const { value: deck, change, error, reload, flush, failed, label } = useAutosave(load, save);
  const [selected, setSelected] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [doomed, setDoomed] = useState(false);
  const done = useCallback(() => setPrinting(false), []);

  if (error || !deck) {
    return (
      <Page>
        <BackLink to="/ai/presentations">All presentations</BackLink>
        {error ? <LoadError onRetry={reload} message={error} /> : <RowsSkeleton />}
      </Page>
    );
  }

  const index = Math.min(selected, deck.slides.length - 1);
  const slide = deck.slides[index];
  const setSlide = (changes) => change({ slides: deck.slides.map((item, i) => (i === index ? { ...item, ...changes } : item)) });
  const reorder = (to) => {
    change({ slides: move(deck.slides, index, to) });
    setSelected(to);
  };
  const add = () => {
    change({ slides: [...deck.slides.slice(0, index + 1), newSlide(), ...deck.slides.slice(index + 1)] });
    setSelected(index + 1);
  };

  const download = async () => {
    setExporting(true);
    try {
      const missing = await exportPptx(deck);
      if (missing) toast.error(`${missing} ${missing === 1 ? "image" : "images"} couldn't be added to the file.`);
    } catch {
      toast.error("Couldn't make the PowerPoint file. Try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Page width="wide">
      <BackLink to="/ai/presentations">All presentations</BackLink>
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="sr-only">Edit presentation</h1>
        <div className="min-w-0 flex-1 basis-60">
          <Field label="Presentation title">
            <input maxLength={150} value={deck.title} onChange={(e) => change({ title: e.target.value })} className={inputClass} />
          </Field>
        </div>
        <div className="w-40">
          <Field label="Theme">
            <select value={deck.theme} onChange={(e) => change({ theme: e.target.value })} className={inputClass}>
              {Object.entries(THEMES).map(([key, { name }]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button type="button" disabled={exporting} onClick={download} className="btn btn-primary">
          <Download className="h-4 w-4" /> {exporting ? "Preparing…" : "PowerPoint"}
        </button>
        <button type="button" onClick={() => setPrinting(true)} className="btn btn-secondary">
          <Printer className="h-4 w-4" /> PDF
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <p role="status" className={`text-sm ${failed ? "text-danger" : "text-muted"}`}>
          {label}
        </p>
        {failed && (
          <button type="button" onClick={flush} className="btn btn-secondary">
            Try again
          </button>
        )}
      </div>

      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[10rem_minmax(0,1fr)_19rem]">
        <nav aria-label="Slides" className="min-w-0">
          <ol className="flex gap-2 overflow-x-auto p-1 lg:max-h-[70vh] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto">
            {deck.slides.map((item, i) => (
              <li key={item.id} className={`relative w-36 shrink-0 overflow-hidden rounded-md border-2 lg:w-full ${i === index ? "border-accent" : "border-line"}`}>
                <div aria-hidden="true">
                  <DeckSlide slide={item} theme={deck.theme} />
                </div>
                {/* Laid over the picture, so the button's name is only what it says here. */}
                <button type="button" aria-current={i === index} aria-label={`Slide ${i + 1}: ${item.title || "Untitled"}`} onClick={() => setSelected(i)} className="absolute inset-0 cursor-pointer" />
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0 space-y-4 rounded-xl bg-hover p-3 sm:p-5">
          <div role="img" aria-label={`Preview of slide ${index + 1}: ${[slide.title, ...slide.bullets].filter(Boolean).join(". ")}`} className="overflow-hidden rounded-lg border border-line shadow-float">
            <DeckSlide slide={slide} theme={deck.theme} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="meta mr-auto">
              Slide {index + 1} of {deck.slides.length}
            </p>
            <button type="button" disabled={index === 0} onClick={() => reorder(index - 1)} aria-label="Move slide earlier" className="btn btn-icon btn-secondary">
              <ArrowUp className="h-4 w-4" />
            </button>
            <button type="button" disabled={index === deck.slides.length - 1} onClick={() => reorder(index + 1)} aria-label="Move slide later" className="btn btn-icon btn-secondary">
              <ArrowDown className="h-4 w-4" />
            </button>
            <button type="button" disabled={deck.slides.length >= MAX_SLIDES} onClick={add} className="btn btn-secondary">
              <Plus className="h-4 w-4" /> Add slide
            </button>
            <button type="button" disabled={deck.slides.length === 1} onClick={() => setDoomed(true)} aria-label="Delete slide" className="btn btn-icon btn-ghost hover:text-danger">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="panel min-w-0 space-y-4 p-4">
          <Field label="Layout">
            <select value={slide.layout} onChange={(e) => setSlide({ layout: e.target.value })} className={inputClass}>
              {Object.entries(LAYOUTS).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Slide title">
            <input maxLength={150} value={slide.title} onChange={(e) => setSlide({ title: e.target.value })} className={inputClass} />
          </Field>
          {slide.layout !== "image" && (
            <Field label={slide.layout === "title" ? "Subtitle" : "Bullets, one per line"}>
              <textarea rows={5} value={slide.bullets.join("\n")} onChange={(e) => setSlide({ bullets: e.target.value.split("\n").slice(0, 8) })} className={inputClass} />
            </Field>
          )}
          {(slide.layout === "split" || slide.layout === "image") && (
            <Field group label="Image">
              <ImagePicker value={slide.image} onChange={(image) => setSlide({ image })} />
            </Field>
          )}
          <Field label="Speaker notes">
            <textarea rows={3} maxLength={2000} value={slide.notes} onChange={(e) => setSlide({ notes: e.target.value })} className={inputClass} />
          </Field>
        </div>
      </div>

      {printing && <PrintDeck deck={deck} onDone={done} />}
      {doomed && (
        <ConfirmDialog danger title="Delete this slide?" confirmLabel="Delete" onConfirm={() => change({ slides: deck.slides.filter((_, i) => i !== index) })} onClose={() => setDoomed(false)}>
          <p className="break-words">"{slide.title || "Untitled"}" will be removed from the deck.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

// Keyed by id, so another deck starts fresh.
const PresentationEditor = () => {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
};

export default PresentationEditor;
