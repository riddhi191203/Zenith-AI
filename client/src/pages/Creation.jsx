import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Copy, Download, Trash2 } from "lucide-react";
import api from "../lib/api";
import ArticleEditor from "../components/ArticleEditor";
import ConfirmDialog from "../components/ConfirmDialog";
import LoadError from "../components/LoadError";
import Markdown from "../components/Markdown";
import PostView from "../components/PostView";
import PrintButton from "../components/PrintButton";
import PublishDialog from "../components/PublishDialog";
import { RowsSkeleton } from "../components/Skeleton";
import { attachmentUrl, downloadText, headingTitle } from "../utils/article";
import { formatDate, typeLabels } from "../utils/creations";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";

const TextActions = ({ title, text }) => (
  <div className="flex flex-wrap gap-2">
    <button
      type="button"
      onClick={async () => toast.success(await copyToClipboard(text))}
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

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/user/creations/${id}`);
      setError("");
      setItem(data.creation);
      setName(data.creation.prompt);
      setSavedContent(data.creation.content);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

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
      const { data } = await api.post("/api/user/save-article", {
        id: item.id,
        title: item.prompt,
        content: item.content,
      });
      setSavedContent(item.content);
      toast.success(data.message);
    });

  const setPublished = (publish, details) =>
    act(async () => {
      const { data } = await api.post("/api/user/set-publish", { id: item.id, publish, ...details });
      setItem({ ...item, publish });
      toast.success(data.message);
    });

  const remove = () =>
    act(async () => {
      const { data } = await api.delete(`/api/user/creations/${id}`);
      toast.success(data.message);
      navigate("/ai/projects", { replace: true });
    });

  const publishable = item && (item.type === "image" || item.type === "post");

  return (
    <section className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-4xl px-6 py-8 lg:px-12 lg:py-12">
        <Link to="/ai/projects" className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          All projects
        </Link>

        {!item ? (
          error ? (
            <>
              <p className="mt-6 text-sm">{error}</p>
              <LoadError onRetry={load} />
            </>
          ) : (
            <RowsSkeleton />
          )
        ) : (
          <>
            <form onSubmit={rename} className="mt-6 flex gap-2">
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

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-4">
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
                  <button
                    type="button"
                    disabled={item.content === savedContent || !item.content.trim()}
                    onClick={saveArticle}
                    className="btn btn-primary"
                  >
                    {item.content === savedContent ? "Saved" : "Save changes"}
                  </button>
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

              {(item.type === "blog-title" || item.type === "resume-review") && (
                <>
                  <TextActions title={item.prompt} text={item.content} />
                  <div className="panel p-6">
                    <div className="prose prose-neutral max-w-[68ch] text-ink">
                      <Markdown>{item.content}</Markdown>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {dialog === "delete" && (
        <ConfirmDialog title="Delete this item?" confirmLabel="Delete" onConfirm={remove} onClose={() => setDialog("")}>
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
    </section>
  );
};

const Creation = () => {
  const { id } = useParams();
  return <CreationView key={id} id={id} />;
};

export default Creation;
