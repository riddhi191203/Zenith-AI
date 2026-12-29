import { useState } from "react";
import { assets } from "../assets/assets";
import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/auth";

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, logout, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const logoutHandler = () => {
    logout();
    navigate("/");
  };

  const link = "cursor-pointer text-sm text-muted hover:text-ink";

  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-line bg-canvas">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6 sm:px-12 xl:px-0">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">
          <img src={assets.logo} alt="" className="h-6 w-6 object-contain grayscale brightness-0" />
          <span className="text-base font-semibold tracking-tight">Zenith AI</span>
        </Link>

        {/* Right Side */}
        <div className="flex items-center gap-4">
          {/* Navigation Links */}
          <div className="hidden items-center gap-8 md:flex">
            <Link to="/ai" className={link}>AI Tools</Link>
            <a href="#tools" className={link}>Features</a>
          </div>

          {/* Auth Section */}
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm sm:block">{user?.name || "User"}</span>
              <button onClick={logoutHandler} aria-label="Log out" className="btn btn-secondary w-11 px-0">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button onClick={() => navigate("/login")} className="btn btn-secondary">
              Sign in
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu" aria-expanded={menuOpen} className="btn btn-secondary w-11 px-0 md:hidden">
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="absolute left-0 top-full z-50 flex w-full flex-col border-b border-line bg-surface px-6 py-2 md:hidden">
          <Link to="/ai" onClick={() => setMenuOpen(false)} className="border-b border-line py-3 text-sm">
            AI Tools
          </Link>
          <a href="#tools" onClick={() => setMenuOpen(false)} className="py-3 text-sm">
            Features
          </a>
        </div>
      )}
    </header>
  );
};

export default Navbar;
