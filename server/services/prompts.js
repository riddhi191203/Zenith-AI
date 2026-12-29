// Prompts live on the server, so the API can't be used as a free-form AI proxy.
const ARTICLE_BUDGETS = {
  // Budgets include hidden reasoning and stay under Groq's 8000 tokens a minute.
  800: { words: "600 to 800", maxTokens: 3000 },
  1200: { words: "900 to 1200", maxTokens: 4500 },
  1600: { words: "1300 to 1600", maxTokens: 6000 },
};

// Optional settings, written as plain requirements.
const requirements = (input, labels) =>
  Object.entries(labels)
    .filter(([key]) => input[key])
    .map(([key, label]) => `${label}: ${input[key]}.`)
    .join(" ");

const WRITING = {
  audience: "Audience",
  tone: "Tone",
  style: "Writing style",
  language: "Write in this language",
  category: "Category",
  purpose: "Purpose",
};

export const articleRequest = (input) => {
  const { topic, title, length } = input;
  const budget = ARTICLE_BUDGETS[length] || ARTICLE_BUDGETS[1200];
  const subject = title
    ? `an article titled "${title}" about ${topic}. Do not repeat the title`
    : `an article about: ${topic}. Start with the title as a level-one markdown heading`;

  return {
    maxTokens: budget.maxTokens,
    messages: [
      {
        role: "system",
        content: `You are an expert SEO article writer. Write ${budget.words} words in total, and always finish with a complete conclusion. Never invent statistics, quotes or sources.`,
      },
      {
        role: "user",
        content: `Write ${subject}. Use level-two markdown headings, include an introduction and a conclusion, and make it easy to read. End with one line starting "**Keywords:**" listing 5 to 8 keywords. ${requirements(input, WRITING)}`,
      },
    ],
  };
};

export const sectionMessages = (input) => [
  {
    role: "system",
    content:
      "You rewrite one section of an article. Reply with only the rewritten section in markdown, keeping its heading level. Keep a similar length. Never invent statistics, quotes or sources.",
  },
  {
    role: "user",
    content: `Article topic: ${input.topic}\n${requirements(input, { ...WRITING, instructions: "Change requested" })}\n\nSection:\n${input.section}`,
  },
];

export const titleMessages = (input) => [
  {
    role: "system",
    content: `Write ${input.count} distinct blog titles, one per line, with no numbering, quotes or commentary. Vary the openings. No misleading clickbait. Do not include a year unless the topic mentions one.`,
  },
  {
    role: "user",
    content: [
      `Topic: ${input.topic}`,
      requirements(input, { ...WRITING, format: "Title format" }),
      input.exclude.length ? `Do not repeat any of these:\n${input.exclude.join("\n")}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  },
];

export const parseTitles = (text) =>
  text
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[-*\u2022]|\d+[.)])\s+/, "")
        .replace(/\*\*/g, "")
        .replace(/^["\u201c]|["\u201d]$/g, "")
        .trim()
    )
    .filter((line) => line && !line.endsWith(":"));

export const enhanceMessages = ({ description, style }) => [
  {
    role: "system",
    content:
      "Improve a prompt for an image generator. Keep the subject. Add concrete details about composition, lighting and setting. Reply with only the new prompt, under 80 words.",
  },
  { role: "user", content: `${description}${style ? `\nVisual style: ${style}` : ""}` },
];

export const imagePrompt = ({ description, style }) =>
  `${style} image of: ${description}. Ultra detailed, cinematic lighting, high quality.`;

export const IMAGE_SIZES = {
  "1:1": [1024, 1024],
  "16:9": [1280, 720],
  "9:16": [720, 1280],
  "4:3": [1024, 768],
};
