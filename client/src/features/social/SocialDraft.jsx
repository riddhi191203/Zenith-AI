import { useCallback } from "react";
import { useParams } from "react-router-dom";
import api from "../../lib/api";
import { useAutosave } from "../../utils/useAutosave";
import LoadError from "../../components/LoadError";
import { BackLink, Page } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field, ResultAction } from "../../components/ToolWorkspace";
import { copyToClipboard, inputClass } from "../../utils/toolWorkspace";
import { LIMITS, PLATFORMS, fromLocalInput, length, timeZone, toLocalInput } from "./social";

const pick = ({ platform, campaign, body, scheduled_at }) => ({ platform, campaign, body, scheduledAt: scheduled_at });

const Editor = ({ id }) => {
  const load = useCallback(async () => pick((await api.get(`/api/social/drafts/${id}`)).data.draft), [id]);
  const save = useCallback((draft) => api.patch(`/api/social/drafts/${id}`, draft), [id]);
  const { value: draft, change, error, reload, flush, failed, label } = useAutosave(load, save);

  return (
    <Page width="narrow">
      <BackLink to="/ai/social/drafts">All drafts</BackLink>
      <h1 className="text-3xl font-semibold tracking-tight">Edit draft</h1>

      {error ? (
        <LoadError onRetry={reload} message={error} />
      ) : !draft ? (
        <RowsSkeleton />
      ) : (
        <div className="panel mt-6 space-y-4 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Platform">
              <select value={draft.platform} onChange={(e) => change({ platform: e.target.value })} className={inputClass}>
                {PLATFORMS.map((platform) => (
                  <option key={platform}>{platform}</option>
                ))}
              </select>
            </Field>
            <Field label="Campaign">
              <input maxLength={60} value={draft.campaign} onChange={(e) => change({ campaign: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Post">
            <textarea rows={10} maxLength={5000} value={draft.body} onChange={(e) => change({ body: e.target.value })} className={inputClass} />
          </Field>
          <p className={`meta ${length(draft.body) > LIMITS[draft.platform] ? "text-danger" : ""}`}>
            {length(draft.body)} / {LIMITS[draft.platform]} characters for {draft.platform}
          </p>
          <Field label={`Planned for (${timeZone()})`}>
            <input type="datetime-local" value={toLocalInput(draft.scheduledAt)} onChange={(e) => change({ scheduledAt: fromLocalInput(e.target.value) })} className={inputClass} />
          </Field>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <p role="status" className={`mr-auto text-sm ${failed ? "text-danger" : "text-muted"}`}>
              {label}
            </p>
            {failed && (
              <button type="button" onClick={flush} className="btn btn-secondary">
                Try again
              </button>
            )}
            {draft.scheduledAt && (
              <button type="button" onClick={() => change({ scheduledAt: null })} className="btn btn-ghost">
                Clear date
              </button>
            )}
            <ResultAction onClick={() => copyToClipboard(draft.body)} />
          </div>
        </div>
      )}
    </Page>
  );
};

// Keyed by id, so another draft starts fresh.
const SocialDraft = () => {
  const { id } = useParams();
  return <Editor key={id} id={id} />;
};

export default SocialDraft;
