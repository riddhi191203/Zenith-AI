import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/auth";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";

const sections = [
  ["#tools", "Tools"],
  ["#how", "How it works"],
  ["#faq", "Questions"],
];

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-line bg-surface">
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-12 xl:px-0">
        <Brand hideName="max-[359px]:hidden" />

        <div className="hidden items-center gap-8 md:flex">
          {sections.map(([href, label]) => (
            <a key={href} href={href} className="py-3 text-sm text-muted hover:text-ink">
              {label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                aria-label="Log out"
                title="Log out"
                className="btn btn-icon btn-ghost max-sm:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
              <Link to="/ai" className="btn btn-secondary">
                Open app
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Sign in
              </Link>
              <Link to="/ai" className="btn btn-primary max-sm:hidden">
                Start creating
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
            aria-expanded={menuOpen}
            className="btn btn-icon btn-secondary md:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="absolute left-0 top-full flex w-full animate-drop flex-col border-b border-line bg-raised px-4 py-2 shadow-float sm:px-12 md:hidden">
          {sections.map(([href, label]) => (
            <a key={href} href={href} onClick={close} className="flex min-h-11 items-center text-sm">
              {label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
};

export default Navbar;
