import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import { PageSkeleton } from "./components/Skeleton";
import NotFound from "./pages/NotFound";

// Each page is downloaded when it is first opened.
const Home = lazy(() => import("./pages/Home"));
const Layout = lazy(() => import("./pages/Layout"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Projects = lazy(() => import("./pages/Projects"));
const Post = lazy(() => import("./pages/Post"));
const Creation = lazy(() => import("./pages/Creation"));
const BlogTitles = lazy(() => import("./pages/BlogTitles"));
const GenerateImages = lazy(() => import("./pages/GenerateImages"));
const RemoveBackground = lazy(() => import("./pages/RemoveBackground"));
const ReviewResume = lazy(() => import("./pages/ReviewResume"));
const Community = lazy(() => import("./pages/Community"));
const ContentStudio = lazy(() => import("./pages/ContentStudio"));
const Settings = lazy(() => import("./pages/Settings"));
const AuthPage = lazy(() => import("./pages/AuthPage"));

const toolRoutes = [
  { index: true, element: <Dashboard /> },
  { path: "content-studio", element: <ContentStudio /> },
  // Write Article was merged into Content Studio; old links still work.
  { path: "write-article", element: <Navigate to="/ai/content-studio" replace /> },
  { path: "projects", element: <Projects /> },
  { path: "projects/:id", element: <Creation /> },
  { path: "blog-titles", element: <BlogTitles /> },
  { path: "generate-images", element: <GenerateImages /> },
  { path: "remove-background", element: <RemoveBackground /> },
  { path: "review-resume", element: <ReviewResume /> },
  { path: "community", element: <Community /> },
  { path: "community/:id", element: <Post /> },
  { path: "settings", element: <Settings /> },
  { path: "*", element: <NotFound /> },
];

const toastOptions = {
  duration: 3000,
  style: {
    background: "#ffffff",
    color: "#111827",
    border: "1px solid #e5e7eb",
    borderRadius: "6px",
    padding: "12px 16px",
    boxShadow: "none",
    fontSize: "14px",
  },
  success: { iconTheme: { primary: "#111827", secondary: "#ffffff" } },
  error: { iconTheme: { primary: "#b3261e", secondary: "#ffffff" } },
};

const App = () => {
  return (
    <div className="min-h-screen overflow-hidden bg-canvas text-ink">
      <Toaster position="top-right" reverseOrder={false} toastOptions={toastOptions} />
      <div className="h-full">
        <ErrorBoundary>
        <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/ai" element={<Layout />}>
              {toolRoutes.map((route) => (
                <Route key={route.path || "dashboard"} {...route} />
              ))}
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default App;
