import { Eraser, FileSearch, FileText, FolderOpen, Hash, House, Image, Layers, Megaphone, Palette, Presentation, Settings, Users, WandSparkles, Workflow } from "lucide-react";

export const navGroups = [
  { group: "Home", items: [{ to: "/ai", label: "Dashboard", Icon: House }] },
  {
    group: "Create",
    items: [
      { to: "/ai/content-studio", label: "Content Studio", Icon: Layers },
      { to: "/ai/blog-titles", label: "Blog Titles", Icon: Hash },
      { to: "/ai/prompt-lab", label: "Prompt Lab", Icon: WandSparkles },
      { to: "/ai/social", label: "Social Studio", Icon: Megaphone },
    ],
  },
  {
    group: "Visualize",
    items: [
      { to: "/ai/generate-images", label: "Generate Images", Icon: Image },
      { to: "/ai/presentations", label: "Presentations", Icon: Presentation },
      { to: "/ai/brand", label: "Brand Studio", Icon: Palette },
      { to: "/ai/remove-background", label: "Remove Background", Icon: Eraser },
    ],
  },
  { group: "Intelligence", items: [
    { to: "/ai/documents", label: "Documents", Icon: FileSearch },
    { to: "/ai/review-resume", label: "Review Resume", Icon: FileText },
  ] },
  { group: "Automate", items: [{ to: "/ai/workflows", label: "Workflows", Icon: Workflow }] },
  {
    group: "Workspace",
    items: [
      { to: "/ai/projects", label: "Projects", Icon: FolderOpen },
      { to: "/ai/community", label: "Community", Icon: Users },
      { to: "/ai/settings", label: "Settings", Icon: Settings },
    ],
  },
];

export const navItems = navGroups.flatMap((section) => section.items);

// The trail above a signed-in page: its group, the tool, then what is open inside it.
const inside = {
  "/ai/social/drafts": "Drafts",
  "/ai/social/calendar": "Calendar",
  "/ai/projects/all": "All work",
};

export const crumbs = (pathname) => {
  for (const { group, items } of navGroups) {
    const item = items.find(({ to }) => pathname === to || (to !== "/ai" && pathname.startsWith(`${to}/`)));
    if (!item) continue;
    const deeper = pathname !== item.to;
    const trail = [...(group === "Home" ? [] : [{ label: group }]), { label: item.label, ...(deeper && { to: item.to }) }];
    if (deeper) trail.push({ label: inside[pathname] || (pathname.endsWith("/new") ? "New" : "Details") });
    return trail;
  }
  return [{ label: "Zenith AI" }];
};

// Browser tab title for a signed-in page.
export const pageTitle = (pathname) => {
  const match = navItems.filter(({ to }) => pathname === to || (to !== "/ai" && pathname.startsWith(`${to}/`)))[0];
  return match ? `${match.label} · Zenith AI` : "Zenith AI";
};
