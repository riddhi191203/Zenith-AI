// Platform limits, searching, the calendar and exports. Nothing here talks to the server.
export const PLATFORMS = ["Instagram", "LinkedIn", "X"];
export const LIMITS = { Instagram: 2200, LinkedIn: 3000, X: 280 };

// Counts emoji and other wide characters once. X itself weighs some of them double.
export const length = (text) => [...text].length;

export const newKey = () => `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const pad = (number) => String(number).padStart(2, "0");

// A day and time as this device sees them. The server stores the exact moment.
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const toLocalInput = (iso) => {
  if (!iso) return "";
  const date = new Date(iso);
  return `${dayKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);
export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const formatWhen = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

// Six weeks at most, starting on Monday, as Dates; only the weeks the month touches.
export const monthDays = (year, month) => {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: Math.ceil((lead + count) / 7) * 7 }, (_, index) => new Date(year, month, index - lead + 1));
};

export const filterDrafts = (drafts, { q = "", platform = "", campaign = "", when = "" }) => {
  const needle = q.trim().toLowerCase();
  return drafts.filter(
    (draft) =>
      (!needle || `${draft.body} ${draft.campaign}`.toLowerCase().includes(needle)) &&
      (!platform || draft.platform === platform) &&
      (!campaign || draft.campaign === campaign) &&
      (!when || (when === "planned") === Boolean(draft.scheduled_at))
  );
};

// A leading quote stops spreadsheets running a cell as a formula.
const cell = (value) => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
};

export const toCsv = (drafts) =>
  [
    ["Platform", "Campaign", "Planned for", "Text"],
    ...drafts.map((draft) => [draft.platform, draft.campaign, draft.scheduled_at || "", draft.body]),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");

export const toMarkdown = (drafts) =>
  drafts
    .map((draft) => {
      const about = [draft.campaign, draft.scheduled_at && `planned for ${formatWhen(draft.scheduled_at)}`].filter(Boolean).join(", ");
      return `## ${draft.platform}${about ? ` (${about})` : ""}\n\n${draft.body}`;
    })
    .join("\n\n---\n\n");
