import { useCallback, useEffect, useRef, useState } from "react";

// Loads one item, saves it shortly after each change and again when the page is left.
// `load` and `save` must keep the same identity for the life of the component.
export const useAutosave = (load, save) => {
  const [value, setValue] = useState(null);
  const [error, setError] = useState("");
  // "saved", "waiting", "saving", or why the last save failed.
  const [status, setStatus] = useState("saved");
  // The newest value, what the server has, and the save in progress.
  const latest = useRef(null);
  const stored = useRef("");
  const queue = useRef(Promise.resolve());
  const timer = useRef(null);

  const reload = useCallback(async () => {
    setError("");
    try {
      latest.current = await load();
      stored.current = JSON.stringify(latest.current);
      setValue(latest.current);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [load]);

  // One save at a time, so an older version can never land after a newer one.
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      const next = JSON.stringify(latest.current);
      if (next === stored.current) return setStatus("saved");
      setStatus("saving");
      try {
        await save(latest.current);
        stored.current = next;
        setStatus(JSON.stringify(latest.current) === next ? "saved" : "waiting");
      } catch (saveError) {
        setStatus(saveError.message || "Something went wrong.");
      }
    });
  }, [save]);

  useEffect(() => {
    reload();
    const warn = (event) => {
      if (latest.current && JSON.stringify(latest.current) !== stored.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (latest.current) flush();
    };
  }, [reload, flush]);

  const change = (changes) => {
    latest.current = { ...latest.current, ...changes };
    setValue(latest.current);
    setStatus("waiting");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  };

  const failed = !["saved", "saving", "waiting"].includes(status);
  const label = failed ? `Not saved: ${status}` : status === "saved" ? "Saved" : "Saving…";

  return { value, change, error, reload, flush, failed, label };
};
