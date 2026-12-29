import { useState } from "react";
import toast from "react-hot-toast";
import { Field } from "../components/ToolWorkspace";
import { useAuth } from "../context/auth";
import { inputClass } from "../utils/toolWorkspace";

const emptyPasswords = { currentPassword: "", password: "" };

const Section = ({ title, children }) => (
  <div className="grid gap-4 border-t border-line py-8 md:grid-cols-[10rem_minmax(0,1fr)]">
    <h2 className="text-sm font-semibold">{title}</h2>
    <div className="min-w-0 max-w-sm">{children}</div>
  </div>
);

const Settings = () => {
  const { user, updateProfile, changePassword } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [busy, setBusy] = useState("");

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
    <section className="h-full overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-4xl px-6 py-8 lg:px-12 lg:py-12">
        <header className="pb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-2 text-sm text-muted">{user?.email}</p>
        </header>

        <Section title="Profile">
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
            <button disabled={Boolean(busy) || !name.trim() || name.trim() === user?.name} className="btn btn-secondary">
              {busy === "name" ? "Saving..." : "Save name"}
            </button>
          </form>
        </Section>

        <Section title="Password">
          <form onSubmit={savePassword} className="space-y-4">
            <Field label="Current password">
              <input
                required
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={setPassword("currentPassword")}
                className={inputClass}
              />
            </Field>
            <Field label="New password">
              <input
                required
                type="password"
                minLength={6}
                maxLength={72}
                autoComplete="new-password"
                value={passwords.password}
                onChange={setPassword("password")}
                className={inputClass}
              />
            </Field>
            <button disabled={Boolean(busy)} className="btn btn-secondary">
              {busy === "password" ? "Changing..." : "Change password"}
            </button>
          </form>
        </Section>
      </div>
    </section>
  );
};

export default Settings;
