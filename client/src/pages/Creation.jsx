import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Copy, Download, Trash2 } from "lucide-react";
import api from "../lib/api";
import ArticleEditor from "../components/ArticleEditor";
import ConfirmDialog from "../components/ConfirmDialog";
import LoadError from "../components/LoadError";
import { BackLink, Page } from "../components/Page";
import Markdown from "../components/Markdown";
import PostView from "../components/PostView";
import PrintButton from "../components/PrintButton";
import PublishDialog from "../components/PublishDialog";
import { RowsSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/auth";
import { attachmentUrl, downloadText, headingTitle } from "../utils/article";
import { formatDate, typeLabels } from "../utils/creations";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";

const TextActions = ({ title, text }) => (
  <div className="flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() => copyToClipboard(text)}
      className="btn btn-secondary"
    >
      <Copy className="h-4 w-4" /> Copy
    </button>
    <button type="button" onClick={() => downloadText(title, text)} className="btn btn-secondary">
      <Download className="h-4 w-4" /> Markdown
    </button>
    <PrintButton article={text} />
  </div>
);

// Keyed by id, so opening another item starts fresh.
const CreationView = ({ id }) => {
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [savedContent, setSavedContent] = useState("");
  const [dialog, setDialog] = useState("");
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  // Where unsaved edits wait, so leaving the page or closing the tab doesn't lose them.
  const editKey = `zenith:edit:${user?.id}:${id}`;

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/user/creations/${id}`);
      setError("");
      const { creation } = data;
      const kept = creation.type === "article" ? localStorage.getItem(editKey) : null;
      setItem(kept ? { ...creation, content: kept } : creation);
      setName(data.creation.prompt);
      setSavedContent(data.creation.content);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [id, editKey]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (item?.type !== "article") return;
    try {
      if (item.content === savedContent) localStorage.removeItem(editKey);
      else localStorage.setItem(editKey, item.content);
    } catch {
      // Storage can be full or blocked; editing still works.
    }
  }, [item, savedContent, editKey]);

  const act = async (task) => {
    try {
      await task();
    } catch (actError) {
      toast.error(actError.message);
    }
  };

  const rename = (event) => {
    event.preventDefault();
    act(async () => {
      const { data } = await api.patch(`/api/user/creations/${id}`, { title: name });
      setItem({ ...item, prompt: name.trim() });
      toast.success(data.message);
    });
  };

  const saveArticle = () =>
    act(async () => {
      setSaving(true);
      const { data } = await api.post("/api/user/save-article", {
        id: item.id,
        title: item.prompt,
        content: item.content,
      });
      setSavedContent(item.content);
      toast.success(data.message);
    }).finally(() => setSaving(false));

  const setPublished = (publish, details) =>
    act(async () => {
      const { data } = await api.post("/api/user/set-publish", { id: item.id, publish, ...details });
      setItem({ ...item, publish });
      toast.success(data.message);
    });

  const remove = () =>
    act(async () => {
      const { data } = await api.delete(`/api/user/creations/${id}`);
      localStorage.removeItem(editKey);
      toast.success(data.message);
      navigate("/ai/projects", { replace: true });
    });

  const publishable = item && (item.type === "image" || item.type === "post");

  return (
    <Page>
        <BackLink to="/ai/projects">All projects</BackLink>

        {!item ? (
          error ? (
            <>
              <LoadError onRetry={load} message={error} />
            </>
          ) : (
            <RowsSkeleton />
          )
        ) : (
          <>
            {/* The name below is editable, so the heading is for screen readers. */}
            <h1 className="sr-only">{item.prompt}</h1>
            <form onSubmit={rename} className="mt-2 flex gap-2">
              <input
                required
                aria-label="Name"
                maxLength={200}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
              <button disabled={!name.trim() || name === item.prompt} className="btn btn-secondary">
                Rename
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <p className="meta">
                {typeLabels[item.type]} · {formatDate(item.created_at)}
                {publishable && (item.publish ? " · Public" : " · Private")}
                {item.hidden && " · Hidden after reports"}
              </p>
              <div className="flex flex-wrap gap-2">
                {publishable && item.publish && (
                  <Link to={`/ai/community/${item.id}`} className="btn btn-secondary">
                    View post
                  </Link>
                )}
                {publishable && (
                  <button
                    type="button"
                    onClick={() => (item.publish ? setPublished(false) : setDialog("publish"))}
                    className="btn btn-secondary"
                  >
                    {item.publish ? "Remove from Community" : "Publish to Community"}
                  </button>
                )}
                <button type="button" onClick={() => setDialog("delete")} className="btn btn-secondary text-danger">
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {item.type === "article" && (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={saving || item.content === savedContent || !item.content.trim()}
                      onClick={saveArticle}
                      className="btn btn-primary"
                    >
                      {saving ? "Saving…" : item.content === savedContent ? "Saved" : "Save changes"}
                    </button>
                    {item.content !== savedContent && (
                      <>
                        <button type="button" disabled={saving} onClick={() => setDialog("discard")} className="btn btn-secondary">
                          Discard changes
                        </button>
                        <p role="status" className="text-sm text-warning">
                          Unsaved changes, kept in this browser.
                        </p>
                      </>
                    )}
                  </div>
                  <ArticleEditor
                    title={headingTitle(item.content) ? undefined : item.prompt}
                    value={item.content}
                    onChange={(content) => setItem({ ...item, content })}
                    topic={item.prompt.slice(0, 1000)}
                  />
                </>
              )}

              {item.type === "post" && (
                <>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => downloadText(item.prompt, `# ${item.prompt}\n\n${item.content}`)}
                      className="btn btn-secondary"
                    >
                      <Download className="h-4 w-4" /> Markdown
                    </button>
                    <PrintButton title={item.prompt} cover={item.cover_url} article={item.content} />
                  </div>
                  <div className="panel p-6">
                    <PostView title={item.prompt} cover={item.cover_url} article={item.content} />
                  </div>
                </>
              )}

              {item.type === "image" && (
                <>
                  <a href={attachmentUrl(item.content)} className="btn btn-secondary">
                    <Download className="h-4 w-4" /> Download
                  </a>
                  <img src={item.content} alt={item.prompt} className="panel max-h-[32rem] w-full object-contain p-2" />
                </>
              )}

              {item.type === "prompt" && (
                <>
                  <TextActions title={item.prompt} text={item.content} />
                  <pre className="panel whitespace-pre-wrap break-words p-4 font-sans text-sm leading-6">{item.content}</pre>
                </>
              )}

              {(item.type === "blog-title" || item.type === "resume-review") && (
                <>
                  <TextActions title={item.prompt} text={item.content} />
                  <div className="panel p-6">
                    <div className="prose max-w-[68ch] break-words">
                      <Markdown>{item.content}</Markdown>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}

      {dialog === "discard" && (
        <ConfirmDialog
          danger
          title="Discard your changes?"
          confirmLabel="Discard"
          onConfirm={() => setItem({ ...item, content: savedContent })}
          onClose={() => setDialog("")}
        >
          <p>The article goes back to the last saved version.</p>
        </ConfirmDialog>
      )}

      {dialog === "delete" && (
        <ConfirmDialog danger title="Delete this item?" confirmLabel="Delete" onConfirm={remove} onClose={() => setDialog("")}>
          <p>"{item.prompt.slice(0, 120)}" will be removed for good. This can't be undone.</p>
        </ConfirmDialog>
      )}

      {dialog === "publish" && (
        <PublishDialog
          image={item.type === "image" ? item.content : item.cover_url}
          description={item.prompt}
          onPublish={(details) => setPublished(true, details)}
          onClose={() => setDialog("")}
        />
      )}
    </Page>
  );
};

const Creation = () => {
  const { id } = useParams();
  return <CreationView key={id} id={id} />;
};

export default Creation;
