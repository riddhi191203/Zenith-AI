import { FileSearch, FileText, Hash, Image, Layers, Megaphone, Newspaper, Palette, Presentation, WandSparkles, Workflow } from "lucide-react";

// What each kind of item is called and where it opens.
export const WORK = {
  article: { tone: "tone-studio", Icon: Layers, label: "Article", path: (id) => `/ai/projects/${id}` },
  post: { tone: "tone-studio", Icon: Newspaper, label: "Post", path: (id) => `/ai/projects/${id}` },
  image: { tone: "tone-images", Icon: Image, label: "Image", path: (id) => `/ai/projects/${id}` },
  "blog-title": { tone: "tone-titles", Icon: Hash, label: "Titles", path: (id) => `/ai/projects/${id}` },
  "resume-review": { tone: "tone-resume", Icon: FileText, label: "Resume review", path: (id) => `/ai/projects/${id}` },
  prompt: { tone: "tone-prompt", Icon: WandSparkles, label: "Prompt", path: (id) => `/ai/projects/${id}` },
  draft: { tone: "tone-studio", Icon: Layers, label: "Content draft", path: () => "/ai/content-studio", state: (id) => ({ projectId: id }) },
  social: { tone: "tone-social", Icon: Megaphone, label: "Social draft", path: (id) => `/ai/social/drafts/${id}` },
  document: { tone: "tone-documents", Icon: FileSearch, label: "Document", path: (id) => `/ai/documents/${id}` },
  presentation: { tone: "tone-slides", Icon: Presentation, label: "Presentation", path: (id) => `/ai/presentations/${id}` },
  brand: { tone: "tone-brand", Icon: Palette, label: "Brand kit", path: (id) => `/ai/brand/${id}` },
  workflow: { tone: "tone-workflows", Icon: Workflow, label: "Workflow", path: (id) => `/ai/workflows/${id}` },
};

// Ids arrive as text from the database.
export const linkTo = ({ type, id }) => ({ to: WORK[type].path(id), state: WORK[type].state?.(Number(id)) });
