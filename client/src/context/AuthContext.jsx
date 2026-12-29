import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../lib/api";
import { SESSION_EXPIRED } from "../lib/session";
import { AuthContext } from "./auth";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(readStoredUser);

  const saveSession = useCallback((data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  }, []);

  const login = useCallback(async (payload) => {
    const { data } = await api.post("/api/auth/login", payload);
    if (data.success) saveSession(data);
    return data;
  }, [saveSession]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("/api/auth/register", payload);
    if (data.success) saveSession(data);
    return data;
  }, [saveSession]);

  const forgotPassword = useCallback(async (payload) => {
    const { data } = await api.post("/api/auth/forgot-password", payload);
    return data;
  }, []);

  const resetPassword = useCallback(async (payload) => {
    const { data } = await api.post("/api/auth/reset-password", payload);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const expire = () => {
      logout();
      toast.error("Please sign in again.", { id: SESSION_EXPIRED });
    };
    window.addEventListener(SESSION_EXPIRED, expire);
    return () => window.removeEventListener(SESSION_EXPIRED, expire);
  }, [logout]);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.patch("/api/auth/profile", payload);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }, []);

  // Other devices are signed out; this one gets a new token.
  const changePassword = useCallback(async (payload) => {
    const { data } = await api.post("/api/auth/change-password", payload);
    saveSession(data);
    return data;
  }, [saveSession]);

  const value = useMemo(
    () => ({
      changePassword,
      isAuthenticated: Boolean(token),
      login,
      logout,
      forgotPassword,
      register,
      resetPassword,
      token,
      updateProfile,
      user,
    }),
    [changePassword, forgotPassword, login, logout, register, resetPassword, token, updateProfile, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
