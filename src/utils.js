import { useState, useEffect } from "react";

// ── API ──────────────────────────────────────────
import { BACKEND } from "./config";
export const API_BASE = BACKEND;

// ── Class-name constants (created once, not per render) ──
export const BASE_INPUT_CLASS =
  "w-full h-12 bg-[#262626] text-sm text-white px-4 rounded-lg outline-none border border-transparent focus:border-[#facc15] transition-all placeholder-gray-500";

export const BTN_PRIMARY =
  "w-full h-11 bg-[#facc15] text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-all active:scale-[0.98]";

export const BTN_SECONDARY =
  "w-full h-11 bg-[#262626] text-white text-sm font-semibold rounded-lg border border-white/10 hover:bg-[#333] transition-colors";

// ── Debounce hook ────────────────────────────────
export function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

// ── Deterministic hash → stable username suggestions (fix #7) ──
export function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return h;
}

// ── File helper ──────────────────────────────────
export const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.readAsDataURL(file);
    r.onload = () => resolve(r.result);
    r.onerror = reject;
  });

// ── Derived-value helpers (use directly with useMemo, no effects) ──
export function calcPasswordStrength(pwd) {
  let s = 0;
  if (pwd.length > 5) s++;
  if (pwd.length > 8) s++;
  if (/[A-Z]/.test(pwd)) s++;
  if (/[0-9]/.test(pwd)) s++;
  if (/[^A-Za-z0-9]/.test(pwd)) s++;
  return s;
}

export function isEmailValid(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
