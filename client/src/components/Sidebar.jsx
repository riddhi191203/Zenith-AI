import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/auth";
import { navGroups } from "../utils/navigation";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";

const Sidebar = ({ sidebar, setSidebar }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const close = () => setSidebar(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // A grouped list: a drawer on phones, a column on desktop.
  const link = ({ to, label, Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/ai"}
      onClick={close}
      className={({ isActive }) =>
        `flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors lg:min-h-9 ${
          isActive ? "bg-ink text-canvas" : "text-muted hover:bg-hover hover:text-ink"
        }`
      }
    >
      {React.createElement(Icon, { className: "h-4 w-4 shrink-0" })}
      {label}
    </NavLink>
  );

  // Visibility is animated only on closing. On opening it must change at once, so the links can take focus.
  return (
    <aside
      id="sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-line bg-sidebar duration-200 lg:static lg:w-60 ${
        sidebar ? "translate-x-0 transition-[translate] max-lg:shadow-float" : "transition-[translate,visibility] max-lg:invisible max-lg:-translate-x-full"
      }`}
    >
      <div className="flex h-16 shrink-0 items-center px-5">
        <Brand to="/ai" />
      </div>

      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {navGroups.map(({ group, items }) => (
          <div key={group} role="group" aria-label={group} className="flex flex-col gap-1">
            {/* Home is a single link and needs no heading. */}
            {group !== "Home" && <p aria-hidden="true" className="meta px-3 pt-1">{group}</p>}
            {items.map(link)}
          </div>
        ))}
      </nav>

      {/* On desktop these two sit in the top bar. */}
      <div className="flex items-center gap-1 px-3 pb-3 lg:hidden">
        <ThemeToggle />
        <button type="button" onClick={handleLogout} aria-label="Log out" title="Log out" className="btn btn-icon btn-ghost">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
