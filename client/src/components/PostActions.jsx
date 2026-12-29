import { useState } from "react";
import toast from "react-hot-toast";
import { Bookmark, Heart, Share2 } from "lucide-react";
import api from "../lib/api";
import { copyToClipboard } from "../utils/toolWorkspace";

// Like, save and share; the same buttons on the feed and on the post.
const PostActions = ({ post, onChange }) => {
  const [busy, setBusy] = useState(false);

  const send = async (action, apply) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/api/community/posts/${post.id}/${action}`);
      onChange(apply(data));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const link = `${window.location.origin}/ai/community/${post.id}`;
    try {
      toast.success(await copyToClipboard(link, "Link copied"));
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        aria-label="Like"
        aria-pressed={post.liked}
        onClick={() => send("like", (data) => ({ liked: data.liked, like_count: data.like_count }))}
        className="btn btn-secondary"
      >
        <Heart className={`h-4 w-4 ${post.liked ? "fill-accent text-accent" : "text-muted"}`} />
        <span className="font-mono tabular-nums">{post.like_count}</span>
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label="Save"
        aria-pressed={post.saved}
        onClick={() => send("bookmark", (data) => ({ saved: data.saved }))}
        className="btn btn-secondary w-11 px-0"
      >
        <Bookmark className={`h-4 w-4 ${post.saved ? "fill-accent text-accent" : "text-muted"}`} />
      </button>
      <button type="button" aria-label="Share" onClick={share} className="btn btn-secondary w-11 px-0">
        <Share2 className="h-4 w-4 text-muted" />
      </button>
    </div>
  );
};

export default PostActions;
