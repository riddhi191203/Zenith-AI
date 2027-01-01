import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LoadError from "../../components/LoadError";
import { Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import SocialNav from "./SocialNav";
import { dayKey, monthDays, timeZone } from "./social";
import { useDrafts } from "./useDrafts";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const time = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

const SocialCalendar = () => {
  const { drafts, error, load } = useDrafts();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  const byDay = {};
  for (const draft of (drafts || []).filter((item) => item.scheduled_at).sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))) {
    (byDay[dayKey(new Date(draft.scheduled_at))] ||= []).push(draft);
  }
  const days = monthDays(month.getFullYear(), month.getMonth());
  const inMonth = (day) => day.getMonth() === month.getMonth();
  const count = days.filter(inMonth).reduce((sum, day) => sum + (byDay[dayKey(day)]?.length || 0), 0);
  const today = dayKey(new Date());
  const step = (by) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const unplanned = (drafts || []).filter((draft) => !draft.scheduled_at).length;

  return (
    <Page>
      <PageHeader title="Calendar" description={`Planned posts, in your time zone (${timeZone()}). Nothing is published for you.`}>
        <SocialNav />
      </PageHeader>

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !drafts ? (
        <RowsSkeleton />
      ) : (
        <>
          <div className="mt-6 flex items-center gap-2">
            <h2 className="mr-auto text-lg font-semibold">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
            <button type="button" aria-label="Previous month" onClick={() => step(-1)} className="btn btn-icon btn-secondary">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))} className="btn btn-secondary">
              Today
            </button>
            <button type="button" aria-label="Next month" onClick={() => step(1)} className="btn btn-icon btn-secondary">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <p role="status" className="meta mt-2">
            {count} planned this month
            {unplanned > 0 && (
              <>
                {" · "}
                <Link to="/ai/social/drafts?when=unplanned" className="underline">
                  {unplanned} not planned
                </Link>
              </>
            )}
          </p>

          {/* A grid on wide screens; on phones, only the days that have something. */}
          <div aria-hidden="true" className="mt-4 hidden grid-cols-7 gap-px md:grid">
            {weekdays.map((name) => (
              <span key={name} className="meta px-2">
                {name}
              </span>
            ))}
          </div>
          <ol className="mt-1 gap-px md:grid md:grid-cols-7 md:overflow-hidden md:rounded-lg md:border md:border-line md:bg-line">
            {days.map((day) => {
              const key = dayKey(day);
              const posts = byDay[key] || [];
              return (
                <li key={key} className={`min-w-0 p-2 max-md:border-b max-md:border-line md:min-h-28 ${inMonth(day) && posts.length ? "" : "max-md:hidden"} ${inMonth(day) ? "bg-surface" : "bg-canvas"}`}>
                  <span className={`meta ${key === today ? "font-semibold text-accent" : ""}`}>
                    <span className="md:hidden">{day.toLocaleDateString(undefined, { weekday: "short", month: "short" })} </span>
                    {day.getDate()}
                    {key === today && <span className="sr-only"> (today)</span>}
                  </span>
                  <ul className="mt-1 space-y-1">
                    {posts.map((draft) => (
                      <li key={draft.id}>
                        <Link to={`/ai/social/drafts/${draft.id}`} className="block rounded-md bg-accent-soft p-1.5 text-xs text-ink hover:underline">
                          <span className="block font-medium">
                            {time(draft.scheduled_at)} {draft.platform}
                          </span>
                          <span className="line-clamp-2 break-words">{draft.body || "Empty draft"}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
          {count === 0 && <p className="py-6 text-sm text-muted md:hidden">Nothing planned this month.</p>}
        </>
      )}
    </Page>
  );
};

export default SocialCalendar;
