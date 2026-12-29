import { Eraser, FileText, FolderOpen, Hash, House, Image, Layers, Settings, Users, WandSparkles } from "lucide-react";

export const navGroups = [
  {
    group: "Workspace",
    items: [
      { to: "/ai", label: "Dashboard", Icon: House },
      { to: "/ai/content-studio", label: "Content Studio", Icon: Layers },
      { to: "/ai/projects", label: "Projects", Icon: FolderOpen },
    ],
  },
  {
    group: "Tools",
    items: [
      { to: "/ai/blog-titles", label: "Blog Titles", Icon: Hash },
      { to: "/ai/generate-images", label: "Generate Images", Icon: Image },
      { to: "/ai/remove-background", label: "Remove Background", Icon: Eraser },
      { to: "/ai/review-resume", label: "Review Resume", Icon: FileText },
      { to: "/ai/prompt-lab", label: "Prompt Lab", Icon: WandSparkles },
    ],
  },
  { group: "Explore", items: [{ to: "/ai/community", label: "Community", Icon: Users }] },
  { group: "Account", items: [{ to: "/ai/settings", label: "Settings", Icon: Settings }] },
];

// Browser tab title for a signed-in page.
export const pageTitle = (pathname) => {
  const items = navGroups.flatMap((section) => section.items);
  const match = items.filter(({ to }) => pathname === to || (to !== "/ai" && pathname.startsWith(`${to}/`)))[0];
  return match ? `${match.label} · Zenith AI` : "Zenith AI";
};
