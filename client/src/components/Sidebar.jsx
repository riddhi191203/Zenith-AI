import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "../context/auth";
import { navGroups } from "../utils/navigation";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";

const STORAGE_KEY = "sidebar-collapsed";

const Sidebar = ({ sidebar, setSidebar }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === "true");

  // Spread, so an emoji or other two-unit character isn't cut in half.
  const initials = [...(user?.name || "")][0]?.toUpperCase() || "U";
  const close = () => setSidebar(false);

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
      id="sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-line bg-sidebar transition-[translate,width,visibility] duration-200 lg:static lg:w-60 ${
        collapsed ? "lg:w-[4.5rem]" : ""
      } ${sidebar ? "translate-x-0 max-lg:shadow-float" : "max-lg:invisible max-lg:-translate-x-full"}`}
    >
      <div className={`flex h-16 shrink-0 items-center border-b border-line px-6 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
        <Brand to="/ai" hideName={collapsed ? "lg:hidden" : ""} />
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
        {navGroups.map(({ group, items }) => (
          <div key={group} role="group" aria-label={group} className="mb-4 last:mb-0">
            <p aria-hidden="true" className={`px-3 pb-1 text-xs font-medium text-muted ${hideWhenCollapsed}`}>
              {group}
            </p>
            {collapsed && <div className="mx-2 mb-2 hidden border-t border-line lg:block" />}
            {items.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/ai"}
                onClick={close}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `mb-1 flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors lg:min-h-9 ${
                    collapsed ? "lg:justify-center lg:px-0" : ""
                  } ${isActive ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-hover hover:text-ink"}`
                }
              >
                {React.createElement(Icon, { className: "h-4 w-4 shrink-0" })}
                <span className={collapsed ? "lg:sr-only" : ""}>{label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        <Link
          to="/ai/settings"
          onClick={close}
          title={collapsed ? "Account settings" : undefined}
          className={`flex min-h-12 items-center gap-3 rounded-lg px-2 hover:bg-hover ${collapsed ? "lg:justify-center lg:px-0" : ""}`}
        >
          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line font-mono text-sm">
            {initials}
          </span>
          <span className={`min-w-0 ${collapsed ? "lg:sr-only" : ""}`}>
            <span className="block truncate text-sm font-medium">{user?.name}</span>
            <span className="block truncate text-xs text-muted">{user?.email}</span>
          </span>
        </Link>

        <div className={`mt-2 flex items-center gap-1 ${collapsed ? "lg:flex-col" : ""}`}>
          <ThemeToggle />
          <button type="button" onClick={handleLogout} aria-label="Log out" title="Log out" className="btn btn-icon btn-ghost">
            <LogOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`btn btn-icon btn-ghost hidden lg:inline-flex ${collapsed ? "" : "ml-auto"}`}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
