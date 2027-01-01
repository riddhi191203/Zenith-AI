import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Download, WandSparkles } from "lucide-react";
import api from "../lib/api";
import { Field, OptionGroup, ResultAction, ToolWorkspace } from "../components/ToolWorkspace";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";
import { downloadText } from "../utils/article";
import { useStoredState } from "../utils/useStoredState";
import { useIncoming } from "../utils/useIncoming";
import { formatDate } from "../utils/creations";
import { Prompt as PromptExample } from "../components/Screens";

const modes = [
  { key: "create", text: "Create" },
  { key: "optimize", text: "Optimise" },
];
const toolGroups = [
  ["Coding", ["Claude Code", "Cursor", "GitHub Copilot"]],
  ["Chat", ["ChatGPT", "Claude", "Gemini"]],
  ["Images", ["Midjourney", "DALL·E", "Stable Diffusion"]],
];
const knownTools = toolGroups.flatMap(([, names]) => names);
const OTHER = "other";
// Each hint says what the kind produces; image tools get a description rather than instructions.
const kinds = [
  { key: "simple", text: "Simple", hint: "A short paragraph in plain words.", imageHint: "A short description." },
  { key: "detailed", text: "Detailed", hint: "A full brief: task, context, requirements and output.", imageHint: "Scene, colours, light and mood." },
  { key: "technical", text: "Technical", hint: "A precise spec with constraints and edge cases.", imageHint: "Camera, lens and lighting terms." },
];

// A rule of thumb for English, about four characters a token. Each model counts differently.
const tokens = (text) => Math.ceil(text.trim().length / 4);

const initial = { mode: "create", idea: "", tool: "", otherTool: "", kind: "detailed", prompt: "", created: "", optimized: "", source: "" };

const PromptLab = () => {
  const [state, update] = useStoredState("prompt-lab", initial);
  useIncoming("idea", update);
  const [loading, setLoading] = useState(false);

  const [history, setHistory] = useState([]);

  // Only a shortcut into history, so a failure here stays quiet.
  const loadHistory = useCallback(async () => {
    try {
      const { data } = await api.get("/api/user/history", { params: { type: "prompt" } });
      setHistory(data.creations.slice(0, 5));
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const creating = state.mode !== "optimize";
  // A name saved from before the list existed counts as "Other".
  const picked = !state.tool || knownTools.includes(state.tool) ? state.tool : OTHER;
  const otherName = state.otherTool || (state.tool === OTHER ? "" : state.tool);
  const tool = picked === OTHER ? otherName : picked;
  const kind = kinds.find((item) => item.key === state.kind) || kinds[1];
  const forImages = toolGroups[2][1].includes(picked);
  const result = creating ? state.created : state.optimized;
  const before = tokens(state.source);
  const after = tokens(state.optimized);
  const saved = before && after < before ? Math.round((1 - after / before) * 100) : 0;

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (creating) {
        const { data } = await api.post("/api/ai/generate-prompt", { idea: state.idea, tool, kind: state.kind });
        update({ created: data.content });
      } else {
        // The text that was sent, so later typing doesn't change the comparison.
        const source = state.prompt;
        const { data } = await api.post("/api/ai/optimize-prompt", { prompt: source });
        update({ optimized: data.content, source });
      }
      toast.success("Saved to your history");
      loadHistory();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolWorkspace
      layout="compare"
      form={{
        title: "Prompt Lab",
        description: creating ? "Turn a plain idea into a clear prompt." : "Say the same thing in fewer tokens.",
        onSubmit: submit,
        loading,
        loadingLabel: creating ? "Writing your prompt…" : "Shortening your prompt…",
        submitLabel: creating ? "Create prompt" : "Optimise prompt",
        children: (
          <>
            <OptionGroup
              label="Mode"
              options={modes}
              value={state.mode}
              onChange={(item) => !loading && update({ mode: item.key })}
              getKey={(item) => item.key}
            />

            {creating ? (
              <>
                <Field label="Your idea, in simple words">
                  <textarea
                    rows={6}
                    required
                    minLength={3}
                    maxLength={2000}
                    value={state.idea}
                    onChange={(e) => update({ idea: e.target.value })}
                    placeholder="A three day trip plan for Goa on a small budget"
                    className={`${inputClass} resize-y`}
                  />
                </Field>
                <Field label="AI tool">
                  <select
                    value={picked}
                    onChange={(e) => update({ tool: e.target.value, otherTool: "" })}
                    className={inputClass}
                  >
                    <option value="">Any, or as my idea says</option>
                    {toolGroups.map(([group, names]) => (
                      <optgroup key={group} label={group}>
                        {names.map((name) => (
                          <option key={name}>{name}</option>
                        ))}
                      </optgroup>
                    ))}
                    <option value={OTHER}>Other…</option>
                  </select>
                </Field>
                {picked === OTHER && (
                  <Field label="Name of the tool">
                    <input
                      maxLength={60}
                      value={otherName}
                      onChange={(e) => update({ tool: OTHER, otherTool: e.target.value })}
                      className={inputClass}
                    />
                  </Field>
                )}
                <Field group label="Kind of prompt">
                  <OptionGroup
                    options={kinds}
                    value={state.kind}
                    onChange={(item) => update({ kind: item.key })}
                    getKey={(item) => item.key}
                  />
                  <p className="mt-2 text-sm text-muted">{forImages ? kind.imageHint : kind.hint}</p>
                </Field>
              </>
            ) : (
              <Field label="Your prompt">
                <textarea
                  rows={12}
                  required
                  minLength={20}
                  maxLength={8000}
                  value={state.prompt}
                  onChange={(e) => update({ prompt: e.target.value })}
                  placeholder="Paste the prompt you want to shorten"
                  className={`${inputClass} resize-y`}
                />
              </Field>
            )}
            {!creating && <p className="meta">About {tokens(state.prompt)} tokens</p>}
          </>
        ),
      }}
      result={{
        title: creating ? "Your prompt" : "Shorter prompt",
        description: creating ? "Fill in anything in [brackets]." : "Check nothing you need was dropped.",
        icon: WandSparkles,
        content: result,
        example: creating && <PromptExample />,
        emptyTitle: "No prompt yet",
        emptyDescription: creating ? "Describe your idea to start." : "Paste a prompt to start.",
        action: result && (
          <div className="flex flex-wrap gap-2">
            <ResultAction onClick={() => copyToClipboard(result, "Prompt copied")} />
            <button type="button" onClick={() => downloadText("prompt", result)} className="btn btn-secondary">
              <Download className="h-4 w-4" /> Download
            </button>
          </div>
        ),
        footer: history.length > 0 && (
          <section aria-labelledby="saved-prompts" className="panel p-5 sm:p-6">
            <h2 id="saved-prompts" className="text-lg font-semibold tracking-tight">
              Saved prompts
            </h2>
            <ul className="mt-2 divide-y divide-line">
              {history.map((item) => (
                <li key={item.id}>
                  <Link to={`/ai/projects/${item.id}`} className="group flex items-center justify-between gap-4 py-3">
                    <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.prompt}</span>
                    <span className="meta shrink-0">{formatDate(item.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ),
        children: (
          <div className="space-y-3">
            {!creating && (
              <p role="status" className="meta">
                {saved
                  ? `About ${before} → ${after} tokens, ${saved}% fewer`
                  : "No shorter version found. Keep your original."}
              </p>
            )}
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-line bg-canvas p-5 font-mono text-sm leading-6">{result}</pre>
            <p className="meta">About {tokens(result)} tokens</p>
          </div>
        ),
      }}
    />
  );
};

export default PromptLab;
