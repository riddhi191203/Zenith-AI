import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/auth";

// Keeps a tool's work through refreshes and page changes, separately for each account.
export const useStoredState = (name, initial) => {
  const { user } = useAuth();
  const key = `zenith:${name}:${user?.id}`;

  const [value, setValue] = useState(() => {
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem(key)) };
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be full or blocked; the page still works.
    }
  }, [key, value]);

  const update = useCallback((changes) => setValue((current) => ({ ...current, ...changes })), []);

  return [value, update];
};
