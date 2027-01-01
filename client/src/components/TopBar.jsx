import { createElement, useId, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, Monitor, Moon, Search, Settings, Sun } from "lucide-react";
import { useAuth } from "../context/auth";
import { useTheme } from "../lib/theme";
import { crumbs } from "../utils/navigation";
import ThemeToggle from "./ThemeToggle";

const isMac = /Mac/.test(navigator.platform);

const themes = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Monitor],
];

// The account, theme and sign out. A native popover: Escape and outside clicks close it.
export const AccountMenu = () => {
  const { user, logout } = useAuth();
  const { preference, setTheme } = useTheme();
  const navigate = useNavigate();
  const menu = useRef(null);
  // Phone and desktop headers each have their own.
  const id = useId();

  // Spread, so an emoji or other two-unit character isn't cut in half.
  const initial = [...(user?.name || "")][0]?.toUpperCase() || "U";

  return (
    <>
      <button type="button" popoverTarget={id} aria-label="Your account" className="btn btn-icon btn-ghost">
        <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
          {initial}
        </span>
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        className="fixed inset-auto right-3 top-14 m-0 w-64 rounded-xl border border-line bg-raised p-2 text-ink shadow-float open:animate-drop"
      >
        <div className="border-b border-line px-2.5 pb-3 pt-1">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <p className="truncate text-sm text-muted">{user?.email}</p>
        </div>
        <div role="group" aria-label="Theme" className="my-2 grid grid-cols-3 gap-1 rounded-lg bg-hover p-1">
          {themes.map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={preference === value}
              onClick={() => setTheme(value)}
              className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-md text-xs text-muted aria-pressed:bg-raised aria-pressed:font-medium aria-pressed:text-ink aria-pressed:shadow-soft"
            >
              {createElement(Icon, { "aria-hidden": true, className: "h-4 w-4" })}
              {label}
            </button>
          ))}
        </div>
        <Link to="/ai/settings" onClick={() => menu.current.hidePopover()} className="menu-item">
          <Settings aria-hidden="true" className="h-4 w-4 text-muted" />
          Settings
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/");
          }}
          className="menu-item"
        >
          <LogOut aria-hidden="true" className="h-4 w-4 text-muted" />
          Log out
        </button>
      </div>
    </>
  );
};

// Desktop: where you are, the command menu, and the account.
const TopBar = ({ onSearch }) => {
  const { pathname } = useLocation();
  const trail = crumbs(pathname);

  return (
    <header className="hidden h-14 shrink-0 items-center justify-between gap-6 border-b border-line bg-sidebar px-6 lg:flex">
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex items-center gap-1.5 text-sm">
          {trail.map(({ label, to }, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={label} className="flex min-w-0 items-center gap-1.5">
                {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted" />}
                {to ? (
                  <Link to={to} className="truncate text-muted hover:text-ink">
                    {label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={last ? "truncate font-medium" : "text-muted"}>
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={onSearch} className="btn btn-secondary mr-2 w-64 justify-start font-normal text-muted">
          <Search aria-hidden="true" className="h-4 w-4" />
          <span className="flex-1 text-left">Search or jump to…</span>
          <kbd aria-hidden="true" className="kbd">{isMac ? "⌘K" : "Ctrl K"}</kbd>
        </button>
        <ThemeToggle />
        <AccountMenu />
      </div>
    </header>
  );
};

export default TopBar;
