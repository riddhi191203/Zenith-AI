import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Globe } from "lucide-react";
import api from "../lib/api";
import { streamArticle } from "../lib/streamArticle";
import { useAuth } from "../context/auth";
import PostView from "../components/PostView";
import { Field, OptionGroup, ToggleRow } from "../components/ToolWorkspace";
import { inputClass, toolOptions } from "../utils/toolWorkspace";
import { parseTitles } from "../utils/parseTitles";

const emptyDraft = {
  topic: "",
  length: 1200,
  titles: [],
  title: "",
  article: "",
  style: "Realistic",
  cover: "",
  publish: false,
};

const primary =
  "rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60";
const secondary =
  "rounded-xl bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100 disabled:opacity-60";

const Step = ({ number, title, children }) => (
  <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="flex items-center gap-3 text-lg font-bold text-slate-900">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm text-white">
        {number}
      </span>
      {title}
    </h2>
    {children}
  </div>
);

const ContentStudio = () => {
  const { user } = useAuth();
  const storageKey = `studio-draft-${user?.id}`;

  // The draft survives switching pages; it is only saved to the account at the end.
  const [draft, setDraft] = useState(() => {
    try {
      return { ...emptyDraft, ...JSON.parse(sessionStorage.getItem(storageKey)) };
    } catch {
      return emptyDraft;
    }
  });
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(draft));
  }, [draft, storageKey]);

  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));

  const run = async (step, task) => {
    setBusy(step);
    try {
      await task();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setBusy("");
    }
  };

  const post = async (url, body) => {
    const { data } = await api.post(url, body);
    if (!data.success) throw new Error(data.message);
    return data;
  };

  const getTitles = (event) => {
    event.preventDefault();
    run("titles", async () => {
      const data = await post("/api/ai/generate-blog-title", {
        prompt: `Generate 10 highly engaging, SEO-friendly blog titles for the topic "${draft.topic}".`,
        draft: true,
      });
      const titles = parseTitles(data.content || "");
      if (!titles.length) throw new Error("No titles came back. Please try again.");
      update({ titles, title: "", article: "", cover: "" });
    });
  };

  const writeArticle = () =>
    run("article", async () => {
      setEditing(false);
      update({ article: "" });
      const words = toolOptions.articleLengths.find((item) => item.length === draft.length).desc;
      try {
        await streamArticle(
          {
            prompt: `Write a professional, engaging, SEO-friendly article titled "${draft.title}" about ${draft.topic}. Use markdown subheadings, include an introduction and a conclusion, and do not repeat the title. Article length: ${words}`,
            length: draft.length,
            draft: true,
          },
          (article) => update({ article })
        );
      } catch (error) {
        // Don't leave half an article looking finished.
        update({ article: "" });
        throw error;
      }
    });

  const makeCover = () =>
    run("cover", async () => {
      const data = await post("/api/ai/generate-image", {
        prompt: `${draft.style} blog cover image for "${draft.title}". No text or lettering.`,
        draft: true,
      });
      update({ cover: data.content });
    });

  const save = () =>
    run("save", async () => {
      const data = await post("/api/user/save-post", {
        title: draft.title,
        article: draft.article,
        coverUrl: draft.cover,
        publish: draft.publish,
      });
      toast.success(data.message);
      setDraft(emptyDraft);
    });

  const writing = busy === "article";
  const ready = draft.article && !writing;

  return (
    <section className="h-full overflow-y-auto bg-slate-50 p-4 lg:p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Content Studio</h1>
            <p className="mt-1 text-sm text-slate-500">
              From one topic to a finished post with a title, article and cover.
            </p>
          </div>
          <button type="button" disabled={Boolean(busy)} onClick={() => setDraft(emptyDraft)} className={secondary}>
            Start over
          </button>
        </div>

        <Step number="1" title="Topic">
          <form onSubmit={getTitles} className="space-y-4">
            <Field label="What do you want to write about?">
              <input
                required
                value={draft.topic}
                onChange={(e) => update({ topic: e.target.value })}
                placeholder="Future of artificial intelligence in healthcare"
                className={inputClass}
              />
            </Field>
            <button disabled={Boolean(busy)} className={primary}>
              {busy === "titles" ? "Finding titles..." : "Suggest titles"}
            </button>
          </form>
        </Step>

        {draft.titles.length > 0 && (
          <Step number="2" title="Title">
            <OptionGroup
              options={draft.titles}
              value={draft.title}
              onChange={(title) => !busy && update({ title, article: "", cover: "" })}
            />
            {draft.title && (
              <>
                <Field label="Edit your title">
                  <input
                    value={draft.title}
                    disabled={Boolean(busy)}
                    onChange={(e) => update({ title: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <OptionGroup
                  options={toolOptions.articleLengths}
                  value={draft.length}
                  onChange={(item) => update({ length: item.length })}
                  getKey={(item) => item.length}
                />
                <button type="button" disabled={Boolean(busy)} onClick={writeArticle} className={primary}>
                  {writing ? "Writing..." : draft.article ? "Rewrite article" : "Write article"}
                </button>
              </>
            )}
          </Step>
        )}

        {draft.article && (
          <Step number="3" title="Article">
            {ready && (
              <button type="button" onClick={() => setEditing(!editing)} className={secondary}>
                {editing ? "Preview" : "Edit text"}
              </button>
            )}
            {editing ? (
              <textarea
                rows={18}
                value={draft.article}
                onChange={(e) => update({ article: e.target.value })}
                className={inputClass}
              />
            ) : (
              <div className="max-h-[28rem] overflow-y-auto rounded-xl border border-slate-200 p-4">
                <PostView title={draft.title} article={draft.article} />
              </div>
            )}
          </Step>
        )}

        {ready && (
          <Step number="4" title="Cover image">
            <OptionGroup options={toolOptions.imageStyles} value={draft.style} onChange={(style) => update({ style })} />
            <button type="button" disabled={Boolean(busy)} onClick={makeCover} className={primary}>
              {busy === "cover" ? "Creating cover..." : draft.cover ? "Try another cover" : "Create cover"}
            </button>
            {draft.cover && <img src={draft.cover} alt="Cover" className="max-h-80 w-full rounded-xl object-cover" />}
          </Step>
        )}

        {ready && (
          <Step number="5" title="Save">
            <ToggleRow
              checked={draft.publish}
              onChange={(publish) => update({ publish })}
              icon={Globe}
              title="Publish to Community"
              description="Make this post visible to other users"
            />
            <button
              type="button"
              disabled={Boolean(busy) || !draft.title.trim() || !draft.article.trim()}
              onClick={save}
              className={primary}
            >
              {busy === "save" ? "Saving..." : draft.publish ? "Publish post" : "Save post"}
            </button>
            {!draft.cover && <p className="text-sm text-slate-500">You can save without a cover.</p>}
          </Step>
        )}
      </div>
    </section>
  );
};

export default ContentStudio;
