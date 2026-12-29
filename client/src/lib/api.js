import axios from "axios";
import { reportSessionExpired } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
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
  if (error.response?.data?.message) error.message = error.response.data.message;
  return Promise.reject(error);
});

export default api;
