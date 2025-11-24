// src/utils/api.js
export const BACKEND = import.meta.env.VITE_BACKEND_URL || process.env.REACT_APP_API_BASE || "http://localhost:5000";

export async function api(path, opts = {}) {
  const url = `${BACKEND}${path}`;
  const headers = opts.headers || {};
  const token = localStorage.getItem("token");
  if (token) headers['Authorization'] = token.startsWith("Bearer") ? token : `Bearer ${token}`;
  const res = await fetch(url, { ...opts, headers });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return text; }
}
