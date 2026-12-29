import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { formatDate, typeLabels } from "../utils/creations";

// One row of history; the item's own page shows and manages it.
const CreationItem = ({ item }) => (
  <Link
    to={`/ai/projects/${item.id}`}
    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-4 hover:text-accent sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]"
  >
    <span className="min-w-0">
      <span className="line-clamp-2 text-sm font-medium">{item.prompt}</span>
      <span className="meta mt-1 block sm:hidden">
        {typeLabels[item.type]} · {formatDate(item.created_at)}
      </span>
    </span>
    <span className="meta hidden sm:block">{typeLabels[item.type]}</span>
    <span className="meta hidden sm:block">{formatDate(item.created_at)}</span>
    <ChevronRight className="h-4 w-4 text-muted" />
  </Link>
);

export default CreationItem;
