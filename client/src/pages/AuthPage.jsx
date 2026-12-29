import React, { useState } from "react";
import toast from "react-hot-toast";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/auth";

const modeCopy = {
  login: {
    title: "Sign in",
    description: "Use your email.",
    button: "Sign in",
  },
  register: {
    title: "Create account",
    description: "Takes a few seconds.",
    button: "Create account",
  },
  forgot: {
    title: "Reset password",
    description: "We'll email you a link.",
    button: "Send reset link",
  },
  reset: {
    title: "New password",
    description: "At least 6 characters.",
    button: "Update password",
  },
};

const sidePanelCopy = {
  login: { title: "Pick up where you left off." },
  register: { title: "One workspace for drafts and images." },
  forgot: { title: "Get back in." },
  reset: { title: "Choose a new password." },
};

const workspaceHighlights = [
  { label: "Write", detail: "articles, titles" },
  { label: "Design", detail: "images, cut-outs" },
  { label: "Publish", detail: "posts" },
  { label: "Review", detail: "resumes" },
];

const AuthInput = ({ icon, ...props }) => (
  <label className="relative block">
    {React.createElement(icon, {
      className: "absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted",
    })}
    <input className="field h-12 pl-12" aria-label={props.placeholder} {...props} />
  </label>
);

const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("token") ? "reset" : "login");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    token: searchParams.get("token") || "",
  });
  const { forgotPassword, login, register, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const copy = modeCopy[mode];
  const sideCopy = sidePanelCopy[mode];
  const destination = location.state?.from || "/ai";

  const switchMode = (nextMode) => {
    setMode(nextMode);
  };

  const updateForm = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      if (mode === "login") {
        const data = await login({ email: form.email, password: form.password });
        if (!data.success) return toast.error(data.message);
        toast.success("Welcome back");
        navigate(destination, { replace: true });
        return;
      }

      if (mode === "register") {
        const data = await register({
          name: form.name,
          email: form.email,
          password: form.password,
        });
        if (!data.success) return toast.error(data.message);
        toast.success("Account created");
        navigate(destination, { replace: true });
        return;
      }

      if (mode === "forgot") {
        const data = await forgotPassword({ email: form.email });
        if (!data.success) return toast.error(data.message);
        toast.success(data.message, { duration: 6000 });
        return;
      }

      const data = await resetPassword({
        token: form.token,
        password: form.password,
      });
      if (!data.success) return toast.error(data.message);
      toast.success(data.message);
      switchMode("login");
      setForm((current) => ({ ...current, password: "", token: "" }));
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid h-screen overflow-hidden bg-canvas lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="hidden flex-col justify-between border-r border-line bg-surface p-12 lg:flex">
        <Link to="/" className="text-base font-semibold">
          Zenith AI
        </Link>

        <div>
          <h1 className="max-w-sm text-4xl font-semibold leading-tight tracking-tight">{sideCopy.title}</h1>

          <ul className="mt-12 border-t border-line">
            {workspaceHighlights.map(({ label, detail }) => (
              <li key={label} className="flex items-baseline justify-between gap-4 border-b border-line py-3">
                <span className="text-sm font-medium">{label}</span>
                <span className="meta">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="flex min-h-0 flex-col justify-center overflow-y-auto p-6 sm:p-12 lg:px-24">
        <div className="w-full max-w-sm">
          <Link to="/" className="mb-12 block text-base font-semibold lg:hidden">
            Zenith AI
          </Link>

          <h2 className="text-3xl font-semibold tracking-tight">{copy.title}</h2>
          <p className="mt-2 text-sm text-muted">{copy.description}</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            {mode === "register" && (
              <AuthInput
                icon={User}
                required
                value={form.name}
                onChange={updateForm("name")}
                placeholder="Full name"
              />
            )}

            {mode !== "reset" && (
              <AuthInput
                icon={Mail}
                required
                type="email"
                value={form.email}
                onChange={updateForm("email")}
                placeholder="Email address"
              />
            )}

            {mode !== "forgot" && (
              <AuthInput
                icon={Lock}
                required
                minLength={mode === "login" ? undefined : 6}
                maxLength={mode === "login" ? undefined : 72}
                type="password"
                value={form.password}
                onChange={updateForm("password")}
                placeholder={mode === "reset" ? "New password" : "Password"}
              />
            )}

            {mode === "login" && (
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="cursor-pointer text-sm text-muted underline underline-offset-4 hover:text-ink"
              >
                Forgot password?
              </button>
            )}

            <button disabled={loading} className="btn btn-primary h-12 w-full">
              {loading ? <span className="spinner" /> : copy.button}
            </button>
          </form>

          <div className="mt-8 border-t border-line pt-4 text-sm">
            {mode !== "login" && (
              <button type="button" onClick={() => switchMode("login")} className="cursor-pointer text-accent">
                Back to sign in
              </button>
            )}
            {mode === "login" && (
              <button type="button" onClick={() => switchMode("register")} className="cursor-pointer text-accent">
                Create an account
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default AuthPage;
