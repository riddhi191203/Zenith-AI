import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Search } from "lucide-react";
import { useAuth } from "../context/auth";
import ThemeToggle from "./ThemeToggle";

const isMac = /Mac/.test(navigator.platform);

// Desktop only: search the library, and the account.
const TopBar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const input = useRef(null);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const search = (event) => {
    event.preventDefault();
    navigate("/ai/projects", { state: { q: input.current.value } });
    input.current.value = "";
  };

  // Spread, so an emoji or other two-unit character isn't cut in half.
  const initial = [...(user?.name || "")][0]?.toUpperCase() || "U";

  return (
    <header className="hidden h-16 shrink-0 items-center justify-between gap-6 bg-canvas px-8 lg:flex">
      <form role="search" onSubmit={search} className="relative w-full max-w-md">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          ref={input}
          type="search"
          maxLength={100}
          aria-label="Search workspace"
          placeholder="Search your history"
          className="field border-edge px-10 shadow-soft"
        />
        <kbd aria-hidden="true" className="meta pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </form>

      <div className="flex items-center gap-1">
        <ThemeToggle />
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/");
          }}
          aria-label="Log out"
          title="Log out"
          className="btn btn-icon btn-ghost"
        >
          <LogOut className="h-4 w-4" />
        </button>
        <Link to="/ai/settings" title="Account settings" className="ml-3 flex min-h-11 items-center gap-3">
          <span className="max-w-48 truncate text-sm font-medium">{user?.name}</span>
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm">
            {initial}
          </span>
        </Link>
      </div>
    </header>
  );
};

export default TopBar;
