import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { MessageSquare, Users } from "lucide-react";
import api from "../lib/api";
import LoadError from "../components/LoadError";
import PostActions from "../components/PostActions";
import { CardsSkeleton } from "../components/Skeleton";
import { OptionGroup } from "../components/ToolWorkspace";
import { formatDate } from "../utils/creations";
import { thumbnail } from "../utils/article";
import { inputClass, toolOptions } from "../utils/toolWorkspace";

const sorts = [
  { key: "latest", text: "Latest" },
  { key: "trending", text: "Trending" },
  { key: "liked", text: "Most liked" },
];
const views = [
  { key: "all", text: "All" },
  { key: "saved", text: "Saved" },
  { key: "mine", text: "Mine" },
];
const FILTERS = ["q", "sort", "view", "type", "style", "creator"];

const Card = ({ post, onChange, onTag }) => (
  <article className="flex flex-col">
    <Link
      to={`/ai/community/${post.id}`}
      className="block h-72 overflow-hidden rounded-lg border border-line bg-surface hover:border-ink"
    >
      {post.type === "post" && !post.cover_url ? (
        <p className="p-6 text-2xl font-semibold tracking-tight">{post.caption}</p>
      ) : (
        <img
          src={thumbnail(post.type === "post" ? post.cover_url : post.content, 800)}
          alt={post.caption}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      )}
    </Link>

    <h2 className="mt-3 line-clamp-2 text-sm font-medium">{post.caption}</h2>
    <p className="meta mt-1">
      <Link to={`/ai/community?creator=${post.creator_id}`} className="underline underline-offset-4 hover:text-ink">
        {post.creator_name}
      </Link>{" "}
      · {formatDate(post.published_at)}
      {post.hidden && " · Hidden after reports"}
    </p>
    {post.tags.length > 0 && (
      <p className="mt-1 flex flex-wrap gap-2">
        {post.tags.map((tag) => (
          <button key={tag} type="button" onClick={() => onTag(tag)} className="meta cursor-pointer hover:text-accent">
            #{tag}
          </button>
        ))}
      </p>
    )}

    <div className="mt-3 flex items-center justify-between gap-3">
      <Link to={`/ai/community/${post.id}`} className="meta flex min-h-11 items-center gap-2 hover:text-ink">
        <MessageSquare className="h-4 w-4" /> {post.comment_count} {Number(post.comment_count) === 1 ? "comment" : "comments"}
      </Link>
      <PostActions post={post} onChange={onChange} />
    </div>
  </article>
);

const Community = () => {
  // Filters live in the address, so they can be shared and survive going back.
  const [params, setParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [creator, setCreator] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");
  const latest = useRef(0);
  const query = params.toString();

  const load = useCallback(
    async (nextPage) => {
      const request = ++latest.current;
      setStatus("loading");
      if (nextPage === 1) setPosts([]);
      try {
        const search = new URLSearchParams(query);
        const filters = Object.fromEntries(FILTERS.filter((key) => search.get(key)).map((key) => [key, search.get(key)]));
        const { data } = await api.get("/api/community/posts", { params: { ...filters, page: nextPage } });
        // A slower reply to older filters must not overwrite a newer one.
        if (request !== latest.current) return;
        setPosts((current) => (nextPage === 1 ? data.posts : [...current, ...data.posts]));
        setCreator(data.creator);
        setHasMore(data.hasMore);
        setPage(nextPage);
        setStatus("ready");
      } catch (error) {
        if (request !== latest.current) return;
        setStatus("failed");
        toast.error(error.message);
      }
    },
    [query]
  );

  // Waits for a pause in typing.
  useEffect(() => {
    const timer = setTimeout(() => load(1), 300);
    return () => clearTimeout(timer);
  }, [load]);

  const set = (key, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true }
    );

  const change = (id, changes) =>
    setPosts((current) => current.map((post) => (post.id === id ? { ...post, ...changes } : post)));

  const filtered = ["q", "type", "style", "creator"].some((key) => params.get(key)) || params.get("view");

  return (
    <section className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-6xl px-6 py-8 lg:px-12 lg:py-12">
        <header>
          <h1 className="text-3xl font-semibold tracking-tight">{creator ? creator.name : "Community"}</h1>
          {creator && (
            <p className="mt-2 text-sm text-muted">
              {creator.posts} published ·{" "}
              <button type="button" onClick={() => set("creator", "")} className="cursor-pointer text-accent">
                Show everyone
              </button>
            </p>
          )}
        </header>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <OptionGroup
            options={sorts}
            value={params.get("sort") || "latest"}
            onChange={(item) => set("sort", item.key === "latest" ? "" : item.key)}
            getKey={(item) => item.key}
          />
          <OptionGroup
            options={views}
            value={params.get("view") || "all"}
            onChange={(item) => set("view", item.key === "all" ? "" : item.key)}
            getKey={(item) => item.key}
          />
        </div>

        <div className="mt-3 grid gap-2 border-b border-ink pb-4 sm:grid-cols-[minmax(0,1fr)_10rem_12rem]">
          <input
            type="search"
            aria-label="Search posts"
            maxLength={100}
            value={params.get("q") || ""}
            onChange={(e) => set("q", e.target.value)}
            placeholder="Search captions, tags, people"
            className={inputClass}
          />
          <select aria-label="Content type" value={params.get("type") || ""} onChange={(e) => set("type", e.target.value)} className={inputClass}>
            <option value="">All content</option>
            <option value="image">Images</option>
            <option value="post">Posts</option>
          </select>
          <select aria-label="Image style" value={params.get("style") || ""} onChange={(e) => set("style", e.target.value)} className={inputClass}>
            <option value="">Any style</option>
            {toolOptions.imageStyles.map((style) => (
              <option key={style}>{style}</option>
            ))}
          </select>
        </div>

        {posts.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
              <Card key={post.id} post={post} onChange={(changes) => change(post.id, changes)} onTag={(tag) => set("q", tag)} />
            ))}
          </div>
        )}

        {status === "loading" && <CardsSkeleton />}
        {status === "failed" && <LoadError onRetry={() => load(1)} />}
        {status === "ready" && posts.length === 0 && (
          <div className="py-12">
            <span className="panel mb-4 flex h-12 w-12 items-center justify-center text-muted">
              <Users className="h-5 w-5" />
            </span>
            <h2 className="text-base font-semibold">{filtered ? "Nothing matches" : "No posts yet"}</h2>
            <p className="mt-2 text-sm text-muted">
              {filtered ? "Try different filters." : "Publish an image or article to start the feed."}
            </p>
            {!filtered && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/ai/generate-images" className="btn btn-primary">
                  Create an image
                </Link>
                <Link to="/ai/content-studio" className="btn btn-secondary">
                  Write a post
                </Link>
              </div>
            )}
          </div>
        )}
        {status === "ready" && hasMore && (
          <button type="button" onClick={() => load(page + 1)} className="btn btn-secondary mt-8">
            Load more
          </button>
        )}
      </div>
    </section>
  );
};

export default Community;
