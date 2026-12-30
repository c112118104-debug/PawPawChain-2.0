import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api"
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pawpaw-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function uploadUrl(path) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  if (path.startsWith("/uploads")) {
    const apiBase = import.meta.env.VITE_API_URL;
    if (apiBase?.startsWith("http")) return new URL(path, apiBase).toString();
    if (typeof window !== "undefined" && window.location.hostname === "localhost") {
      return `http://localhost:4000${path}`;
    }
  }
  return path;
}
