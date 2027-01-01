import { FileText, Hash, Image, Layers, Newspaper, WandSparkles } from "lucide-react";

export const typeLabels = {
  article: "Article",
  post: "Post",
  "blog-title": "Titles",
  image: "Image",
  "resume-review": "Resume review",
  prompt: "Prompt",
};

export const typeIcons = {
  article: Layers,
  post: Newspaper,
  "blog-title": Hash,
  image: Image,
  "resume-review": FileText,
  prompt: WandSparkles,
};

export const typeColors = {
  article: "tone-studio",
  post: "tone-studio",
  "blog-title": "tone-titles",
  image: "tone-images",
  "resume-review": "tone-resume",
  prompt: "tone-prompt",
};

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// The first words of saved text, without markdown marks.
export const excerpt = (text = "") =>
  text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    // Table rules and list markers.
    .replace(/^[\s|:-]+$/gm, "")
    .replace(/^\s*(?:[-+*]|\d+\.)\s+/gm, "")
    .replace(/[#*_`>|]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
