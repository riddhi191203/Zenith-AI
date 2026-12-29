import axios from "axios";
import { reportSessionExpired } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  // Generation can be slow, but a spinner must not run for ever.
  timeout: 180_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Show the server's explanation (rate limit, bad file) instead of "status code 429".
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) {
    reportSessionExpired(error.config.headers.Authorization?.replace("Bearer ", ""));
  }
  const message = error.response?.data?.message;
  if (message) error.message = message;
  else if (error.code === "ECONNABORTED") error.message = "The server took too long. Check Projects before trying again.";
  // No reply at all: say what to check instead of "Network Error".
  else if (!error.response && error.code === "ERR_NETWORK") error.message = "Can't reach the server. Check your connection and try again.";
  // A 404 with no explanation means this app and its server are different versions.
  if (error.response?.status === 404 && message === "Not found") {
    error.message = "The server doesn't offer this yet. Restart or redeploy the API.";
  }
  return Promise.reject(error);
});

export default api;
