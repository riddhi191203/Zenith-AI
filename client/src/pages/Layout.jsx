import { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import Brand from "../components/Brand";
import Sidebar from "../components/Sidebar";
import TopBar, { AccountMenu } from "../components/TopBar";
import CommandPalette from "../components/CommandPalette";
import ErrorBoundary from "../components/ErrorBoundary";
import { PageSkeleton } from "../components/Skeleton";
import { pageTitle } from "../utils/navigation";

const Layout = () => {
  const { pathname } = useLocation();
  const [sidebar, setSidebar] = useState(false);
  const [search, setSearch] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("sidebar") === "collapsed");
  const menuButton = useRef(null);

  const toggleCollapsed = () => {
    localStorage.setItem("sidebar", collapsed ? "open" : "collapsed");
    setCollapsed(!collapsed);
  };

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSidebar(false);
        setSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.title = pageTitle(pathname);
    return () => {
      document.title = "Zenith AI";
    };
  }, [pathname]);

  // While the phone drawer is open, focus stays in it and Escape closes it.
  useEffect(() => {
    if (!sidebar) return undefined;
    const button = menuButton.current;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => setSidebar(false);
    const onKey = (event) => event.key === "Escape" && close();
    const first = setTimeout(() => document.querySelector("#sidebar nav a")?.focus(), 50);
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", close);
    return () => {
      clearTimeout(first);
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", close);
      // Wait for the page behind to stop being inert.
      setTimeout(() => button?.focus({ preventScroll: true }));
    };
  }, [sidebar]);

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <a
        href="#content"
        className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        Skip to content
      </a>

      <Sidebar sidebar={sidebar} setSidebar={setSidebar} collapsed={collapsed} toggleCollapsed={toggleCollapsed} />

      {sidebar && <div onClick={() => setSidebar(false)} className="fixed inset-0 z-30 bg-overlay/50 lg:hidden" />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-line bg-sidebar px-3 sm:px-5 lg:hidden">
          <Brand to="/ai" />
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setSearch(true)} aria-label="Search or jump to" className="btn btn-icon btn-ghost">
              <Search className="h-4 w-4" />
            </button>
            <AccountMenu />
            <button
              ref={menuButton}
              type="button"
              onClick={() => setSidebar(!sidebar)}
              aria-label="Menu"
              aria-expanded={sidebar}
              aria-controls="sidebar"
              className="btn btn-icon btn-secondary"
            >
              {sidebar ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <TopBar onSearch={() => setSearch(true)} />

        <main id="content" tabIndex={-1} inert={sidebar} className="relative min-h-0 flex-1 overflow-hidden outline-none">
          {/* Keyed by path, so moving to another page clears an error. */}
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {search && <CommandPalette onClose={() => setSearch(false)} />}
    </div>
  );
};

export default Layout;
