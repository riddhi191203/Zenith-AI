import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Pencil, RefreshCw, Star } from "lucide-react";
import api from "../lib/api";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";

// Search results usually cut titles off after about 60 characters.
const SEO_LIMIT = 60;

const TitleCards = ({ titles, selected, favourites, request, onSelect, onChange, onFavourite, children }) => {
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);

  const replace = (index, next) => {
    const updated = titles.map((title, i) => (i === index ? next : title));
    if (titles[index] === selected) onSelect(next);
    onChange(updated);
  };

  const regenerate = async (index) => {
    setBusy(index);
    try {
      const { data } = await api.post("/api/ai/generate-blog-title", {
        ...request,
        count: 1,
        exclude: titles,
        draft: true,
      });
      replace(index, data.titles[0]);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <ul className="space-y-2">
      {titles.map((title, index) => {
        const chosen = title === selected;
        const favourite = favourites.includes(title);

        return (
          <li key={index} className={`rounded-lg border bg-surface p-3 ${chosen ? "border-accent" : "border-line"}`}>
            {editing === index ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const next = new FormData(e.target).get("title").trim();
                  if (next) replace(index, next);
                  setEditing(null);
                }}
                className="flex gap-2"
              >
                <input name="title" aria-label="Title" autoFocus maxLength={200} defaultValue={title} className={inputClass} />
                <button className="btn btn-secondary">Done</button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(title)}
                aria-pressed={chosen}
                className="block w-full cursor-pointer text-left text-sm font-medium"
              >
                {title}
              </button>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-1">
              <span className="meta mr-auto">
                {title.length} chars{title.length > SEO_LIMIT ? " · long for search" : ""}
              </span>
              <button
                type="button"
                aria-label="Favourite"
                aria-pressed={favourite}
                onClick={() => onFavourite(title)}
                className="btn w-11 px-0 text-muted hover:text-ink"
              >
                <Star className={`h-4 w-4 ${favourite ? "fill-accent text-accent" : ""}`} />
              </button>
              <button
                type="button"
                aria-label="Copy title"
                onClick={async () => toast.success(await copyToClipboard(title, "Title copied"))}
                className="btn w-11 px-0 text-muted hover:text-ink"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Edit title"
                onClick={() => setEditing(index)}
                className="btn w-11 px-0 text-muted hover:text-ink"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Replace with a new title"
                disabled={busy !== null}
                onClick={() => regenerate(index)}
                className="btn w-11 px-0 text-muted hover:text-ink"
              >
                <RefreshCw className={`h-4 w-4 ${busy === index ? "animate-spin" : ""}`} />
              </button>
            </div>

            {chosen && children && <div className="mt-2 flex flex-wrap gap-2 border-t border-line pt-3">{children}</div>}
          </li>
        );
      })}
    </ul>
  );
};

export default TitleCards;
