import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../lib/api";
import { streamArticle } from "../lib/streamArticle";
import ArticleEditor from "../components/ArticleEditor";
import Markdown from "../components/Markdown";
import PostView from "../components/PostView";
import TitleCards from "../components/TitleCards";
import WritingOptions from "../components/WritingOptions";
import { Field, OptionGroup, ToggleRow } from "../components/ToolWorkspace";
import { inputClass, toolOptions } from "../utils/toolWorkspace";
import { thumbnail, withoutHeadingTitle } from "../utils/article";
import { useStoredState } from "../utils/useStoredState";

// `key` identifies the draft, so saving it twice can't create two projects.
const newDraft = () => ({
  key: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  projectId: null,
  postId: null,
  dirty: false,
  topic: "",
  length: 1200,
  audience: "",
  category: "",
  tone: "",
  language: "",
  purpose: "",
  writingStyle: "",
  titles: [],
  favourites: [],
  title: "",
  article: "",
  style: "Realistic",
  cover: "",
  publish: false,
});

// What the server keeps; the rest only matters to this browser.
const projectData = (draft) => {
  const data = { ...draft };
  delete data.projectId;
  delete data.dirty;
  return data;
};

const Step = ({ number, title, active, children }) => (
  <div className="grid gap-4 border-t border-line py-8 md:grid-cols-[10rem_minmax(0,1fr)]">
    <h2 className="flex gap-3 text-sm font-semibold">
      <span className={`font-mono tabular-nums ${active ? "text-accent" : "text-muted"}`}>0{number}</span>
      {title}
    </h2>
    <div className="min-w-0 space-y-4">{children}</div>
  </div>
);

const ContentStudio = () => {
  const [draft, update] = useStoredState("studio", newDraft());
  const [busy, setBusy] = useState("");
  const [live, setLive] = useState("");
  const [images, setImages] = useState(null);
  const [saveState, setSaveState] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  // The newest draft, for work that finishes after a render.
  const latest = useRef(draft);
  latest.current = draft;
  // Saves run one at a time, in order.
  const queue = useRef(Promise.resolve());

  // A change made by the person, which needs saving.
  const edit = useCallback((changes) => update({ ...changes, dirty: true }), [update]);

  const persist = useCallback(
    (snapshot, status = "draft") => {
      queue.current = queue.current.then(async () => {
        if (!snapshot.topic.trim()) return;
        setSaveState("Saving...");
        try {
          const body = { status, data: projectData(snapshot) };
          const id = snapshot.projectId;
          // A project deleted elsewhere is saved again as a new one.
          const { data } = id
            ? await api.patch(`/api/projects/${id}`, body).catch((error) => {
                if (error.response?.status !== 404) throw error;
                return api.post("/api/projects", body);
              })
            : await api.post("/api/projects", body);

          const now = latest.current;
          if (now.key === snapshot.key) {
            const unchanged = JSON.stringify(projectData(now)) === JSON.stringify(body.data);
            update({ projectId: data.id, ...(unchanged && { dirty: false }) });
          }
          setSaveState("Saved");
        } catch {
          setSaveState("Not saved. Your work is still in this browser.");
        }
      });
      return queue.current;
    },
    [update]
  );

  // Autosave after a pause.
  const signature = JSON.stringify(projectData(draft));
  const needsSave = Boolean(draft.topic.trim()) && (draft.dirty || !draft.projectId);
  useEffect(() => {
    if (!needsSave) return undefined;
    const timer = setTimeout(() => persist(latest.current), 1200);
    return () => clearTimeout(timer);
  }, [signature, needsSave, persist]);

  const openProject = useCallback(
    async (id) => {
      try {
        const { data } = await api.get(`/api/projects/${id}`);
        update({ ...newDraft(), ...data.project.data, projectId: data.project.id, dirty: false });
        setSaveState("Saved");
      } catch (error) {
        // Deleted from Projects: start fresh without complaining.
        if (error.response?.status === 404) return update(newDraft());
        toast.error(error.message);
      }
    },
    [update]
  );

  // Picks up changes made on another device.
  useEffect(() => {
    const { projectId, dirty } = latest.current;
    if (projectId && !dirty) openProject(projectId);
  }, [openProject]);

  // A project chosen elsewhere, or a title sent from Blog Titles.
  useEffect(() => {
    const incoming = location.state;
    if (!incoming?.projectId && !incoming?.topic) return;
    navigate(location.pathname, { replace: true, state: null });

    const current = latest.current;
    if (current.dirty) persist(current);
    if (incoming.projectId) {
      openProject(incoming.projectId);
    } else {
      update({ ...newDraft(), topic: incoming.topic, title: incoming.title, titles: [incoming.title], dirty: true });
    }
  }, [location, navigate, openProject, persist, update]);

  const options = {
    audience: draft.audience,
    category: draft.category,
    tone: draft.tone,
    language: draft.language,
    purpose: draft.purpose,
    style: draft.writingStyle,
  };
  const titleRequest = { ...options, topic: draft.topic };

  const run = async (step, task) => {
    setBusy(step);
    try {
      await task();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const getTitles = (event) => {
    event.preventDefault();
    run("titles", async () => {
      const { data } = await api.post("/api/ai/generate-blog-title", {
        ...titleRequest,
        exclude: draft.titles.slice(0, 30),
        draft: true,
      });
      edit({ titles: data.titles });
    });
  };

  const writeArticle = () =>
    run("article", async () => {
      setLive("");
      let text = "";
      await streamArticle(
        { ...options, topic: draft.topic, title: draft.title, length: draft.length, draft: true },
        (content) => {
          text = content;
          setLive(content);
        }
      );
      // Only a finished article replaces the old one.
      edit({ article: withoutHeadingTitle(text) });
      setLive("");
    });

  const makeCover = () =>
    run("cover", async () => {
      const { data } = await api.post("/api/ai/generate-image", {
        description: `blog cover for "${draft.title}". No text or lettering`,
        style: draft.style,
        ratio: "16:9",
        draft: true,
      });
      edit({ cover: data.content });
    });

  const loadImages = () =>
    run("images", async () => {
      const { data } = await api.get("/api/user/history", { params: { type: "image" } });
      setImages(data.creations);
    });

  const save = () =>
    run("save", async () => {
      const { data } = await api.post("/api/user/save-post", {
        id: draft.postId || undefined,
        title: draft.title,
        article: draft.article,
        coverUrl: draft.cover,
        publish: draft.publish,
      });
      await persist({ ...latest.current, postId: data.id }, "complete");
      toast.success(data.message);
      update(newDraft());
      setSaveState("");
    });

  const writing = busy === "article";
  const ready = draft.article && !writing;

  // Only the next step gets the solid button.
  const next = !draft.title ? "titles" : !ready ? "article" : "save";
  const action = (step) => `btn ${next === step ? "btn-primary" : "btn-secondary"}`;

  return (
    <section className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-4xl px-6 py-8 lg:px-12 lg:py-12">
        <header className="flex items-end justify-between gap-4 pb-8">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Content Studio</h1>
            <p className="mt-2 text-sm text-muted">Topic to finished post.</p>
            <p role="status" className="meta mt-1">
              {saveState}
            </p>
          </div>
          <button type="button" disabled={Boolean(busy)} onClick={() => {
              if (draft.dirty) persist(draft);
              update(newDraft());
              setSaveState("");
            }} className="btn btn-secondary">
            Start over
          </button>
        </header>

        <Step number="1" title="Topic" active={next === "titles"}>
          <form onSubmit={getTitles} className="space-y-4">
            <Field label="What's it about?">
              <input
                required
                maxLength={300}
                value={draft.topic}
                onChange={(e) => edit({ topic: e.target.value })}
                placeholder="AI in healthcare"
                className={inputClass}
              />
            </Field>
            <Field label="Length">
              <OptionGroup
                options={toolOptions.articleLengths}
                value={draft.length}
                onChange={(item) => edit({ length: item.length })}
                getKey={(item) => item.length}
              />
            </Field>
            <WritingOptions
              names={["audience", "category", "tone", "writingStyle", "language", "purpose"]}
              value={draft}
              onChange={edit}
            />
            <button disabled={Boolean(busy)} className={action("titles")}>
              {busy === "titles" ? "Finding titles..." : draft.titles.length ? "New titles" : "Suggest titles"}
            </button>
          </form>
        </Step>

        {draft.topic.trim() && (
          <Step number="2" title="Title" active={next === "article"}>
            <Field label="Your title">
              <input
                maxLength={200}
                value={draft.title}
                disabled={Boolean(busy)}
                onChange={(e) => edit({ title: e.target.value })}
                placeholder="Type one, or pick a suggestion"
                className={inputClass}
              />
            </Field>
            {draft.titles.length > 0 && (
              <TitleCards
                titles={draft.titles}
                selected={draft.title}
                favourites={draft.favourites}
                request={titleRequest}
                onSelect={(title) => !busy && edit({ title })}
                onChange={(titles) => edit({ titles })}
                onFavourite={(title) =>
                  edit({
                    favourites: draft.favourites.includes(title)
                      ? draft.favourites.filter((item) => item !== title)
                      : [...draft.favourites, title],
                  })
                }
              />
            )}
            {draft.title.trim() && (
              <button type="button" disabled={Boolean(busy)} onClick={writeArticle} className={action("article")}>
                {writing ? "Writing..." : draft.article ? "Rewrite article" : "Write article"}
              </button>
            )}
          </Step>
        )}

        {(writing || draft.article) && (
          <Step number="3" title="Article">
            {writing ? (
              <div className="panel max-h-[28rem] overflow-y-auto p-6" aria-busy="true">
                <div className="prose prose-neutral max-w-[68ch] text-ink">
                  <Markdown>{live || "Writing..."}</Markdown>
                </div>
              </div>
            ) : (
              <ArticleEditor
                title={draft.title}
                value={draft.article}
                onChange={(article) => edit({ article })}
                topic={draft.topic}
                options={options}
                cover={draft.cover}
              />
            )}
          </Step>
        )}

        {ready && (
          <Step number="4" title="Cover">
            <OptionGroup options={toolOptions.imageStyles} value={draft.style} onChange={(style) => edit({ style })} />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={Boolean(busy)} onClick={makeCover} className="btn btn-secondary">
                {busy === "cover" ? "Creating cover..." : draft.cover ? "Try another" : "Create cover"}
              </button>
              <button type="button" disabled={Boolean(busy)} onClick={loadImages} className="btn btn-secondary">
                {busy === "images" ? "Loading..." : "Use my images"}
              </button>
              {draft.cover && (
                <button type="button" onClick={() => edit({ cover: "" })} className="btn btn-secondary">
                  Remove cover
                </button>
              )}
            </div>
            {images &&
              (images.length ? (
                <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
                  {images.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Use image: ${item.prompt}`}
                      onClick={() => {
                        edit({ cover: item.content });
                        setImages(null);
                      }}
                      className="panel cursor-pointer overflow-hidden hover:border-accent"
                    >
                      <img src={thumbnail(item.content, 240)} alt="" loading="lazy" className="h-24 w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No images yet.</p>
              ))}
          </Step>
        )}

        {ready && (
          <Step number="5" title="Preview" active={next === "save"}>
            <div className="panel max-h-[32rem] overflow-y-auto p-6">
              <PostView title={draft.title} cover={draft.cover} article={draft.article} />
            </div>
            <ToggleRow
              checked={draft.publish}
              onChange={(publish) => edit({ publish })}
              title="Publish to Community"
              description="Your name, title, article and cover become visible to everyone"
            />
            <button
              type="button"
              disabled={Boolean(busy) || !draft.title.trim() || !draft.article.trim()}
              onClick={save}
              className={action("save")}
            >
              {busy === "save" ? "Saving..." : draft.publish ? "Publish post" : "Save post"}
            </button>
          </Step>
        )}
      </div>

    </section>
  );
};

export default ContentStudio;
