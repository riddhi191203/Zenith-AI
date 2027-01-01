import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Download, ImageIcon, Maximize2, Sparkles, X } from "lucide-react";
import api from "../lib/api";
import LoadError from "../components/LoadError";
import PublishDialog from "../components/PublishDialog";
import { Page, PageHeader } from "../components/Page";
import { ExampleFrame, Field, OptionGroup, PaneTabs, Progress } from "../components/ToolWorkspace";
import { inputClass, toolOptions } from "../utils/toolWorkspace";
import { attachmentUrl, thumbnail } from "../utils/article";
import sample from "../assets/sample_still.webp";
import { useStoredState } from "../utils/useStoredState";
import { useIncoming } from "../utils/useIncoming";

const examples = [
  "A quiet reading corner by a rainy window",
  "A rooftop vegetable garden at sunrise",
  "An astronaut repairing a satellite above Earth",
];

// Each choice draws its own shape.
const ratios = toolOptions.aspectRatios.map((ratio) => {
  const [width, height] = ratio.split(":").map(Number);
  const scale = 16 / Math.max(width, height);
  return {
    key: ratio,
    text: ratio,
    icon: (
      <span
        aria-hidden="true"
        className="mr-2 inline-block rounded-xs border border-current align-middle"
        style={{ width: width * scale, height: height * scale }}
      />
    ),
  };
});

const initial = { description: "", previous: "", style: "Realistic", ratio: "1:1", result: null };

// The sizes the server draws each shape at.
const sizes = { "1:1": "1024 × 1024", "16:9": "1280 × 720", "9:16": "720 × 1280", "4:3": "1024 × 768" };

// The latest saved images; choosing one shows it above.
const Gallery = ({ images, current, rendering, onSelect }) => (
  <div className="border-t border-line pt-5">
    <h2 className="meta">Recent images</h2>
    <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
      {rendering && (
        <li className="flex h-24 items-center justify-center rounded-lg border border-dashed border-control bg-canvas">
          <span className="meta">Rendering</span>
        </li>
      )}
      {images.slice(0, rendering ? 7 : 8).map((item) => (
        <li key={item.id}>
          <button
            type="button"
            aria-label={`Show image: ${item.prompt}`}
            aria-pressed={current === item.id}
            title={item.prompt}
            onClick={() => onSelect(item)}
            className={`block w-full cursor-pointer overflow-hidden rounded-lg border-2 ${
              current === item.id ? "border-accent" : "border-transparent hover:border-muted"
            }`}
          >
            <img src={thumbnail(item.content, 240)} alt="" loading="lazy" className="h-24 w-full object-cover" />
          </button>
        </li>
      ))}
    </ul>
  </div>
);

const GenerateImages = () => {
  const [state, update] = useStoredState("generate-images", initial);
  useIncoming("description", update);
  const [loading, setLoading] = useState(false);
  const [pane, setPane] = useState("form");
  const [enhancing, setEnhancing] = useState(false);
  const [dialog, setDialog] = useState("");
  const [images, setImages] = useState([]);
  const [galleryError, setGalleryError] = useState("");
  const { result } = state;

  // Its own failure state: a gallery problem never blocks generating.
  const loadGallery = useCallback(async () => {
    setGalleryError("");
    try {
      const { data } = await api.get("/api/user/history", { params: { type: "image" } });
      setImages(data.creations);
    } catch (error) {
      setGalleryError(error.message);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const generate = async (event) => {
    event.preventDefault();
    setLoading(true);
    setPane("result");

    try {
      const { data } = await api.post("/api/ai/generate-image", {
        description: state.description,
        style: state.style,
        ratio: state.ratio,
      });
      update({
        result: { url: data.content, id: data.id, description: state.description, style: state.style, ratio: state.ratio, published: false },
      });
      toast.success("Image saved to your history");
      loadGallery();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Text the person wrote is kept when a helper replaces it. Examples aren't worth keeping.
  const replacePrompt = (next) => {
    const own = state.description.trim() && !examples.includes(state.description);
    update({ description: next, ...(own && { previous: state.description }) });
  };

  const enhance = async () => {
    setEnhancing(true);
    try {
      const { data } = await api.post("/api/ai/enhance-prompt", {
        description: state.description,
        style: state.style,
      });
      replacePrompt(data.content);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setEnhancing(false);
    }
  };

  const setPublished = async (publish, details) => {
    try {
      const { data } = await api.post("/api/user/set-publish", { id: result.id, publish, ...details });
      update({ result: { ...result, published: publish } });
      toast.success(data.message);
      loadGallery();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const show = (item) =>
    update({ result: { url: item.content, id: item.id, description: item.prompt, published: item.publish } });

  return (
    <>
      <Page width="wide">
        <PageHeader
          title="Generate Images"
          description="Describe a picture, pick a style and a shape."
          actions={<span className="meta">{sizes[state.ratio]} px</span>}
        />

        <PaneTabs pane={pane} setPane={setPane} labels={["Prompt", "Canvas"]} />

        <div className="mt-4 grid gap-5 lg:mt-6 lg:grid-cols-[23rem_minmax(0,1fr)] lg:items-start">
          <form onSubmit={generate} className={`panel min-w-0 space-y-5 p-4 sm:p-5 lg:block ${pane === "form" ? "" : "hidden"}`}>
            <div>
              <Field label="Describe your image">
                <textarea
                  rows={4}
                  required
                  minLength={3}
                  maxLength={1000}
                  value={state.description}
                  readOnly={enhancing}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="Futuristic city at night with neon lights"
                  className={`${inputClass} resize-y`}
                />
              </Field>
              <p className="meta mt-1 text-right">{state.description.length}/1000</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={enhancing || !state.description.trim()}
                onClick={enhance}
                className="btn btn-secondary"
              >
                <Sparkles className="h-4 w-4" />
                {enhancing ? "Improving…" : "Improve prompt"}
              </button>
              <select
                aria-label="Example prompts"
                value=""
                disabled={enhancing}
                onChange={(e) => replacePrompt(e.target.value)}
                className={`${inputClass} min-w-40 flex-1`}
              >
                <option value="">Try an example</option>
                {examples.map((example) => (
                  <option key={example}>{example}</option>
                ))}
              </select>
              {state.previous && state.previous !== state.description && (
                <button
                  type="button"
                  disabled={enhancing}
                  onClick={() => update({ description: state.previous, previous: state.description })}
                  className="btn btn-ghost"
                >
                  Restore previous text
                </button>
              )}
            </div>

            <Field group label="Style">
              <OptionGroup grid options={toolOptions.imageStyles} value={state.style} onChange={(style) => update({ style })} />
            </Field>

            <Field group label="Aspect ratio">
              <OptionGroup
                options={ratios}
                value={state.ratio}
                onChange={(item) => update({ ratio: item.key })}
                getKey={(item) => item.key}
              />
            </Field>

            <button disabled={loading || enhancing} className="btn btn-primary h-12 w-full">
              {loading && <span className="spinner" />}
              {loading ? "Creating your image…" : result ? "Generate again" : "Generate image"}
            </button>
          </form>

          <section aria-label="Image preview" aria-busy={loading} className={`panel min-w-0 space-y-5 p-4 sm:p-6 lg:block ${pane === "result" ? "" : "hidden"}`}>
            <h2 className="sr-only">Preview</h2>
            {loading ? (
              <div className="min-h-80">
                <Progress bare label="Creating your image…" />
              </div>
            ) : result ? (
              <>
                <div className="flex items-center justify-center overflow-hidden rounded-lg border border-line bg-canvas">
                  <img src={result.url} alt={result.description} className="max-h-[60vh] w-full object-contain" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="meta">{["Selected", result.style, result.ratio, result.published ? "Public" : "Private"].filter(Boolean).join(" · ")}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setDialog("full")} aria-label="Full screen" title="Full screen" className="btn btn-icon btn-secondary">
                      <Maximize2 className="h-4 w-4" />
                    </button>
                    <a href={attachmentUrl(result.url)} className="btn btn-secondary">
                      <Download className="h-4 w-4" /> Download
                    </a>
                    <button
                      type="button"
                      onClick={() => (result.published ? setPublished(false) : setDialog("publish"))}
                      className="btn btn-secondary"
                    >
                      {result.published ? "Remove from Community" : "Publish to Community"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col">
                <ExampleFrame icon={ImageIcon} title="No image yet" description="Add a description to start. Images are saved privately to your history.">
                  <img src={sample} alt="" className="h-full max-h-[60vh] w-full object-cover" />
                </ExampleFrame>
              </div>
            )}

            {galleryError ? (
              <LoadError onRetry={loadGallery} message={galleryError} />
            ) : (
              (images.length > 0 || loading) && <Gallery images={images} current={result?.id} rendering={loading} onSelect={show} />
            )}
          </section>
        </div>
      </Page>

      {dialog === "publish" && (
        <PublishDialog
          image={result.url}
          description={result.description}
          onPublish={(details) => setPublished(true, details)}
          onClose={() => setDialog("")}
        />
      )}

      {dialog === "full" && (
        <dialog
          ref={(node) => node && !node.open && node.showModal()}
          aria-label="Full screen image"
          onClose={() => setDialog("")}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          className="m-auto max-h-[95vh] max-w-[95vw] bg-transparent backdrop:bg-overlay/90"
        >
          <form method="dialog" className="mb-2 flex justify-end">
            <button className="btn btn-secondary text-ink">
              <X className="h-4 w-4" /> Close
            </button>
          </form>
          <img src={result.url} alt={result.description} className="max-h-[85vh] max-w-full object-contain" />
        </dialog>
      )}
    </>
  );
};

export default GenerateImages;
