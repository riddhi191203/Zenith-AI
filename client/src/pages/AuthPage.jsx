import { createElement, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Eraser, FileText, Image, Layers, Mail, User } from "lucide-react";
import Brand from "../components/Brand";
import PasswordInput from "../components/PasswordInput";
import PasswordRules from "../components/PasswordRules";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/auth";
import { newPasswordProps } from "../utils/password";

const modeCopy = {
  login: { title: "Welcome back", tab: "Sign in", description: "Sign in to pick up where you left off.", button: "Sign in" },
  register: {
    title: "Create your account",
    tab: "Create account",
    description: "A name, an email and a password. That's all.",
    button: "Create account",
  },
  forgot: { title: "Reset password", tab: "Reset password", description: "We'll email you a link.", button: "Send reset link" },
  reset: { title: "New password", tab: "New password", description: "Choose a password you don't use elsewhere.", button: "Update password" },
};

const highlights = [
  [Layers, "bg-studio", "Write", "Titles, a full article and a cover from one topic."],
  [Image, "bg-images", "Design", "Images in nine styles and four aspect ratios."],
  [Eraser, "bg-cutout", "Clean up", "Transparent cut-outs from your photos."],
  [FileText, "bg-resume", "Review", "An estimated resume score with fixes."],
];

const Label = ({ id, text, children }) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-sm font-medium">
      {text}
    </label>
    {children}
  </div>
);

// The icon sits inside the field, ahead of the text.
const IconField = ({ icon, ...props }) => (
  <div className="relative">
    {createElement(icon, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" })}
    <input {...props} className="field pl-10" />
  </div>
);

const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("token") ? "reset" : "login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    token: searchParams.get("token") || "",
  });
  const { forgotPassword, isAuthenticated, login, register, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const copy = modeCopy[mode];
  const destination = location.state?.from || "/ai";
  const choosing = mode === "register" || mode === "reset";

  useEffect(() => {
    document.title = `${copy.tab} · Zenith AI`;
    return () => {
      document.title = "Zenith AI";
    };
  }, [copy.tab]);

  // Already signed in: there is nothing to do here, unless a reset link was opened.
  if (isAuthenticated && mode !== "reset") return <Navigate to={destination} replace />;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setNotice("");
  };

  const updateForm = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError("");
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");

    const actions = {
      login: () => login({ email: form.email, password: form.password }),
      register: () => register({ name: form.name, email: form.email, password: form.password }),
      forgot: () => forgotPassword({ email: form.email }),
      reset: () => resetPassword({ token: form.token, password: form.password }),
    };

    try {
      const data = await actions[mode]();
      // Shown on the form, next to what needs correcting.
      if (!data.success) return setError(data.message);

      if (mode === "forgot") return setNotice(data.message);
      if (mode === "reset") {
        switchMode("login");
        setNotice(data.message);
        setForm((current) => ({ ...current, password: "", token: "" }));
        return;
      }
      toast.success(mode === "login" ? "Welcome back" : "Account created");
      navigate(destination, { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between gap-12 wash border-r border-line bg-surface p-12 lg:flex xl:p-16">
        <Brand />

        <div className="max-w-md">
          <p className="text-balance text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Write, design and publish.</p>
          <ul className="mt-10 space-y-5">
            {highlights.map(([icon, color, label, detail]) => (
              <li key={label} className="flex items-start gap-4">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white ${color}`}>
                  {createElement(icon, { "aria-hidden": true, className: "h-5 w-5" })}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-sm leading-6 text-muted">{detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-muted">Your work stays private until you publish it.</p>
      </aside>

      <div className="flex min-w-0 flex-col px-4 py-4 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link to="/" className="hidden min-h-11 items-center gap-2 text-sm text-muted hover:text-ink lg:flex">
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <div className="panel w-full max-w-md p-6 sm:p-8">
            <h1 className="text-3xl font-semibold tracking-tight">{copy.title}</h1>
            <p className="mt-2 text-sm text-muted">{copy.description}</p>

            {error && (
              <p role="alert" className="mt-6 flex items-start gap-2 rounded-lg border border-danger p-3 text-sm text-danger">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="mt-6 flex items-start gap-2 rounded-lg bg-accent-soft p-3 text-sm">
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                {notice}
              </p>
            )}

            <form key={mode} onSubmit={onSubmit} className="mt-6 space-y-4">
              {mode === "register" && (
                <Label id="name" text="Name">
                  <IconField
                    id="name"
                    name="name"
                    icon={User}
                    required
                    maxLength={80}
                    autoComplete="name"
                    placeholder="Full name"
                    value={form.name}
                    onChange={updateForm("name")}
                  />
                </Label>
              )}

              {mode !== "reset" && (
                <Label id="email" text="Email">
                  <IconField
                    id="email"
                    name="email"
                    spellCheck={false}
                    icon={Mail}
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="Email address"
                    value={form.email}
                    onChange={updateForm("email")}
                  />
                </Label>
              )}

              {mode !== "forgot" && (
                <Label id="password" text={mode === "reset" ? "New password" : "Password"}>
                  <PasswordInput
                    id="password"
                    name="password"
                    {...(choosing ? newPasswordProps : { required: true, autoComplete: "current-password" })}
                    placeholder={mode === "reset" ? "New password" : "Password"}
                    value={form.password}
                    onChange={updateForm("password")}
                  />
                  {choosing && <PasswordRules value={form.password} />}
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="ml-auto flex min-h-11 cursor-pointer items-center text-sm text-accent hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </Label>
              )}

              <button disabled={loading} className="btn btn-primary h-12 w-full">
                {loading && <span className="spinner" />}
                {copy.button}
                {!loading && <ArrowRight aria-hidden="true" className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 flex flex-wrap items-center justify-center gap-x-2 border-t border-line pt-4 text-sm text-muted">
              {mode === "login" ? "New here?" : mode === "register" ? "Already have an account?" : "Remembered it?"}
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="min-h-11 cursor-pointer font-medium text-accent hover:underline"
              >
                {mode === "login" ? "Create an account" : "Back to sign in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};

export default AuthPage;
