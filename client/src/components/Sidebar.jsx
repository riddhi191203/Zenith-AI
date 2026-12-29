import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Eraser,
  FileText,
  FolderOpen,
  Hash,
  House,
  Image,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from "lucide-react";
import { useAuth } from "../context/auth";

const navItems = [
  { to: "/ai", label: "Dashboard", group: "Workspace", Icon: House },
  { to: "/ai/content-studio", label: "Content Studio", Icon: Layers },
  { to: "/ai/projects", label: "Projects", Icon: FolderOpen },
  { to: "/ai/blog-titles", label: "Blog Titles", group: "Tools", Icon: Hash },
  { to: "/ai/generate-images", label: "Generate Images", Icon: Image },
  { to: "/ai/remove-background", label: "Remove Background", Icon: Eraser },
  { to: "/ai/review-resume", label: "Review Resume", Icon: FileText },
  { to: "/ai/community", label: "Community", group: "Explore", Icon: Users },
  { to: "/ai/settings", label: "Settings", group: "Account", Icon: Settings },
];

const STORAGE_KEY = "sidebar-collapsed";

const Sidebar = ({ sidebar, setSidebar }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === "true");

  const initials = user?.name?.charAt(0)?.toUpperCase() || "U";

  // Collapsing only applies on desktop; the phone drawer always shows labels.
  const hideWhenCollapsed = collapsed ? "lg:hidden" : "";

  const toggleCollapsed = () => {
    localStorage.setItem(STORAGE_KEY, String(!collapsed));
    setCollapsed(!collapsed);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <aside
      className={`fixed left-0 top-16 z-40 flex h-[calc(100vh-4rem)] w-60 shrink-0 flex-col justify-between border-r border-line bg-surface transition-transform duration-200 lg:static lg:h-full ${
        collapsed ? "lg:w-[4.5rem]" : ""
      } ${sidebar ? "translate-x-0" : "max-lg:invisible max-lg:-translate-x-full"}`}
    >
      <nav aria-label="Main" className="overflow-y-auto p-3">
        {navItems.map(({ to, label, Icon, group }) => (
          <React.Fragment key={to}>
            {group && <p className={`meta px-3 pb-2 pt-4 first:pt-0 ${hideWhenCollapsed}`}>{group}</p>}
            <NavLink
              to={to}
              end={to === "/ai"}
              onClick={() => setSidebar(false)}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `mb-1 flex min-h-11 items-center gap-3 rounded-md border-l-2 px-3 text-sm transition-colors lg:min-h-10 ${
                  isActive
                    ? "border-accent bg-canvas font-medium text-ink"
                    : "border-transparent text-muted hover:bg-canvas hover:text-ink"
                }`
              }
            >
              {React.createElement(Icon, { className: "h-4 w-4 shrink-0" })}
              <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
            </NavLink>
          </React.Fragment>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="btn hidden w-full justify-start px-3 text-muted hover:text-ink lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          <span className={hideWhenCollapsed}>Collapse</span>
        </button>

        <div className={`flex items-center justify-between gap-3 ${collapsed ? "lg:flex-col" : ""}`}>
          <div className="flex min-w-0 items-center gap-3 px-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line font-mono text-sm">
              {initials}
            </div>
            <p className={`truncate text-sm font-medium ${hideWhenCollapsed}`}>{user?.name}</p>
          </div>

          <button onClick={handleLogout} aria-label="Log out" className="btn w-11 px-0 text-muted hover:text-danger">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
