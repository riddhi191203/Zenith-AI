import { useState } from "react";
import toast from "react-hot-toast";
import { Download, ImageIcon, Maximize2 } from "lucide-react";
import api from "../lib/api";
import PublishDialog from "../components/PublishDialog";
import { Field, OptionGroup, ToolWorkspace } from "../components/ToolWorkspace";
import { inputClass, toolOptions } from "../utils/toolWorkspace";
import { attachmentUrl } from "../utils/article";
import { useStoredState } from "../utils/useStoredState";

const examples = [
  "A quiet reading corner by a rainy window",
  "A rooftop vegetable garden at sunrise",
  "An astronaut repairing a satellite above Earth",
];

const initial = { description: "", style: "Realistic", ratio: "1:1", result: null };

const GenerateImages = () => {
  const [state, update] = useStoredState("generate-images", initial);
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [dialog, setDialog] = useState("");
  const { result } = state;

  const generate = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { data } = await api.post("/api/ai/generate-image", {
        description: state.description,
        style: state.style,
        ratio: state.ratio,
      });
      update({ result: { url: data.content, id: data.id, description: state.description, published: false } });
      toast.success("Image saved to your history");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const enhance = async () => {
    setEnhancing(true);
    try {
      const { data } = await api.post("/api/ai/enhance-prompt", {
        description: state.description,
        style: state.style,
      });
      update({ description: data.content });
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
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <>
      <ToolWorkspace
        form={{
          title: "Generate image",
          description: "Describe it, pick a style.",
          onSubmit: generate,
          loading,
          disabled: enhancing,
          submitLabel: result ? "Generate again" : "Generate image",
          children: (
            <>
              <Field label="Describe your image">
                <textarea
                  rows={4}
                  required
                  minLength={3}
                  maxLength={1000}
                  value={state.description}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="Futuristic city at night with neon lights"
                  className={`${inputClass} resize-none`}
                />
              </Field>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={enhancing || !state.description.trim()}
                  onClick={enhance}
                  className="btn btn-secondary"
                >
                  {enhancing ? "Improving..." : "Improve prompt"}
                </button>
                <select
                  aria-label="Example prompts"
                  value=""
                  onChange={(e) => update({ description: e.target.value })}
                  className={`${inputClass} min-w-0 flex-1`}
                >
                  <option value="">Try an example</option>
                  {examples.map((example) => (
                    <option key={example}>{example}</option>
                  ))}
                </select>
              </div>

              <Field label="Style">
                <OptionGroup options={toolOptions.imageStyles} value={state.style} onChange={(style) => update({ style })} />
              </Field>

              <Field label="Aspect ratio">
                <OptionGroup options={toolOptions.aspectRatios} value={state.ratio} onChange={(ratio) => update({ ratio })} />
              </Field>
            </>
          ),
        }}
        result={{
          title: "Image",
          description: result?.published ? "Public in Community." : "Private to you.",
          icon: ImageIcon,
          content: result?.url,
          emptyTitle: "No image yet",
          emptyDescription: "Add a description to start.",
          action: result && (
            <a href={attachmentUrl(result.url)} className="btn btn-secondary">
              <Download className="h-4 w-4" /> Download
            </a>
          ),
          children: result && (
            <div className="flex flex-col gap-4 xl:h-full">
              <div className="flex min-h-0 flex-1 items-center justify-center rounded-lg border border-line p-4">
                <img src={result.url} alt={result.description} className="max-h-[calc(100vh-20rem)] w-full object-contain" />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setDialog("full")} className="btn btn-secondary">
                  <Maximize2 className="h-4 w-4" /> Full screen
                </button>
                <button
                  type="button"
                  onClick={() => (result.published ? setPublished(false) : setDialog("publish"))}
                  className="btn btn-secondary"
                >
                  {result.published ? "Remove from Community" : "Publish to Community"}
                </button>
              </div>
            </div>
          ),
        }}
      />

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
          className="m-auto max-h-[95vh] max-w-[95vw] bg-transparent backdrop:bg-ink/90"
        >
          <form method="dialog">
            <button className="btn btn-secondary mb-2">Close</button>
          </form>
          <img src={result.url} alt={result.description} className="max-h-[85vh] max-w-full object-contain" />
        </dialog>
      )}
    </>
  );
};

export default GenerateImages;
