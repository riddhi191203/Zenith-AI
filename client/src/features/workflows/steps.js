import { toolOptions } from "../../utils/toolWorkspace";

// The settings each step shows. What it can read comes from the server.
const choices = (values) => values.map((value) => [value, value]);
const tone = { key: "tone", label: "Tone", options: [["", "Any"], ...choices(toolOptions.tones)] };
const language = { key: "language", label: "Language", options: [["", "Any"], ...choices(toolOptions.languages)] };

export const STEP_FIELDS = {
  article: [
    { key: "length", label: "Length", number: true, fallback: 1200, options: toolOptions.articleLengths.map((item) => [item.length, `${item.text}, ${item.desc}`]) },
    tone,
    { key: "audience", label: "Audience", text: true },
    language,
  ],
  titles: [{ key: "count", label: "How many", number: true, fallback: 5, options: choices([3, 5, 10]) }, tone, language],
  captions: [
    { key: "platform", label: "Platform", fallback: "Instagram", options: choices(["Instagram", "LinkedIn", "X"]) },
    { key: "count", label: "How many", number: true, fallback: 3, options: choices([1, 3, 5]) },
    tone,
    language,
  ],
  image: [
    { key: "style", label: "Style", fallback: "Realistic", options: choices(toolOptions.imageStyles) },
    { key: "ratio", label: "Shape", fallback: "16:9", options: choices(toolOptions.aspectRatios) },
  ],
  export: [],
};

// The tool colour each kind of step carries.
export const STEP_TONES = { article: "tone-studio", titles: "tone-titles", captions: "tone-social", image: "tone-images", export: "tone-documents" };

// Images are redrawn, not edited.
export const editable = (type) => ["article", "titles", "captions", "export"].includes(type);

export const newId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// The example from topic to final document.
export const exampleWorkflow = () => {
  const [article, titles] = [newId(), newId()];
  return {
    name: "Article and social pack",
    steps: [
      { id: article, type: "article", from: "input", config: {} },
      { id: titles, type: "titles", from: article, config: {} },
      { id: newId(), type: "captions", from: article, config: {} },
      { id: newId(), type: "image", from: titles, config: {} },
      { id: newId(), type: "export", from: null, config: {} },
    ],
  };
};

// The earlier steps this one could read, as [value, label].
export const sourcesFor = (steps, index, types) => {
  const accepts = types[steps[index].type]?.accepts || [];
  const earlier = steps
    .slice(0, index)
    .map((step, i) => ({ step, number: i + 1 }))
    .filter(({ step }) => accepts.includes(types[step.type]?.produces))
    .map(({ step, number }) => [step.id, `Step ${number}: ${types[step.type].label}`]);
  return accepts.includes("topic") ? [["input", "The topic"], ...earlier] : earlier;
};
