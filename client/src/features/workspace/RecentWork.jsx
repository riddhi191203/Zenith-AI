import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api";
import { SectionHeader } from "../../components/Page";
import { formatDate } from "../../utils/creations";
import { WORK, linkTo } from "./work";

// The latest things touched in any tool. Extra to the page, so it stays hidden if it can't load.
const RecentWork = () => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .get("/api/workspace/items")
      .then(({ data }) => setItems(data.items.slice(0, 5)))
      .catch(() => {});
  }, []);

  if (!items.length) return null;
  return (
    <section>
      <SectionHeader
        title="Recent activity"
        action={
          <Link to="/ai/projects/all" className="-mb-2 inline-flex min-h-11 items-center text-sm font-medium text-accent">
            All work
          </Link>
        }
      />
      {items.map((item) => (
        <Link key={`${item.type}-${item.id}`} {...linkTo(item)} className="group flex min-h-11 items-center justify-between gap-4 border-b border-line py-3 last:border-0">
          <span className="line-clamp-1 min-w-0 text-sm font-medium break-all group-hover:text-accent">{item.title || "Untitled"}</span>
          <span className="meta shrink-0">
            {WORK[item.type].label} · {formatDate(item.updated_at)}
          </span>
        </Link>
      ))}
    </section>
  );
};

export default RecentWork;
