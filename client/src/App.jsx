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
const PromptLab = lazy(() => import("./pages/PromptLab"));
const Community = lazy(() => import("./pages/Community"));
const ContentStudio = lazy(() => import("./pages/ContentStudio"));
const Workflows = lazy(() => import("./features/workflows/Workflows"));
const WorkflowEditor = lazy(() => import("./features/workflows/WorkflowEditor"));
const WorkflowRun = lazy(() => import("./features/workflows/WorkflowRun"));
const SocialCreate = lazy(() => import("./features/social/SocialCreate"));
const SocialDrafts = lazy(() => import("./features/social/SocialDrafts"));
const SocialDraft = lazy(() => import("./features/social/SocialDraft"));
const SocialCalendar = lazy(() => import("./features/social/SocialCalendar"));
const Documents = lazy(() => import("./features/documents/Documents"));
const DocumentView = lazy(() => import("./features/documents/DocumentView"));
const Presentations = lazy(() => import("./features/presentations/Presentations"));
const PresentationEditor = lazy(() => import("./features/presentations/PresentationEditor"));
const Brands = lazy(() => import("./features/brand/Brands"));
const BrandEditor = lazy(() => import("./features/brand/BrandEditor"));
const AllWork = lazy(() => import("./features/workspace/AllWork"));
const Settings = lazy(() => import("./pages/Settings"));
const AuthPage = lazy(() => import("./pages/AuthPage"));

const toolRoutes = [
  { index: true, element: <Dashboard /> },
  { path: "content-studio", element: <ContentStudio /> },
  // Write Article was merged into Content Studio; old links still work.
  { path: "write-article", element: <Navigate to="/ai/content-studio" replace /> },
  { path: "projects", element: <Projects /> },
  { path: "projects/all", element: <AllWork /> },
  { path: "projects/:id", element: <Creation /> },
  { path: "blog-titles", element: <BlogTitles /> },
  { path: "generate-images", element: <GenerateImages /> },
  { path: "remove-background", element: <RemoveBackground /> },
  { path: "review-resume", element: <ReviewResume /> },
  { path: "prompt-lab", element: <PromptLab /> },
  { path: "workflows", element: <Workflows /> },
  { path: "workflows/new", element: <WorkflowEditor /> },
  { path: "workflows/:id", element: <WorkflowEditor /> },
  { path: "workflows/runs/:id", element: <WorkflowRun /> },
  { path: "social", element: <SocialCreate /> },
  { path: "social/drafts", element: <SocialDrafts /> },
  { path: "social/drafts/:id", element: <SocialDraft /> },
  { path: "social/calendar", element: <SocialCalendar /> },
  { path: "documents", element: <Documents /> },
  { path: "documents/:id", element: <DocumentView /> },
  { path: "presentations", element: <Presentations /> },
  { path: "presentations/:id", element: <PresentationEditor /> },
  { path: "brand", element: <Brands /> },
  { path: "brand/:id", element: <BrandEditor /> },
  { path: "community", element: <Community /> },
  { path: "community/:id", element: <Post /> },
  { path: "settings", element: <Settings /> },
  { path: "*", element: <NotFound /> },
];

const toastOptions = {
  duration: 3000,
  style: {
    background: "var(--color-raised)",
    color: "var(--color-ink)",
    border: "1px solid var(--color-line)",
    borderRadius: "8px",
    padding: "12px 16px",
    boxShadow: "var(--shadow-float)",
    fontSize: "14px",
  },
  success: { iconTheme: { primary: "var(--color-success)", secondary: "var(--color-raised)" } },
  // Longer, so there is time to read what to do next.
  error: { duration: 5000, iconTheme: { primary: "var(--color-danger)", secondary: "var(--color-raised)" } },
};

const App = () => {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Toaster position="bottom-right" toastOptions={toastOptions} />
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
            <Route path="*" element={<main><NotFound /></main>} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};

export default App;
