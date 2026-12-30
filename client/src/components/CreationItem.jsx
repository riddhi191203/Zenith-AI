import React from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { thumbnail } from "../utils/article";
import { excerpt, formatDate, typeColors, typeIcons, typeLabels } from "../utils/creations";

const Thumb = ({ item, className, size }) =>
  item.type === "image" && item.content ? (
    <img src={thumbnail(item.content, size)} alt="" loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <span className={`flex items-center justify-center text-muted ${className}`}>
      {React.createElement(typeIcons[item.type] || typeIcons.article, { className: "h-4 w-4" })}
    </span>
  );

const Delete = ({ item, onDelete }) => (
  <button
    type="button"
    onClick={() => onDelete(item)}
    aria-label={`Delete: ${item.prompt.slice(0, 80)}`}
    title="Delete"
    className="btn btn-icon btn-ghost hover:text-danger"
  >
    <Trash2 className="h-4 w-4" />
  </button>
);

// One row of history; the item's own page shows and manages it.
const CreationItem = ({ item, onDelete }) => (
  <div className="@container flex items-center gap-2 border-b border-line">
    <Link to={`/ai/projects/${item.id}`} className="group flex min-w-0 flex-1 items-center gap-3 py-3">
      <Thumb item={item} size={96} className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line" />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{item.prompt}</span>
        {item.preview && <span className="line-clamp-1 text-sm text-muted break-all">{excerpt(item.preview)}</span>}
        <span className="meta block @xl:hidden">
          {typeLabels[item.type]} · {formatDate(item.created_at)}
        </span>
      </span>
      <span className="meta hidden w-28 shrink-0 @xl:block">{typeLabels[item.type]}</span>
      <span className="meta hidden w-24 shrink-0 text-right @xl:block">{formatDate(item.created_at)}</span>
    </Link>
    {onDelete && <Delete item={item} onDelete={onDelete} />}
  </div>
);

export const CreationCard = ({ item, onDelete }) => (
  <div className="panel flex min-w-0 flex-col overflow-hidden transition-colors hover:border-muted">
    <Link to={`/ai/projects/${item.id}`} className="group flex flex-1 flex-col">
      {item.type === "image" ? (
        <Thumb item={item} size={480} className="aspect-[4/3] w-full" />
      ) : (
        <span
          aria-hidden="true"
          className={`flex aspect-[4/3] w-full flex-col justify-between gap-3 overflow-hidden p-4 text-white break-words ${typeColors[item.type] || typeColors.article}`}
        >
          {React.createElement(typeIcons[item.type] || typeIcons.article, { className: "h-6 w-6 shrink-0" })}
          <span className="line-clamp-4 text-xl font-semibold leading-7 tracking-tight">{excerpt(item.preview) || item.prompt}</span>
        </span>
      )}
      <span className="block px-3 pt-3 text-sm font-medium break-all group-hover:text-accent">
        <span className="line-clamp-2">{item.prompt}</span>
      </span>
    </Link>
    <div className="flex items-center justify-between gap-2 pl-3 pr-1 pb-1">
      <span className="meta">
        {typeLabels[item.type]} · {formatDate(item.created_at)}
      </span>
      {onDelete && <Delete item={item} onDelete={onDelete} />}
    </div>
  </div>
);

export default CreationItem;
