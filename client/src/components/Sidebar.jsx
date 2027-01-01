import React from "react";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { navGroups } from "../utils/navigation";
import Brand from "./Brand";

// A drawer on phones; on desktop a column that folds down to its icons.
const Sidebar = ({ sidebar, setSidebar, collapsed, toggleCollapsed }) => {
  const close = () => setSidebar(false);
  // Folded text stays in the accessibility tree, so links keep their names.
  const folded = collapsed ? "lg:sr-only" : "";

  const link = ({ to, label, Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/ai"}
      onClick={close}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        `flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 text-sm transition-colors lg:min-h-9 ${collapsed ? "lg:justify-center lg:px-0" : ""} ${
          isActive ? "bg-accent-soft font-medium text-ink [&>svg]:text-accent" : "text-muted hover:bg-hover hover:text-ink"
        }`
      }
    >
      {React.createElement(Icon, { "aria-hidden": true, className: "h-4 w-4 shrink-0" })}
      <span className={`truncate ${folded}`}>{label}</span>
    </NavLink>
  );

  // Visibility is animated only on closing. On opening it must change at once, so the links can take focus.
  return (
    <aside
      id="sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-line bg-sidebar duration-200 lg:static ${collapsed ? "lg:w-16" : "lg:w-60"} ${
        sidebar ? "translate-x-0 transition-[translate] max-lg:shadow-float" : "transition-[translate,visibility] max-lg:invisible max-lg:-translate-x-full"
      }`}
    >
      <div className={`flex h-14 shrink-0 items-center border-b border-line px-4 ${collapsed ? "lg:justify-center lg:px-0" : ""}`}>
        <Brand to="/ai" hideName={folded} />
      </div>

      <nav aria-label="Main" className={`flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 ${collapsed ? "lg:gap-2 lg:px-2" : ""}`}>
        {navGroups.map(({ group, items }) => (
          <div key={group} role="group" aria-label={group} className={`flex flex-col gap-0.5 ${collapsed && group !== "Home" ? "lg:border-t lg:border-line lg:pt-2" : ""}`}>
            {/* Home is a single link and needs no heading. */}
            {group !== "Home" && (
              <p aria-hidden="true" className={`px-3 pb-1 pt-1 text-xs font-medium text-muted ${collapsed ? "lg:hidden" : ""}`}>
                {group}
              </p>
            )}
            {items.map(link)}
          </div>
        ))}
      </nav>

      <div className={`hidden border-t border-line p-2 lg:flex ${collapsed ? "justify-center" : "justify-end"}`}>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="btn btn-icon btn-ghost"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
