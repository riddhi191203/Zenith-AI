import { useCallback, useEffect, useState } from "react";
import api from "../../lib/api";

export const useDrafts = () => {
  const [drafts, setDrafts] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/social/drafts");
      setDrafts(data.drafts);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { drafts, error, load };
};
