import { Suspense, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { assets } from "../assets/assets";
import Sidebar from "../components/Sidebar";
import ErrorBoundary from "../components/ErrorBoundary";
import { PageSkeleton } from "../components/Skeleton";

const Layout = () => {
  const { pathname } = useLocation();
  const [sidebar, setSidebar] = useState(false);

  useEffect(() => {
    if (!sidebar) return undefined;
    const closeOnEscape = (event) => event.key === "Escape" && setSidebar(false);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [sidebar]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      <header className="relative z-50 flex h-16 w-full items-center justify-between border-b border-line bg-surface px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img className="h-6 w-6 object-contain grayscale brightness-0" src={assets.logo} alt="" />
          <span className="text-base font-semibold tracking-tight">Zenith AI</span>
        </Link>

        <button
          onClick={() => setSidebar(!sidebar)}
          aria-label="Menu"
          aria-expanded={sidebar}
          className="btn btn-secondary w-11 px-0 lg:hidden"
        >
          {sidebar ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

        {sidebar && <div onClick={() => setSidebar(false)} className="fixed inset-0 z-30 bg-ink/40 lg:hidden" />}

        <main className="relative flex-1 overflow-hidden">
          {/* Keyed by path, so moving to another page clears an error. */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default Layout;
