import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import LoadError from "../components/LoadError";
import { BackLink, Page } from "../components/Page";
import PostActions from "../components/PostActions";
import PostView from "../components/PostView";
import { RowsSkeleton } from "../components/Skeleton";
import { Field } from "../components/ToolWorkspace";
import { parseTags } from "../utils/community";
import { formatDate } from "../utils/creations";
import { inputClass } from "../utils/toolWorkspace";

const reasons = ["Spam", "Offensive or hateful", "Sexual or violent", "Copied from someone else", "Other"];

const CreatorLink = ({ id, name }) => (
  <Link to={`/ai/community?creator=${id}`} className="-my-2 inline-block py-2 underline underline-offset-4 hover:text-ink">
    {name}
  </Link>
);

const PostPage = ({ id }) => {
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(null);
  const [dialog, setDialog] = useState("");
  const [doomed, setDoomed] = useState(null);
  const [reason, setReason] = useState(reasons[0]);
  const base = `/api/community/posts/${id}`;

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(base);
      setPost(data.post);
      setComments(data.comments);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [base]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (task) => {
    setBusy(true);
    try {
      await task();
    } catch (actError) {
      toast.error(actError.message);
    } finally {
      setBusy(false);
    }
  };

  const comment = (event) => {
    event.preventDefault();
    act(async () => {
      await api.post(`${base}/comments`, { text });
      setText("");
      await load();
    });
  };

  const removeComment = (commentId) =>
    act(async () => {
      await api.delete(`/api/community/comments/${commentId}`);
      await load();
    });

  const saveDetails = (event) => {
    event.preventDefault();
    act(async () => {
      const { data } = await api.patch(base, { caption: edit.caption, tags: parseTags(edit.tags) });
      toast.success(data.message);
      setEdit(null);
      await load();
    });
  };

  const unpublish = () =>
    act(async () => {
      const { data } = await api.post("/api/user/set-publish", { id: post.id, publish: false });
      toast.success(data.message);
      navigate("/ai/community", { replace: true });
    });

  const report = () =>
    act(async () => {
      const { data } = await api.post(`${base}/report`, { reason });
      toast.success(data.message);
    });

  return (
    <Page width="narrow">
        <BackLink to="/ai/community">Community</BackLink>

        {!post ? (
          error ? (
            <>
              <LoadError onRetry={load} message={error} />
            </>
          ) : (
            <RowsSkeleton />
          )
        ) : (
          <>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight break-words">{post.caption}</h1>
            <p className="meta mt-2">
              <CreatorLink id={post.creator_id} name={post.creator_name} /> · {formatDate(post.published_at)}
              {post.tags.length > 0 && ` · ${post.tags.map((tag) => `#${tag}`).join(" ")}`}
            </p>
            {post.hidden && <p className="mt-2 text-sm text-danger">Hidden from others after several reports.</p>}

            <div className="mt-6">
              {post.type === "image" ? (
                <img src={post.content} alt={post.caption} className="panel w-full object-contain p-2" />
              ) : (
                <div className="panel p-6">
                  <PostView cover={post.cover_url} article={post.content} />
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <PostActions post={post} onChange={(changes) => setPost({ ...post, ...changes })} />
              {post.mine ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEdit({ caption: post.caption, tags: post.tags.join(", ") })}
                    className="btn btn-secondary"
                  >
                    Edit caption
                  </button>
                  <button type="button" onClick={() => setDialog("remove")} className="btn btn-secondary">
                    Remove post
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setDialog("report")} className="btn btn-secondary">
                  Report
                </button>
              )}
            </div>

            {edit && (
              <form onSubmit={saveDetails} className="panel mt-4 space-y-4 p-4">
                <Field label="Caption">
                  <input
                    maxLength={200}
                    value={edit.caption.slice(0, 200)}
                    onChange={(e) => setEdit({ ...edit, caption: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="Tags (up to 5, comma separated)">
                  <input
                    maxLength={160}
                    value={edit.tags}
                    onChange={(e) => setEdit({ ...edit, tags: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <div className="flex gap-2">
                  <button disabled={busy} className="btn btn-primary">
                    Save
                  </button>
                  <button type="button" onClick={() => setEdit(null)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <h2 className="mt-12 border-b border-line pb-3 text-sm font-semibold">
              Comments ({comments.length})
            </h2>
            <ul>
              {comments.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 border-b border-line py-3">
                  <div className="min-w-0">
                    <p className="meta">
                      <CreatorLink id={item.creator_id} name={item.creator_name} /> · {formatDate(item.created_at)}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">{item.body}</p>
                  </div>
                  {item.removable && (
                    <button type="button" disabled={busy} aria-label={`Delete comment by ${item.creator_name}`} onClick={() => setDoomed(item.id)} className="btn btn-secondary">
                      Delete
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <form onSubmit={comment} className="mt-4 space-y-2">
              <textarea
                rows={3}
                required
                maxLength={500}
                aria-label="Your comment"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a comment"
                className={`${inputClass} resize-none`}
              />
              <button disabled={busy || !text.trim()} className="btn btn-primary">
                Comment
              </button>
            </form>
          </>
        )}

      {doomed && (
        <ConfirmDialog
          danger
          title="Delete this comment?"
          confirmLabel="Delete"
          onConfirm={() => removeComment(doomed)}
          onClose={() => setDoomed(null)}
        >
          <p>This can't be undone.</p>
        </ConfirmDialog>
      )}
      {dialog === "remove" && (
        <ConfirmDialog danger title="Remove this post?" confirmLabel="Remove" onConfirm={unpublish} onClose={() => setDialog("")}>
          <p>It leaves the Community. It stays in your Projects.</p>
        </ConfirmDialog>
      )}
      {dialog === "report" && (
        <ConfirmDialog title="Report this post" confirmLabel="Report" onConfirm={report} onClose={() => setDialog("")}>
          <Field label="Reason">
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass}>
              {reasons.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
        </ConfirmDialog>
      )}
    </Page>
  );
};

// Keyed by id, so opening another post starts fresh.
const Post = () => {
  const { id } = useParams();
  return <PostPage key={id} id={id} />;
};

export default Post;
