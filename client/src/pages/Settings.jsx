import { createElement, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { Page, PageHeader } from "../components/Page";
import PasswordInput from "../components/PasswordInput";
import PasswordRules from "../components/PasswordRules";
import { Field } from "../components/ToolWorkspace";
import { useAuth } from "../context/auth";
import { useTheme } from "../lib/theme";
import { newPasswordProps } from "../utils/password";
import { inputClass } from "../utils/toolWorkspace";

const emptyPasswords = { currentPassword: "", password: "" };

const themes = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Monitor],
];

const Section = ({ title, description, children }) => (
  <section className="panel space-y-4 p-5 sm:p-6">
    <div>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const Settings = () => {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { preference, setTheme } = useTheme();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [busy, setBusy] = useState("");
  const unsaved = name.trim() !== user?.name;

  const run = async (step, task) => {
    setBusy(step);
    try {
      await task();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy("");
    }
  };

  const saveName = (event) => {
    event.preventDefault();
    run("name", async () => {
      const data = await updateProfile({ name });
      setName(data.user.name);
      toast.success(data.message);
    });
  };

  const savePassword = (event) => {
    event.preventDefault();
    run("password", async () => {
      await changePassword(passwords);
      setPasswords(emptyPasswords);
      toast.success("Password changed. Other devices were signed out.");
    });
  };

  const setPassword = (field) => (event) =>
    setPasswords((current) => ({ ...current, [field]: event.target.value }));

  return (
    <Page>
      <div className="pb-8">
        <PageHeader title="Settings" description="Your profile, appearance and security." />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Section title="Profile" description="Shown on anything you publish.">
            <form onSubmit={saveName} className="space-y-4">
              <Field label="Name">
                <input
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-wrap items-center gap-3">
                <button disabled={Boolean(busy) || !name.trim() || !unsaved} className="btn btn-secondary">
                  {busy === "name" ? "Saving…" : "Save name"}
                </button>
                {unsaved && <span className="text-sm text-warning">Unsaved changes</span>}
              </div>
            </form>
          </Section>

          <Section title="Appearance" description="Saved in this browser.">
            <div role="group" aria-label="Theme" className="inline-flex flex-wrap gap-1 rounded-lg border border-line p-1">
              {themes.map(([value, label, icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={preference === value}
                  onClick={() => setTheme(value)}
                  className={`btn ${preference === value ? "bg-hover text-ink" : "btn-ghost"}`}
                >
                  {createElement(icon, { className: "h-4 w-4" })}
                  {label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Account" description={user?.email}>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="btn btn-secondary"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </Section>
        </div>

        <Section title="Password" description="Changing it signs out your other devices.">
          <form onSubmit={savePassword} className="space-y-4">
            <Field group label="Current password">
              <PasswordInput
                required
                aria-label="Current password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={setPassword("currentPassword")}
              />
            </Field>
            <Field group label="New password">
              <PasswordInput
                {...newPasswordProps}
                aria-label="New password"
                value={passwords.password}
                onChange={setPassword("password")}
              />
              <PasswordRules value={passwords.password} />
            </Field>
            <button disabled={Boolean(busy)} className="btn btn-secondary">
              {busy === "password" ? "Changing…" : "Change password"}
            </button>
          </form>
        </Section>
      </div>
    </Page>
  );
};

export default Settings;
