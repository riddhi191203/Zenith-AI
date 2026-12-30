import { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Brand from "../components/Brand";
import Sidebar from "../components/Sidebar";
import TopBar from "../components/TopBar";
import ErrorBoundary from "../components/ErrorBoundary";
import { PageSkeleton } from "../components/Skeleton";
import { pageTitle } from "../utils/navigation";

const Layout = () => {
  const { pathname } = useLocation();
  const [sidebar, setSidebar] = useState(false);
  const menuButton = useRef(null);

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

      <Sidebar sidebar={sidebar} setSidebar={setSidebar} />

      {sidebar && <div onClick={() => setSidebar(false)} className="fixed inset-0 z-30 bg-overlay/50 lg:hidden" />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-sidebar px-4 sm:px-6 lg:hidden">
          <Brand to="/ai" />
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
        </header>

        <TopBar />

        <main id="content" tabIndex={-1} inert={sidebar} className="relative min-h-0 flex-1 overflow-hidden outline-none">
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
