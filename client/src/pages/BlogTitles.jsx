import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Hash } from "lucide-react";
import api from "../lib/api";
import TitleCards from "../components/TitleCards";
import WritingOptions from "../components/WritingOptions";
import { Field, OptionGroup, ResultAction, ToolWorkspace } from "../components/ToolWorkspace";
import { copyToClipboard, inputClass, toolOptions } from "../utils/toolWorkspace";
import { useStoredState } from "../utils/useStoredState";
import { useIncoming } from "../utils/useIncoming";
import { Titles as TitlesExample } from "../components/Screens";

const initial = {
  topic: "",
  category: "General",
  tone: "",
  audience: "",
  format: "",
  language: "",
  count: 10,
  titles: [],
  selected: "",
  favourites: [],
};

const BlogTitles = () => {
  const [state, update] = useStoredState("blog-titles", initial);
  useIncoming("topic", update);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const request = {
    topic: state.topic,
    category: state.category,
    tone: state.tone,
    audience: state.audience,
    format: state.format,
    language: state.language,
  };

  const generate = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { data } = await api.post("/api/ai/generate-blog-title", {
        ...request,
        count: state.count,
        // Ask for something new, keeping favourites out of the next batch.
        exclude: [...new Set([...state.favourites, ...state.titles])].slice(0, 30),
      });
      update({ titles: data.titles, selected: "" });
      toast.success("Titles ready");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavourite = (title) =>
    update({
      favourites: state.favourites.includes(title)
        ? state.favourites.filter((item) => item !== title)
        : [...state.favourites, title].slice(-30),
    });

  const otherFavourites = state.favourites.filter((title) => !state.titles.includes(title));

  return (
    <ToolWorkspace
      form={{
        title: "Blog Titles",
        description: "Ideas for one topic.",
        onSubmit: generate,
        loading,
        loadingLabel: "Writing titles…",
        submitLabel: state.titles.length ? "New titles" : "Get titles",
        children: (
          <>
            <Field label="Topic or keyword">
              <input
                required
                maxLength={300}
                value={state.topic}
                onChange={(e) => update({ topic: e.target.value })}
                placeholder="Future of artificial intelligence"
                className={inputClass}
              />
            </Field>

            <Field group label="Category">
              <OptionGroup
                options={toolOptions.blogCategories}
                value={state.category}
                onChange={(category) => update({ category })}
              />
            </Field>

            <Field group label="How many">
              <OptionGroup options={[5, 10, 15]} value={state.count} onChange={(count) => update({ count })} />
            </Field>

            <WritingOptions names={["tone", "format", "audience", "language"]} value={state} onChange={update} />
          </>
        ),
      }}
      result={{
        title: "Titles",
        description: "Pick one to use it.",
        icon: Hash,
        content: state.titles.length || state.favourites.length,
        example: <TitlesExample />,
        emptyTitle: "No titles yet",
        emptyDescription: "Add a topic to start.",
        action: state.titles.length > 0 && (
          <ResultAction onClick={() => copyToClipboard(state.titles.join("\n"), "All titles copied")} />
        ),
        children: (
          <div className="space-y-6">
            <TitleCards
              titles={state.titles}
              selected={state.selected}
              favourites={state.favourites}
              request={request}
              onSelect={(selected) => update({ selected })}
              onChange={(titles) => update({ titles })}
              onFavourite={toggleFavourite}
            >
              <button
                type="button"
                onClick={() => navigate("/ai/content-studio", { state: { topic: state.topic, title: state.selected } })}
                className="btn btn-secondary"
              >
                Write in Content Studio
              </button>
            </TitleCards>

            {otherFavourites.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold">Earlier favourites</h2>
                <ul className="mt-2 border-t border-line">
                  {otherFavourites.map((title) => (
                    <li key={title} className="flex items-center justify-between gap-3 border-b border-line py-2">
                      <span className="min-w-0 text-sm break-words">{title}</span>
                      <button type="button" aria-label={`Remove favourite: ${title}`} onClick={() => toggleFavourite(title)} className="btn btn-secondary">
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ),
      }}
    />
  );
};

export default BlogTitles;
