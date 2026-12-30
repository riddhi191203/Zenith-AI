import { useState } from "react";
import toast from "react-hot-toast";
import { Copy, Pencil, RefreshCw, Star } from "lucide-react";
import api from "../lib/api";
import { copyToClipboard, inputClass } from "../utils/toolWorkspace";

// Search results usually cut titles off after about 60 characters.
const SEO_LIMIT = 60;

// One divided list: titles are short, so a card each would waste the space.
const TitleCards = ({ titles, selected, favourites, request, onSelect, onChange, onFavourite, children }) => {
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);

  if (!titles.length) return null;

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

  const action = "btn btn-icon btn-ghost";

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
      {titles.map((title, index) => {
        const chosen = title === selected;
        const favourite = favourites.includes(title);

        return (
          <li key={index} className={`@container px-3 py-2 ${chosen ? "bg-accent-soft" : ""}`}>
            <div className="@lg:flex @lg:items-center @lg:gap-3">
            {editing === index ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const next = new FormData(e.target).get("title").trim();
                  if (next) replace(index, next);
                  setEditing(null);
                }}
                className="flex min-w-0 flex-1 gap-2"
              >
                <input name="title" aria-label="Title" autoFocus maxLength={200} defaultValue={title} className={inputClass} />
                <button className="btn btn-secondary">Done</button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => onSelect(title)}
                aria-pressed={chosen}
                className="block min-h-8 w-full min-w-0 flex-1 cursor-pointer text-left text-sm font-medium break-words"
              >
                {title}
              </button>
            )}

            <div className="flex shrink-0 flex-wrap items-center">
              <span className="meta mr-auto @lg:mr-2">
                {title.length} chars{title.length > SEO_LIMIT ? " · long for search" : ""}
              </span>
              <button
                type="button"
                aria-label={`Favourite: ${title}`}
                title="Favourite"
                aria-pressed={favourite}
                onClick={() => onFavourite(title)}
                className={action}
              >
                <Star className={`h-4 w-4 ${favourite ? "fill-accent text-accent" : ""}`} />
              </button>
              <button
                type="button"
                aria-label={`Copy title: ${title}`}
                title="Copy title"
                onClick={() => copyToClipboard(title, "Title copied")}
                className={action}
              >
                <Copy className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`Edit title: ${title}`} title="Edit title" onClick={() => setEditing(index)} className={action}>
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`Replace with a new title: ${title}`}
                title="Replace with a new title"
                disabled={busy !== null}
                onClick={() => regenerate(index)}
                className={action}
              >
                <RefreshCw className={`h-4 w-4 ${busy === index ? "animate-spin" : ""}`} />
              </button>
            </div>
            </div>

            {chosen && children && <div className="flex flex-wrap gap-2 py-2">{children}</div>}
          </li>
        );
      })}
    </ul>
  );
};

export default TitleCards;
