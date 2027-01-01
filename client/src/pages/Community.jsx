import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageSquare, Users } from "lucide-react";
import api from "../lib/api";
import LoadError from "../components/LoadError";
import PostActions from "../components/PostActions";
import { CardsSkeleton } from "../components/Skeleton";
import { EmptyState, Page, PageHeader } from "../components/Page";
import { OptionGroup } from "../components/ToolWorkspace";
import { excerpt, formatDate } from "../utils/creations";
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

const Card = ({ post, onChange, onTag }) => {
  // Without a cover the tile is the caption, so it isn't printed a second time.
  const textTile = post.type === "post" && !post.cover_url;
  return (
  <article className="panel flex flex-col overflow-hidden">
    <Link
      to={`/ai/community/${post.id}`}
      className="block h-64 overflow-hidden border-b border-line hover:opacity-90"
    >
      {textTile ? (
        <div className="h-full overflow-hidden p-5 break-words">
          <p className="line-clamp-3 font-display text-xl font-semibold leading-7 tracking-tight">{post.caption}</p>
          <p className="mt-3 line-clamp-5 text-sm leading-6 text-muted">{excerpt(post.content)}</p>
        </div>
      ) : (
        <img
          src={thumbnail(post.type === "post" ? post.cover_url : post.content, 800)}
          alt={post.caption}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      )}
    </Link>

    <div className="flex flex-1 flex-col px-5 pb-2">
    <h2 className={textTile ? "sr-only" : "mt-4 line-clamp-2 text-lg font-semibold tracking-tight break-words"}>{post.caption}</h2>
    <p className={`meta ${textTile ? "mt-3" : "mt-1"}`}>
      <Link to={`/ai/community?creator=${post.creator_id}`} className="-my-2 inline-block py-2 underline underline-offset-4 hover:text-ink">
        {post.creator_name}
      </Link>{" "}
      · {formatDate(post.published_at)}
      {post.hidden && " · Hidden after reports"}
    </p>
    {post.tags.length > 0 && (
      <p className="mt-1 flex flex-wrap gap-2">
        {post.tags.map((tag) => (
          <button key={tag} type="button" onClick={() => onTag(tag)} className="meta -my-1 cursor-pointer py-1 hover:text-accent">
            #{tag}
          </button>
        ))}
      </p>
    )}

    <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-2">
      <Link to={`/ai/community/${post.id}`} aria-label={`${post.comment_count} ${Number(post.comment_count) === 1 ? "comment" : "comments"} on ${post.caption}`} className="meta flex min-h-11 items-center gap-2 hover:text-ink">
        <MessageSquare className="h-4 w-4" /> {post.comment_count} {Number(post.comment_count) === 1 ? "comment" : "comments"}
      </Link>
      <PostActions post={post} onChange={onChange} />
    </div>
    </div>
  </article>
  );
};

const Community = () => {
  // Filters live in the address, so they can be shared and survive going back.
  const [params, setParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [creator, setCreator] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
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
        setError(error.message);
        setStatus("failed");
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
    <Page width="wide">
        <PageHeader title={creator ? creator.name : "Community"} description={creator ? undefined : "Images and posts people have published."}>
          {creator && (
            <p className="mt-1 text-sm text-muted">
              {creator.posts} published ·{" "}
              <button type="button" onClick={() => set("creator", "")} className="cursor-pointer text-accent">
                Show everyone
              </button>
            </p>
          )}
        </PageHeader>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <OptionGroup
            label="Sort"
            options={sorts}
            value={params.get("sort") || "latest"}
            onChange={(item) => set("sort", item.key === "latest" ? "" : item.key)}
            getKey={(item) => item.key}
          />
          <OptionGroup
            label="Show"
            options={views}
            value={params.get("view") || "all"}
            onChange={(item) => set("view", item.key === "all" ? "" : item.key)}
            getKey={(item) => item.key}
          />
        </div>

        <div className="mt-3 grid gap-2 border-b border-line pb-6 sm:grid-cols-[minmax(0,1fr)_10rem_12rem]">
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
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {posts.map((post) => (
              <Card key={post.id} post={post} onChange={(changes) => change(post.id, changes)} onTag={(tag) => set("q", tag)} />
            ))}
          </div>
        )}

        {status === "loading" && <CardsSkeleton />}
        {status === "failed" && <LoadError onRetry={() => load(1)} message={error} />}
        {status === "ready" && posts.length === 0 && (
          <EmptyState
            boxed
            icon={Users}
            title={filtered ? "Nothing matches" : "No posts yet"}
            description={filtered ? "Try different filters." : "Publish an image or article to start the feed."}
          >
            {filtered ? (
              <button type="button" onClick={() => setParams({}, { replace: true })} className="btn btn-secondary">
                Clear filters
              </button>
            ) : (
              <>
                <Link to="/ai/generate-images" className="btn btn-primary">
                  Create an image
                </Link>
                <Link to="/ai/content-studio" state={{ fresh: true }} className="btn btn-secondary">
                  Write a post
                </Link>
              </>
            )}
          </EmptyState>
        )}
        {status === "ready" && hasMore && (
          <button type="button" onClick={() => load(page + 1)} className="btn btn-secondary mt-8">
            Load more
          </button>
        )}
    </Page>
  );
};

export default Community;
