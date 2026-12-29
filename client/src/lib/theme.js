import { useSyncExternalStore } from "react";

// "system", "light" or "dark". index.html applies the same rule before the first paint.
export const THEME_KEY = "theme";
const CHANGED = "themechange";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

const read = () => {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
};

const resolve = (preference) => (preference === "system" ? (media().matches ? "dark" : "light") : preference);

const apply = () => {
  document.documentElement.dataset.theme = resolve(read());
};

export const setTheme = (preference) => {
  if (preference === "system") localStorage.removeItem(THEME_KEY);
  else localStorage.setItem(THEME_KEY, preference);
  apply();
  window.dispatchEvent(new Event(CHANGED));
};

const subscribe = (notify) => {
  const update = () => {
    apply();
    notify();
  };
  const system = media();
  system.addEventListener("change", update);
  window.addEventListener(CHANGED, update);
  // A change made in another tab.
  window.addEventListener("storage", update);
  return () => {
    system.removeEventListener("change", update);
    window.removeEventListener(CHANGED, update);
    window.removeEventListener("storage", update);
  };
};

export const useTheme = () => {
  // One string, so React can compare snapshots.
  const [preference, resolved] = useSyncExternalStore(subscribe, () => `${read()} ${resolve(read())}`).split(" ");
  return { preference, resolved, setTheme };
};
