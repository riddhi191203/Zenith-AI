import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Palette, Trash2 } from "lucide-react";
import api from "../../lib/api";
import ConfirmDialog from "../../components/ConfirmDialog";
import LoadError from "../../components/LoadError";
import { EmptyState, Page, PageHeader } from "../../components/Page";
import { RowsSkeleton } from "../../components/Skeleton";
import { Field } from "../../components/ToolWorkspace";
import { formatDate } from "../../utils/creations";
import { inputClass, toolOptions } from "../../utils/toolWorkspace";

const newKey = () => `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const Brands = () => {
  const [brands, setBrands] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [doomed, setDoomed] = useState(null);
  const [form, setForm] = useState({ brief: "", audience: "", tone: "", language: "" });
  const navigate = useNavigate();
  // The same request keeps its key, so a double press or a retry makes one kit.
  const key = useRef({});
  const set = (changes) => setForm((current) => ({ ...current, ...changes }));

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/brands");
      setBrands(data.brands);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (body, name) => {
    setBusy(name);
    try {
      const signature = JSON.stringify(body);
      if (key.current.signature !== signature) key.current = { signature, key: newKey() };
      const { data } = await api.post("/api/brands", { ...body, key: key.current.key });
      navigate(`/ai/brand/${data.id}`);
    } catch (createError) {
      toast.error(createError.message);
      setBusy("");
    }
  };

  const remove = async (brand) => {
    try {
      const { data } = await api.delete(`/api/brands/${brand.id}`);
      toast.success(data.message);
      await load();
    } catch (removeError) {
      toast.error(removeError.message);
    }
  };

  return (
    <Page>
      <PageHeader title="Brand Studio" description="Names, colours, logo marks and a guide for a new brand." />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          create(form, "write");
        }}
        className="panel mt-6 space-y-4 p-4 sm:p-5"
      >
        <Field label="What is the business?">
          <textarea required minLength={3} maxLength={1000} rows={3} value={form.brief} onChange={(e) => set({ brief: e.target.value })} placeholder="Rain barrels for small city gardens" className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Audience">
            <input maxLength={100} value={form.audience} onChange={(e) => set({ audience: e.target.value })} className={inputClass} />
          </Field>
          {[["tone", "Tone", toolOptions.tones], ["language", "Language", toolOptions.languages]].map(([name, label, options]) => (
            <Field key={name} label={label}>
              <select value={form[name]} onChange={(e) => set({ [name]: e.target.value })} className={inputClass}>
                <option value="">Any</option>
                {options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </Field>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={Boolean(busy)} className="btn btn-primary">
            {busy === "write" && <span className="spinner" />}
            {busy === "write" ? "Thinking…" : "Create brand kit"}
          </button>
          <button type="button" disabled={Boolean(busy)} onClick={() => create({}, "blank")} className="btn btn-secondary">
            Start blank
          </button>
          <p className="text-sm text-muted">Creating a kit uses one of your daily AI requests.</p>
        </div>
      </form>

      {error ? (
        <LoadError onRetry={load} message={error} />
      ) : !brands ? (
        <RowsSkeleton />
      ) : brands.length === 0 ? (
        <EmptyState icon={Palette} title="No brand kits yet" description="Your kits will be listed here." />
      ) : (
        <ul className="mt-6 border-t border-line">
          {brands.map((brand) => (
            <li key={brand.id} className="flex items-center gap-3 border-b border-line py-3">
              <span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-full border border-line" style={{ background: brand.color }} />
              <Link to={`/ai/brand/${brand.id}`} className="group min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium break-all group-hover:text-accent">{brand.name}</span>
                <span className="meta block">{[brand.tagline, formatDate(brand.updated_at)].filter(Boolean).join(" · ")}</span>
              </Link>
              <button type="button" aria-label={`Delete brand kit: ${brand.name}`} title="Delete" onClick={() => setDoomed(brand)} className="btn btn-icon btn-ghost hover:text-danger">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {doomed && (
        <ConfirmDialog danger title="Delete this brand kit?" confirmLabel="Delete" onConfirm={() => remove(doomed)} onClose={() => setDoomed(null)}>
          <p className="break-words">"{doomed.name}" will be removed. Files you downloaded stay with you.</p>
        </ConfirmDialog>
      )}
    </Page>
  );
};

export default Brands;
