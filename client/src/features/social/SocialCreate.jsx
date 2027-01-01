import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Megaphone } from "lucide-react";
import api from "../../lib/api";
import { Field, OptionGroup, ResultAction, ToolWorkspace } from "../../components/ToolWorkspace";
import { copyToClipboard, inputClass, toolOptions } from "../../utils/toolWorkspace";
import { useStoredState } from "../../utils/useStoredState";
import { useIncoming } from "../../utils/useIncoming";
import { Social } from "../../components/Screens";
import SocialNav from "./SocialNav";
import { LIMITS, PLATFORMS, length } from "./social";
import { newKey } from "../../utils/newKey";

const SOURCE_MAX = 6000;
const lengths = [
  { id: "", text: "Standard" },
  { id: "short", text: "Short" },
  { id: "long", text: "Long" },
];

// Articles and posts already saved, to turn into social posts.
const ArticlePicker = ({ onPick }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    Promise.all(["article", "post"].map((type) => api.get("/api/user/history", { params: { type } })))
      .then((replies) => setItems(replies.flatMap((reply) => reply.data.creations)))
      // Typing the source by hand still works.
      .catch(() => {});
  }, []);

  const pick = async (id) => {
    try {
      const { data } = await api.get(`/api/user/creations/${id}`);
      onPick(`${data.creation.prompt}\n\n${data.creation.content}`.slice(0, SOURCE_MAX));
    } catch (pickError) {
      toast.error(pickError.message);
    }
  };

  if (!items.length) return null;
  return (
    <Field label="Or start from a saved article">
      <select value="" onChange={(e) => e.target.value && pick(e.target.value)} className={inputClass}>
        <option value="">Choose an article</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.prompt.slice(0, 80)}
          </option>
        ))}
      </select>
    </Field>
  );
};

const SocialCreate = () => {
  // Kept, so results aren't lost by looking at the drafts.
  const [work, update] = useStoredState("social", {
    source: "",
    platform: "Instagram",
    count: 3,
    length: "",
    tone: "",
    language: "",
    campaign: "",
    result: null,
  });
  useIncoming("source", update);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState("");
  const { result } = work;

  const generate = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { source, platform, count, length: size, tone, language } = work;
      const { data } = await api.post("/api/social/generate", { source, platform, count, length: size, tone, language });
      update({
        result: { platform, hashtags: data.hashtags, chosen: [], posts: data.captions.map((text) => ({ text, key: newKey("p"), id: null })) },
      });
    } catch (generateError) {
      toast.error(generateError.message);
    } finally {
      setLoading(false);
    }
  };

  // A post as it will be saved, with the hashtags ticked below.
  const full = (text) => {
    const extra = (result.chosen || []).filter((tag) => !text.toLowerCase().includes(tag.toLowerCase()));
    return extra.length ? `${text}\n\n${extra.join(" ")}` : text;
  };

  const toggle = (tag) =>
    update({ result: { ...result, chosen: result.chosen.includes(tag) ? result.chosen.filter((item) => item !== tag) : [...result.chosen, tag] } });

  const save = async (post) => {
    setSaving(post.key);
    try {
      const { data } = await api.post("/api/social/drafts", {
        key: post.key,
        platform: result.platform,
        campaign: work.campaign,
        body: full(post.text),
      });
      update({ result: { ...result, posts: result.posts.map((item) => (item.key === post.key ? { ...item, id: data.id } : item)) } });
      toast.success("Draft saved");
    } catch (saveError) {
      toast.error(saveError.message);
    } finally {
      setSaving("");
    }
  };

  return (
    <ToolWorkspace
      nav={<SocialNav />}
      form={{
        title: "Social Studio",
        description: "Write posts, then save and plan them.",
        onSubmit: generate,
        loading,
        loadingLabel: "Writing…",
        submitLabel: "Write posts",
        children: (
          <>
            <Field group label="Platform">
              <OptionGroup label="Platform" options={PLATFORMS} value={work.platform} onChange={(platform) => update({ platform })} />
            </Field>
            <Field label="Topic or article">
              <textarea
                required
                minLength={3}
                maxLength={SOURCE_MAX}
                rows={6}
                value={work.source}
                onChange={(e) => update({ source: e.target.value })}
                placeholder="Saving water at home"
                className={inputClass}
              />
            </Field>
            <ArticlePicker onPick={(source) => update({ source })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Variations">
                <select value={work.count} onChange={(e) => update({ count: Number(e.target.value) })} className={inputClass}>
                  {[1, 3, 5].map((count) => (
                    <option key={count}>{count}</option>
                  ))}
                </select>
              </Field>
              <Field label="Length">
                <select value={work.length} onChange={(e) => update({ length: e.target.value })} className={inputClass}>
                  {lengths.map(({ id, text }) => (
                    <option key={id} value={id}>
                      {text}
                    </option>
                  ))}
                </select>
              </Field>
              {[
                ["tone", "Tone", toolOptions.tones],
                ["language", "Language", toolOptions.languages],
              ].map(([name, label, options]) => (
                <Field key={name} label={label}>
                  <select value={work[name]} onChange={(e) => update({ [name]: e.target.value })} className={inputClass}>
                    <option value="">Any</option>
                    {options.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </Field>
              ))}
            </div>
            <Field label="Campaign for saved drafts (optional)">
              <input maxLength={60} value={work.campaign} onChange={(e) => update({ campaign: e.target.value })} placeholder="Spring launch" className={inputClass} />
            </Field>
            <p className="text-sm text-muted">Each press uses one of your daily AI requests.</p>
          </>
        ),
      }}
      result={{
        title: "Posts",
        description: "Copy one, or save it as a draft to edit and plan.",
        icon: Megaphone,
        emptyTitle: "Your posts appear here",
        emptyDescription: "Nothing is sent to any social network.",
        example: <Social />,
        content: result,
        children: result && (
          <div className="space-y-4">
            <ul className="space-y-4">
              {result.posts.map((post, index) => (
                <li key={post.key} aria-label={`Post ${index + 1}`} className="rounded-lg border border-line p-4">
                  <p className="text-sm leading-6 break-words whitespace-pre-wrap">{full(post.text)}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className={`meta mr-auto ${length(full(post.text)) > LIMITS[result.platform] ? "text-danger" : ""}`}>
                      {length(full(post.text))} / {LIMITS[result.platform]} characters
                    </span>
                    <ResultAction onClick={() => copyToClipboard(full(post.text))} />
                    {post.id ? (
                      <Link to={`/ai/social/drafts/${post.id}`} className="btn btn-secondary">
                        Open draft
                      </Link>
                    ) : (
                      <button type="button" disabled={Boolean(saving)} onClick={() => save(post)} className="btn btn-primary">
                        {saving === post.key ? "Saving…" : "Save draft"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {result.hashtags.length > 0 && (
              <div>
                <h3 className="text-sm font-medium">More hashtags</h3>
                <p className="mt-1 text-sm text-muted">Chosen ones are added to every post above when you copy or save it.</p>
                <div role="group" aria-label="More hashtags" className="mt-2 flex flex-wrap gap-2">
                  {result.hashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={result.chosen.includes(tag)}
                      onClick={() => toggle(tag)}
                      className={`btn ${result.chosen.includes(tag) ? "btn-primary" : "btn-secondary"}`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ),
      }}
    />
  );
};

export default SocialCreate;
