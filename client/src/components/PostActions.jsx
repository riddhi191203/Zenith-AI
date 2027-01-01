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
    await copyToClipboard(link, "Link copied");
  };

  return (
    <div className="flex gap-1">
      <button
        type="button"
        disabled={busy}
        aria-label={`${post.like_count} ${post.like_count === 1 ? "like" : "likes"}. Like: ${post.caption}`}
        aria-pressed={post.liked}
        onClick={() => send("like", (data) => ({ liked: data.liked, like_count: data.like_count }))}
        className="btn btn-ghost px-3"
      >
        <Heart className={`h-4 w-4 ${post.liked ? "fill-accent text-accent" : "text-muted"}`} />
        <span className="font-mono tabular-nums">{post.like_count}</span>
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label={`Save: ${post.caption}`}
        aria-pressed={post.saved}
        onClick={() => send("bookmark", (data) => ({ saved: data.saved }))}
        className="btn btn-ghost btn-icon"
      >
        <Bookmark className={`h-4 w-4 ${post.saved ? "fill-accent text-accent" : "text-muted"}`} />
      </button>
      <button type="button" aria-label={`Share: ${post.caption}`} onClick={share} className="btn btn-ghost btn-icon">
        <Share2 className="h-4 w-4 text-muted" />
      </button>
    </div>
  );
};

export default PostActions;
