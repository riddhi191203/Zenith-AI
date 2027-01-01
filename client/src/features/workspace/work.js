// What each kind of item is called and where it opens.
export const WORK = {
  article: { label: "Article", path: (id) => `/ai/projects/${id}` },
  post: { label: "Post", path: (id) => `/ai/projects/${id}` },
  image: { label: "Image", path: (id) => `/ai/projects/${id}` },
  "blog-title": { label: "Titles", path: (id) => `/ai/projects/${id}` },
  "resume-review": { label: "Resume review", path: (id) => `/ai/projects/${id}` },
  prompt: { label: "Prompt", path: (id) => `/ai/projects/${id}` },
  draft: { label: "Content draft", path: () => "/ai/content-studio", state: (id) => ({ projectId: id }) },
  social: { label: "Social draft", path: (id) => `/ai/social/drafts/${id}` },
  document: { label: "Document", path: (id) => `/ai/documents/${id}` },
  presentation: { label: "Presentation", path: (id) => `/ai/presentations/${id}` },
  brand: { label: "Brand kit", path: (id) => `/ai/brand/${id}` },
  workflow: { label: "Workflow", path: (id) => `/ai/workflows/${id}` },
};

// Ids arrive as text from the database.
export const linkTo = ({ type, id }) => ({ to: WORK[type].path(id), state: WORK[type].state?.(Number(id)) });
