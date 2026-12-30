import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/auth";
import { navItems } from "../utils/navigation";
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

  // A list in the phone drawer; a slim rail of icons over short names on desktop.
  const link = ({ to, label, short, Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/ai"}
      onClick={close}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `mb-1 flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors lg:min-h-14 lg:flex-col lg:justify-center lg:gap-1 lg:px-1 lg:text-center lg:text-xs ${
          isActive ? "bg-ink text-canvas" : "text-muted hover:bg-hover hover:text-ink"
        }`
      }
    >
      {React.createElement(Icon, { className: "h-4 w-4 shrink-0 lg:h-5 lg:w-5" })}
      <span className={short ? "lg:hidden" : ""}>{label}</span>
      {short && <span className="hidden lg:inline">{short}</span>}
    </NavLink>
  );

  return (
    <aside
      id="sidebar"
      className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-line bg-sidebar transition-[translate,visibility] duration-200 lg:static lg:w-24 ${
        sidebar ? "translate-x-0 max-lg:shadow-float" : "max-lg:invisible max-lg:-translate-x-full"
      }`}
    >
      <div className="flex h-16 shrink-0 items-center px-5 lg:justify-center lg:px-0">
        <Brand to="/ai" hideName="lg:hidden" />
      </div>

      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 lg:px-2">
        {navItems.map(link)}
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
