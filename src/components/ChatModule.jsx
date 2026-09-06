import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import {
  X, Phone, Video, Send, Mic, Smile, Image as ImageIcon,
  Info, MessageSquare, Film, Ban, Trash2, BarChart3, Plus, CircleDot,
  Search, Share, Pin, Edit2, Reply,
  ChevronLeft, CheckCircle2, Camera as ScreenshotIcon, AlertTriangle,
  Loader, WifiOff, ArrowDown, XCircle,
  ChevronUp, ChevronDown, StopCircle,
} from "lucide-react";
import { VariableSizeList as List } from "react-window";

import CallModal from "./CallModal";
import MessageBubble from "./MessageBubble";
import MediaPreview from "./MediaPreview";
import PhotoEditor from "./PhotoEditor";
import GifPicker from "./GifPicker";
import { BACKEND } from "../utils/api";

const DEBUG = new URLSearchParams(window.location.search).has("debug");

/* ─────────────────────────────────────────────
   API HELPER
   ───────────────────────────────────────────── */
const getAuthHeaders = () => {
  const token = localStorage.getItem("token") || localStorage.getItem("mintza_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};
const api = {
  async get(url) {
    const res = await fetch(`${BACKEND}${url}`, { headers: getAuthHeaders() });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Request failed (${res.status})`);
    }
    return res.json();
  },
  async post(url, body) {
    const res = await fetch(`${BACKEND}${url}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Request failed (${res.status})`);
    }
    return res.json();
  },
  async upload(url, file, filename) {
    const fd = new FormData();
    fd.append("file", file, filename);
    const res = await fetch(`${BACKEND}${url}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: fd,
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Upload failed (${res.status})`);
    }
    return res.json();
  },
};

/* ═══════════════════════════════════════════════
   E2E: ECDH P-256 → AES-GCM 256 (real two-party)
   Each device holds a persistent identity keypair in IndexedDB.
   Shared chat key = ECDH(myPrivate, peerPublic) — identical on both
   sides, never sent to the server.
   ═══════════════════════════════════════════════ */
const idb = {
  _db: null,
  async _open() {
    if (this._db) return this._db;
    this._db = await new Promise((res, rej) => {
      const rq = indexedDB.open("mintza-e2e", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("kv");
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return this._db;
  },
  async get(k) {
    try {
      const db = await this._open();
      return await new Promise((res) => {
        const rq = db.transaction("kv").objectStore("kv").get(k);
        rq.onsuccess = () => res(rq.result ?? null);
        rq.onerror = () => res(null);
      });
    } catch { return null; }
  },
  async set(k, v) {
    try {
      const db = await this._open();
      return await new Promise((res) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(v, k);
        tx.oncomplete = () => res(true);
        tx.onerror = () => res(false);
      });
    } catch { return false; }
  },
};

class CryptoService {
  constructor() {
    this.chatKeys = new Map(); // chatId -> CryptoKey
    this.myPair = null;
  }

  async getMyPair() {
    if (this.myPair) return this.myPair;
    if (!window.crypto?.subtle) return null;
    const saved = await idb.get("identity");
    if (saved) {
      const priv = await crypto.subtle.importKey(
        "jwk", saved.priv, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
      const pub = await crypto.subtle.importKey(
        "jwk", saved.pub, { name: "ECDH", namedCurve: "P-256" }, true, []);
      this.myPair = { privateKey: priv, publicKey: pub, pubJwk: saved.pub };
      return this.myPair;
    }
    const pair = await crypto.subtle.generateKey(
      { name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"]);
    const priv = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const pub = await crypto.subtle.exportKey("jwk", pair.publicKey);
    await idb.set("identity", { priv, pub });
    this.myPair = { privateKey: pair.privateKey, publicKey: pair.publicKey, pubJwk: pub };
    return this.myPair;
  }

  async publishIdentity(apiClient) {
    if (await idb.get("published")) return;
    const p = await this.getMyPair();
    if (!p) return;
    try {
      await apiClient.post("/api/users/me/keys", { publicKey: p.pubJwk });
      await idb.set("published", true);
    } catch { /* retried next session */ }
  }

  async getChatKey(chatId, peerPubJwk) {
    if (!peerPubJwk || !window.crypto?.subtle) return null;
    if (this.chatKeys.has(chatId)) return this.chatKeys.get(chatId);
    try {
      const me = await this.getMyPair();
      const peer = await crypto.subtle.importKey(
        "jwk", peerPubJwk, { name: "ECDH", namedCurve: "P-256" }, true, []);
      const key = await crypto.subtle.deriveKey(
        { name: "ECDH", public: peer }, me.privateKey,
        { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      this.chatKeys.set(chatId, key);
      return key;
    } catch { return null; }
  }

  async encrypt(text, key) {
    if (!key || !text) return text;
    try {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
      return btoa(JSON.stringify({ iv: [...iv], data: [...new Uint8Array(ct)] }));
    } catch { return text; }
  }

  async decrypt(enc, key) {
    if (!enc || !key) return enc;
    if (typeof enc !== "string" || /^(https?:|blob:|file:|data:)/.test(enc)) return enc;
    try {
      const p = JSON.parse(atob(enc));
      if (!p?.iv || !p?.data) return enc; // legacy plaintext passes through
      const pt = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(p.iv) }, key, new Uint8Array(p.data));
      return new TextDecoder().decode(pt);
    } catch { return enc; }
  }

  // Media E2E: IV prepended to ciphertext — no backend changes needed
  async encryptBlob(blob, key) {
    if (!key) return blob;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv }, key, await blob.arrayBuffer());
    return new Blob([iv, ct], { type: "application/octet-stream" });
  }
  async decryptBlob(blob, key) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12));
    return new Blob([pt]);
  }
}
const encryptionService = new CryptoService();

const isEncUrl = (u) => typeof u === "string" && /\.enc($|\?)/.test(u);

// Fetches an encrypted media URL, decrypts it, returns an object URL.
// Plaintext URLs pass through untouched. Use for <img>/<video>/<audio> src.
function useSecureMedia(url, key) {
  const [src, setSrc] = useState(url && !isEncUrl(url) ? url : null);
  useEffect(() => {
    let dead = false, obj = null;
    (async () => {
      if (!url) return setSrc(null);
      if (!isEncUrl(url)) return setSrc(url);
      if (!key) return; // wait for key before attempting
      try {
        const raw = await fetch(url).then((r) => r.blob());
        const pt = await encryptionService.decryptBlob(raw, key);
        if (!dead) { obj = URL.createObjectURL(pt); setSrc(obj); }
      } catch { if (!dead) setSrc(url); }
    })();
    return () => { dead = true; if (obj) URL.revokeObjectURL(obj); };
  }, [url, key]);
  return src;
}

/* ─────────────────────────────────────────────
   SINGLETON AUDIO CTX + CAPACITOR
   ───────────────────────────────────────────── */
const audioCtx = {
  _ctx: null,
  get() {
    if (!this._ctx)
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this._ctx.state === "suspended") this._ctx.resume();
    return this._ctx;
  },
};
const isCapacitorNative = () =>
  !!(window.Capacitor?.isNativePlatform?.());
const CAP_FS = "@capacitor/filesystem";
const CAP_MEDIA = "@capacitor-community/media";
async function nativeFileToBlob(fp, mime) {
  const { Filesystem } = await import(CAP_FS);
  const r = await Filesystem.readFile({ path: fp });
  const raw = atob(r.data);
  const a = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i);
  return new Blob([a], { type: mime });
}

/* ═══════════════════════════════════════════════
   THEME TOKENS
   ═══════════════════════════════════════════════ */
const T = {
  bgDarkest: "#111214",
  bgDark: "#1E1F22",
  bgMid: "#2B2D31",
  bgCard: "#2F3136",
  bgCardHover: "#363840",
  bgInput: "#383A40",
  accentFrom: "#4F46E5",
  accentTo: "#7C3AED",
  accentMid: "#6D5CE7",
  accentGlow: "rgba(109,92,231,0.15)",
  textPrimary: "#F2F3F5",
  textSecondary: "#B5BAC1",
  textMuted: "#6D6F78",
  textDim: "#4E5058",
  border: "rgba(255,255,255,0.06)",
  borderFocus: "rgba(109,92,231,0.5)",
  green: "#23A559",
  red: "#F23F43",
  yellow: "#F0B232",
};

/* ─────────────────────────────────────────────
   SUB-COMPONENTS
   ───────────────────────────────────────────── */
const DateSeparator = ({ label }) => (
  <div className="flex items-center justify-center w-full py-3 px-4">
    <div className="flex items-center gap-3 w-full max-w-[320px]">
      <div className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${T.border})` }} />
      <span className="text-[11px] font-semibold tracking-wide uppercase shrink-0"
        style={{ color: T.textMuted }}>
        {label}
      </span>
      <div className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, ${T.border}, transparent)` }} />
    </div>
  </div>
);

const UnreadBanner = ({ count }) => (
  <div className="flex items-center justify-center w-full py-2 px-4">
    <button
      className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[12px] font-bold text-white transition hover:brightness-110 active:scale-95"
      style={{
        background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
        boxShadow: `0 4px 16px ${T.accentGlow}`,
      }}
    >
      <ArrowDown size={13} /> {count} New Message{count !== 1 ? "s" : ""}
    </button>
  </div>
);

const EliteAlertBanner = ({ alert, onDismiss }) => {
  if (!alert) return null;
  return (
    <div
      className="absolute top-3 left-3 right-3 z-40 flex items-center gap-3 p-3.5 rounded-xl text-white animate-fade-in"
      style={{ background: `linear-gradient(135deg, ${T.red}, #E0245E)` }}
    >
      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
        <ScreenshotIcon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-bold">Security Alert</p>
        <p className="text-[11px] opacity-80 truncate">
          {alert.message || "Someone took a screenshot."}
        </p>
      </div>
      <button onClick={onDismiss}
        className="p-1 rounded-full hover:bg-white/20 transition shrink-0">
        <X size={14} />
      </button>
    </div>
  );
};

const SuspensionBanner = ({ restrictions, onDismiss }) => {
  if (!restrictions.suspendedUntil && !restrictions.isBanned) return null;
  const isPerm =
    restrictions.isBanned || restrictions.suspendedUntil === "Permanent";
  const dur = isPerm
    ? "Permanent"
    : restrictions.warningCount >= 5
    ? "10 Weeks"
    : "2 Weeks";
  return (
    <div
      className="absolute bottom-14 left-3 right-3 z-40 p-3.5 rounded-xl border animate-fade-in"
      style={{ background: T.bgDark, borderColor: `${T.red}40` }}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: `${T.red}20`, color: T.red }}>
          <Ban size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold" style={{ color: T.red }}>
            {isPerm ? "Account Banned" : "Messaging Suspended"}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: T.textMuted }}>
            {isPerm
              ? "You have been permanently banned."
              : `Suspended for ${dur}. (${restrictions.warningCount}/5 Warnings)`}
          </p>
        </div>
        <button onClick={onDismiss}
          className="p-1 rounded hover:bg-white/5" style={{ color: T.textDim }}>
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

const TypingIndicator = ({ name }) => (
  <div className="flex items-center gap-2.5 px-5 py-1.5 select-none shrink-0">
    <div className="flex items-center gap-1">
      {[0, 150, 300].map((d) => (
        <span key={d} className="w-[5px] h-[5px] rounded-full animate-bounce"
          style={{ background: T.accentMid, animationDelay: `${d}ms`, animationDuration: "1.1s" }} />
      ))}
    </div>
    <span className="text-[12px] italic" style={{ color: T.textMuted }}>
      <span style={{ color: T.textSecondary }}>{name}</span> is typing
      <span className="animate-pulse">...</span>
    </span>
  </div>
);

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = [
    "😀", "😂", "😍", "🥰", "😎", "🤔", "👍", "👎", "🔥", "❤️",
    "🎉", "✨", "💯", "👀", "🙏", "💪", "😭", "😡", "🤯", "🥳",
    "😴", "🤒", "🤢", "👻", "💩", "🫡", "🤝", "💕", "🥺", "😏",
  ];
  return (
    <div
      className="absolute bottom-16 left-3 z-50 p-3 rounded-2xl shadow-2xl animate-scale-in grid grid-cols-6 gap-1 w-[280px]"
      style={{
        background: `${T.bgMid}ee`,
        backdropFilter: "blur(20px)",
        border: `1px solid ${T.border}`,
      }}
    >
      {emojis.map((e, i) => (
        <button key={i}
          onClick={() => { onSelect(e); onClose(); }}
          className="text-[26px] p-1.5 rounded-lg hover:bg-white/10 transition active:scale-90">
          {e}
        </button>
      ))}
    </div>
  );
};

const AttachmentMenu = ({ onSelect, onClose }) => {
  const items = [
    { icon: ImageIcon, label: "Photo", color: "#4F46E5" },
    { icon: ScreenshotIcon, label: "Camera", color: "#7C3AED" },
    { icon: Film, label: "GIF", color: "#EC4899" },
    { icon: BarChart3, label: "Poll", color: "#F59E0B" },
  ];
  return (
    <div className="absolute bottom-14 left-2 z-50 p-2 rounded-xl shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}>
      {items.map((item, i) => (
        <button key={i}
          onClick={() => { onSelect(item.label.toLowerCase()); onClose(); }}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-white/5 transition text-left min-w-[160px]">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: `${item.color}20`, color: item.color }}>
            <item.icon size={16} />
          </div>
          <span className="text-[13px] font-medium" style={{ color: T.textPrimary }}>
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
};

const PollCreator = ({ onSend, onClose }) => {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["", ""]);
  const [dur, setDur] = useState("24h");
  const send = () => {
    const v = opts.filter((o) => o.trim());
    if (!q.trim() || v.length < 2) return;
    onSend({ question: q, options: v, duration: dur, voters: {}, totalVotes: 0 });
    onClose();
  };
  return (
    <div
      className="p-5 rounded-2xl max-w-md w-full mx-auto shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}
    >
      <h3 className="text-lg font-bold mb-5 flex items-center gap-2"
        style={{ color: T.textPrimary }}>
        <BarChart3 size={18} style={{ color: T.accentMid }} /> Create Poll
      </h3>
      <input value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Ask a question..."
        className="w-full rounded-xl p-3.5 mb-3 text-sm outline-none transition"
        style={{ background: T.bgInput, border: `1px solid ${T.border}`, color: T.textPrimary }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)} />
      <div className="space-y-2 mb-4">
        {opts.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={12} style={{ color: T.textDim }} />
            <input value={opt}
              onChange={(e) => {
                const o = [...opts];
                o[i] = e.target.value;
                setOpts(o);
              }}
              placeholder={`Option ${i + 1}`} maxLength={150}
              className="flex-1 rounded-lg p-2.5 text-sm border outline-none transition"
              style={{ background: T.bgInput, borderColor: T.border, color: T.textPrimary }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)} />
            {opts.length > 2 && (
              <button
                onClick={() => setOpts(opts.filter((_, idx) => idx !== i))}
                className="p-1.5 rounded-lg hover:bg-white/5 transition"
                style={{ color: T.red }}>
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button onClick={() => opts.length < 10 && setOpts([...opts, ""])}
        className="text-sm flex items-center gap-1.5 mb-5 transition"
        style={{ color: T.accentMid }}>
        <Plus size={15} /> Add Option
      </button>
      <div className="flex gap-2 mb-6 flex-wrap">
        {[{ l: "5m", v: "5m" }, { l: "1h", v: "1h" }, { l: "24h", v: "24h" }].map((d) => (
          <button key={d.v} onClick={() => setDur(d.v)}
            className="px-4 py-1.5 rounded-full text-[11px] font-bold border transition-all"
            style={
              dur === d.v
                ? {
                    background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                    border: "transparent",
                    color: "white",
                  }
                : { borderColor: T.border, color: T.textMuted }
            }>
            {d.l}
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        <button onClick={onClose}
          className="flex-1 py-3 rounded-xl font-semibold transition"
          style={{ background: T.bgCard, color: T.textMuted }}>
          Cancel
        </button>
        <button onClick={send}
          className="flex-1 py-3 rounded-xl text-white font-bold transition"
          style={{
            background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
            boxShadow: `0 4px 16px ${T.accentGlow}`,
          }}>
          Send Poll
        </button>
      </div>
    </div>
  );
};

const ForwardModal = ({ onClose, contacts, onForward }) => {
  const [sel, setSel] = useState([]);
  const [search, setSearch] = useState("");
  const filtered = contacts.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col shadow-2xl animate-scale-in"
        style={{ background: T.bgDark, border: `1px solid ${T.border}` }}>
        <div className="flex items-center justify-between p-4 border-b shrink-0"
          style={{ borderColor: T.border }}>
          <h2 className="text-lg font-bold" style={{ color: T.textPrimary }}>
            Forward to...
          </h2>
          <button onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 transition"
            style={{ color: T.textMuted }}>
            <X size={18} />
          </button>
        </div>
        <div className="p-3 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2"
              size={15} style={{ color: T.textDim }} />
            <input type="text" placeholder="Search..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-sm outline-none transition"
              style={{ background: T.bgInput, color: T.textPrimary, border: `1px solid ${T.border}` }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filtered.map((c) => (
            <div key={c.id}
              onClick={() =>
                setSel((p) =>
                  p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]
                )
              }
              className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all"
              style={{
                background: sel.includes(c.id) ? T.accentGlow : "transparent",
                border: sel.includes(c.id)
                  ? `1px solid ${T.accentMid}40`
                  : "1px solid transparent",
              }}>
              <div className="flex items-center gap-3">
                <img src={c.avatar} className="w-10 h-10 rounded-full object-cover" alt="" />
                <span className="text-sm font-medium" style={{ color: T.textPrimary }}>
                  {c.name}
                </span>
              </div>
              {sel.includes(c.id) ? (
                <CheckCircle2 size={20} style={{ color: T.accentMid }} />
              ) : (
                <div className="w-5 h-5 rounded-full"
                  style={{ border: `1.5px solid ${T.textDim}` }} />
              )}
            </div>
          ))}
        </div>
        <div className="p-4 border-t shrink-0" style={{ borderColor: T.border }}>
          <button
            onClick={() => {
              if (sel.length) { onForward(sel); onClose(); }
            }}
            disabled={sel.length === 0}
            className="w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-[0.98]"
            style={
              sel.length > 0
                ? {
                    background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                    color: "white",
                    boxShadow: `0 4px 16px ${T.accentGlow}`,
                  }
                : { background: T.bgCard, color: T.textDim, cursor: "not-allowed" }
            }>
            Send to {sel.length} chat{sel.length !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   FULL INFO / SETTINGS MODAL
   media grid · links · mute · block · clear · profile
   ═══════════════════════════════════════════════ */
const MediaThumb = ({ url, type, chatKey }) => {
  const src = useSecureMedia(url, chatKey);
  if (!src) return <div className="aspect-square rounded-lg" style={{ background: T.bgCard }} />;
  return type === "video" ? (
    <video src={src} className="w-full h-full object-cover" muted />
  ) : (
    <img src={src} className="w-full h-full object-cover" alt="" loading="lazy" />
  );
};

const ChatSettingsModal = ({
  chat, otherUser, messages, chatKey,
  muted, blocked,
  onToggleMute, onToggleBlock, onClearChat,
  onClose, onViewProfile,
}) => {
  const [confirmBlock, setConfirmBlock] = useState(false);

  const media = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            !m._type &&
            ["image", "gif", "video"].includes(m.type) &&
            (m.media_url || (m.content && /^https?:/.test(m.content)))
        )
        .map((m) => ({ type: m.type, url: m.media_url || m.content }))
        .slice(-24)
        .reverse(),
    [messages]
  );

  const links = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            m.type === "text" &&
            typeof m.content === "string" &&
            /https?:\/\/[^\s]+/.test(m.content)
        )
        .slice(-8)
        .reverse(),
    [messages]
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl shadow-2xl animate-scale-in overflow-hidden flex flex-col"
        style={{
          background: T.bgDark,
          border: `1px solid ${T.border}`,
          maxHeight: "85vh",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="h-32 flex flex-col items-center justify-center pt-4 shrink-0"
          style={{ background: `linear-gradient(180deg, ${T.accentGlow}, ${T.bgDark})` }}
        >
          <div
            className="w-20 h-20 rounded-full p-0.5"
            style={{ background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})` }}
          >
            <img
              src={chat.avatar}
              className="w-full h-full rounded-full object-cover border-4"
              style={{ borderColor: T.bgDark }}
              alt=""
              onError={(e) => {
                e.target.src =
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(chat.name)}`;
              }}
            />
          </div>
        </div>
        <div className="py-3 text-center border-b shrink-0" style={{ borderColor: T.border }}>
          <h2 className="text-xl font-bold" style={{ color: T.textPrimary }}>
            {chat.name || "Chat"}
          </h2>
          <p className="text-[11px] mt-1" style={{ color: T.textMuted }}>
            {otherUser?.username
              ? `@${otherUser.username}`
              : chat.type === "group"
              ? `${chat.participants.length} members`
              : "Private chat"}
          </p>
        </div>

        <div className="overflow-y-auto flex-1">
          {/* Media */}
          <p className="text-[11px] font-bold uppercase tracking-wide px-4 pt-4 pb-2"
            style={{ color: T.textMuted }}>
            Media ({media.length})
          </p>
          {media.length === 0 ? (
            <p className="text-[12px] px-4 pb-2" style={{ color: T.textDim }}>
              No photos or videos shared yet
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1 px-3 pb-2">
              {media.map((m, i) => (
                <div key={i}
                  onClick={() => window.open(m.url, "_blank")}
                  className="aspect-square rounded-lg overflow-hidden cursor-pointer"
                  style={{ background: T.bgCard }}>
                  <MediaThumb url={m.url} type={m.type} chatKey={chatKey} />
                </div>
              ))}
            </div>
          )}

          {/* Links */}
          {links.length > 0 && (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wide px-4 pt-3 pb-2"
                style={{ color: T.textMuted }}>
                Links
              </p>
              {links.map((m, i) => {
                const url = m.content.match(/https?:\/\/[^\s]+/)[0];
                return (
                  <button key={i} onClick={() => window.open(url, "_blank")}
                    className="w-full text-left px-4 py-2 text-[12px] truncate transition hover:bg-white/5"
                    style={{ color: T.accentMid }}>
                    {url}
                  </button>
                );
              })}
            </>
          )}

          {/* Mute */}
          <div className="px-4 pt-4 pb-2 space-y-1">
            <button onClick={onToggleMute}
              className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl transition hover:bg-white/5">
              <span className="text-sm" style={{ color: T.textPrimary }}>
                Mute notifications
              </span>
              <div className="w-10 h-[22px] rounded-full p-0.5 transition"
                style={{ background: muted ? T.accentMid : T.bgInput }}>
                <div className="w-[18px] h-[18px] rounded-full bg-white transition-transform"
                  style={{ transform: muted ? "translateX(18px)" : "none" }} />
              </div>
            </button>
          </div>

          {/* Actions */}
          <div className="px-4 py-3 space-y-2">
            {onViewProfile && (
              <button onClick={onViewProfile}
                className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition hover:brightness-110"
                style={{
                  background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                }}>
                View Profile
              </button>
            )}
            <button onClick={onClearChat}
              className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
              style={{ background: T.bgCard, color: T.textMuted }}>
              Clear chat (this device)
            </button>

            {blocked ? (
              <button onClick={onToggleBlock}
                className="w-full py-2.5 rounded-xl text-sm font-bold transition hover:brightness-110"
                style={{ background: `${T.green}20`, color: T.green }}>
                Unblock {chat.name}
              </button>
            ) : confirmBlock ? (
              <div className="rounded-xl p-3"
                style={{ background: `${T.red}15`, border: `1px solid ${T.red}30` }}>
                <p className="text-[12px] mb-2" style={{ color: T.red }}>
                  Block {chat.name}? They won't be able to message you.
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setConfirmBlock(false)}
                    className="flex-1 py-2 rounded-lg text-[12px]"
                    style={{ background: T.bgCard, color: T.textMuted }}>
                    Cancel
                  </button>
                  <button
                    onClick={() => { setConfirmBlock(false); onToggleBlock(); }}
                    className="flex-1 py-2 rounded-lg text-[12px] font-bold text-white"
                    style={{ background: T.red }}>
                    Block
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmBlock(true)}
                className="w-full py-2.5 rounded-xl text-sm font-bold transition hover:brightness-110"
                style={{ background: `${T.red}15`, color: T.red }}>
                Block {chat.name}
              </button>
            )}
          </div>
        </div>

        <div className="p-4 pt-2 shrink-0">
          <button onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
            style={{ background: T.bgCard, color: T.textMuted }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const InChatSearch = ({
  query, onChange, resultCount, resultIndex, onPrev, onNext, onClose,
}) => (
  <div className="flex items-center gap-2 px-3 py-2 border-b animate-fade-in shrink-0"
    style={{ background: T.bgDarkest, borderColor: T.border }}>
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2"
        size={14} style={{ color: T.textDim }} />
      <input type="text" value={query} onChange={(e) => onChange(e.target.value)}
        placeholder="Search messages..." autoFocus
        className="w-full text-sm pl-9 pr-3 py-2 rounded-lg outline-none transition"
        style={{ background: T.bgInput, color: T.textPrimary, border: `1px solid ${T.border}` }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)} />
    </div>
    {query.trim() && (
      <div className="flex items-center gap-0.5 shrink-0">
        <span className="text-[10px] tabular-nums min-w-[36px] text-center"
          style={{ color: T.textDim }}>
          {resultCount > 0 ? `${resultIndex + 1}/${resultCount}` : "0/0"}
        </span>
        <button onClick={onPrev} disabled={resultCount === 0}
          className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition">
          <ChevronUp size={16} style={{ color: T.textSecondary }} />
        </button>
        <button onClick={onNext} disabled={resultCount === 0}
          className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition">
          <ChevronDown size={16} style={{ color: T.textSecondary }} />
        </button>
      </div>
    )}
    <button onClick={onClose} className="p-1 rounded hover:bg-white/5 transition shrink-0">
      <XCircle size={16} style={{ color: T.textMuted }} />
    </button>
  </div>
);

const MessageActionPopup = ({
  message, isGroup, position, onClose,
  onReact, onDelete, onEdit, onForward, onPin, onReply, onScreenshot,
}) => {
  if (!message) return null;
  const own = message.fromSelf;
  const actions = [
    ...(own ? [{ icon: Edit2, label: "Edit", color: T.accentMid, action: onEdit }] : []),
    { icon: Reply, label: "Reply", color: "#3B82F6", action: onReply },
    ...(!own ? [{ icon: ScreenshotIcon, label: "Screenshot Alert", color: T.red, action: onScreenshot }] : []),
    ...(isGroup
      ? [{ icon: Pin, label: message.isPinned ? "Unpin" : "Pin", color: T.yellow, action: onPin }]
      : []),
    { icon: Share, label: "Forward", color: T.green, action: onForward },
    ...(own ? [{ icon: Trash2, label: "Delete", color: T.red, action: onDelete }] : []),
  ];
  return (
    <div
      className="rounded-xl shadow-2xl animate-scale-in py-1.5 min-w-[180px] z-[100]"
      style={{
        position: "fixed",
        top: position.y,
        left: position.x,
        background: T.bgDark,
        border: `1px solid ${T.border}`,
      }}
    >
      <div className="flex justify-between px-2 pb-1.5 mb-1 border-b"
        style={{ borderColor: T.border }}>
        {["❤️", "😂", "😮", "🔥", "😢", "😡"].map((em) => (
          <button key={em} onClick={() => onReact(em)}
            className="text-xl p-1 rounded hover:bg-white/5 transition active:scale-90">
            {em}
          </button>
        ))}
      </div>
      {actions.map((a, i) => (
        <button key={i}
          onClick={() => { onClose(); a.action(); }}
          className="flex items-center gap-2.5 w-full px-3 py-2 text-left text-[13px] font-medium transition hover:bg-white/5"
          style={{ color: T.textPrimary }}>
          <a.icon size={15} style={{ color: a.color }} /> {a.label}
        </button>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   VIRTUAL LIST ROW + HOISTED ELEMENT TYPES
   ═══════════════════════════════════════════════ */
const ListOuter = React.forwardRef((props, ref) => (
  <div
    {...props}
    ref={ref}
    style={{
      ...props.style,
      overflowX: "hidden",
      overflowY: "auto",
      scrollbarWidth: "thin",
      scrollbarColor: "rgba(255,255,255,0.08) transparent",
    }}
  />
));
const ListInner = React.forwardRef((props, ref) => (
  <div {...props} ref={ref} style={{ ...props.style, padding: "8px 0" }} />
));

const ChatRow = ({ index, style, data }) => {
  const rowRef = useRef(null);
  const lpTimer = useRef(null);
  const msg = data.messages[index];

  useEffect(() => {
    if (!rowRef.current || !msg) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) data.setRowH(index, e.contentRect.height);
    });
    ro.observe(rowRef.current);
    return () => ro.disconnect();
  }, [msg?.content, msg?.type, msg?._type, index, data.setRowH]);

  const onRowTouchStart = useCallback(
    (e) => {
      if (msg?._type) return;
      lpTimer.current = setTimeout(() => {
        const touch = e.touches?.[0];
        if (touch) {
          data.openCtx(
            { clientX: touch.clientX, clientY: touch.clientY, preventDefault: () => {} },
            msg.id
          );
        }
      }, 500);
    },
    [msg?.id, msg?._type, data.openCtx]
  );

  const onRowTouchEnd = useCallback(() => {
    if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; }
  }, []);

  const onRowTouchMove = useCallback(() => {
    if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; }
  }, []);

  const onRowCtx = useCallback(
    (e) => {
      e.preventDefault();
      if (!msg?._type) data.openCtx(e, msg.id);
    },
    [msg?.id, msg?._type, data.openCtx]
  );

  if (msg?._type === "date-separator") {
    return (
      <div ref={rowRef} style={style}>
        <DateSeparator label={msg._label} />
      </div>
    );
  }

  if (msg?._type === "unread-divider") {
    return (
      <div ref={rowRef} style={style}>
        <UnreadBanner count={msg._count} />
      </div>
    );
  }

  if (!msg) return null;

  const isOwn = msg.fromSelf;
  const isFirst = msg._isFirstInGroup;
  const isGroup = data.isGroup;

  const bubbleProps = {
    msg,
    chatName: data.chatName,
    currentUser: data.currentUser,
    isGroup,
    secureKey: data.chatKey, // ← MessageBubble can decrypt .enc media with this
    onLongPress: () => {},
    onVote: (msgId, optIdx) => data.handleVote(msgId, optIdx),
  };

  if (isOwn) {
    return (
      <div ref={rowRef} style={style}
        onTouchStart={onRowTouchStart}
        onTouchEnd={onRowTouchEnd}
        onTouchMove={onRowTouchMove}
        onContextMenu={onRowCtx}
        className="flex justify-end px-4 py-[2px]">
        <MessageBubble {...bubbleProps} />
      </div>
    );
  }

  if (isFirst && isGroup) {
    return (
      <div ref={rowRef} style={style}
        onTouchStart={onRowTouchStart}
        onTouchEnd={onRowTouchEnd}
        onTouchMove={onRowTouchMove}
        onContextMenu={onRowCtx}
        className="px-4 py-[2px]">
        <div className="flex items-end gap-2.5">
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0"
            style={{ background: T.bgCard, marginBottom: 20 }}>
            <img src={data.chatAvatar} className="w-full h-full object-cover" alt=""
              onError={(e) => { e.target.style.display = "none"; }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold mb-0.5 ml-1"
              style={{ color: T.accentMid }}>
              {data.chatName}
            </p>
            <MessageBubble {...bubbleProps} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={rowRef} style={style}
      onTouchStart={onRowTouchStart}
      onTouchEnd={onRowTouchEnd}
      onTouchMove={onRowTouchMove}
      onContextMenu={onRowCtx}>
      <div style={{
        paddingLeft: isGroup ? 52 : 16,
        paddingRight: 16,
        paddingTop: 2,
        paddingBottom: 2,
      }}>
        <MessageBubble {...bubbleProps} />
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   MAIN CHAT MODULE
   ═══════════════════════════════════════════════ */
const MAX_REC = 5 * 60 * 1000;

const ChatModule = ({
  chatId: propChatId,
  chatName: propChatName,
  chatAvatar: propChatAvatar,
  chatType: propChatType,
  onBack,
}) => {
  const routeParams = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const identifier =
    propChatId ||
    routeParams.id ||
    routeParams.chatId ||
    routeParams.identifier ||
    location.state?.chatId ||
    (location.state?.userId != null ? String(location.state.userId) : null);

  const listRef = useRef(null);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecRef = useRef(null);
  const audioRecRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);
  const socketRef = useRef(null);
  const audioStartRef = useRef(0);
  const audioIntRef = useRef(null);
  const rowH = useRef({});
  const sendRef = useRef(null);
  const loadMoreRef = useRef(null);
  const typeTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const unreadRef = useRef(-1);
  const prevCountRef = useRef(0);
  const fileRef = useRef(null);
  const atBottomRef = useRef(true);
  const loadingMoreRef = useRef(false);
  const realChatIdRef = useRef(propChatId);
  const meIdRef = useRef(null);
  const optimisticMap = useRef(new Map()); // tempId -> serverId
  const chatKeyRef = useRef(null);
  const blockedRef = useRef(false);

  // FIX: Added refs to prevent duplicates and race conditions
  const sentMsgIdsRef = useRef(new Set());    // server ids already in state
  const pendingOptRef = useRef(new Map());    // tempId -> serverId (in-flight)
  const statusRef = useRef(new Map());        // messageId -> last known status

  const [ctxMenu, setCtxMenu] = useState({ v: false, id: "", x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eliteAlert, setEliteAlert] = useState(null);
  const [isConnected, setIsConnected] = useState(true);
  const [listHeight, setListHeight] = useState(400);
  const [hasMore, setHasMore] = useState(true);
  const [newMsg, setNewMsg] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [showForward, setShowForward] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [msgToForward, setMsgToForward] = useState(null);
  const [recVid, setRecVid] = useState(false);
  const [recDur, setRecDur] = useState(0);
  const [recAud, setRecAud] = useState(false);
  const [audDur, setAudDur] = useState(0);
  const [restrictions, setRestrictions] = useState({
    canSendMedia: true,
    suspendedUntil: null,
    warningCount: 0,
    isBanned: false,
  });
  const [isMinor, setIsMinor] = useState(false);
  const [realChatId, setRealChatId] = useState(propChatId);
  const [meId, setMeId] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [draftOk, setDraftOk] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIdx, setSearchIdx] = useState(0);
  const [unreadIdx, setUnreadIdx] = useState(-1);
  const [showJump, setShowJump] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [previewMedia, setPreviewMedia] = useState(null);
  const [chatKey, setChatKey] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [muted, setMuted] = useState(false);

  const flashError = useCallback((msg) => {
    setFlash(msg);
    setTimeout(() => setFlash(""), 3000);
  }, []);

  useEffect(() => { blockedRef.current = blocked; }, [blocked]);

  useEffect(() => {
    if (meId != null) setCurrentUser({ id: meId });
  }, [meId]);

  const chat = useMemo(
    () => ({
      id: realChatId,
      name: propChatName || otherUser?.username || "Chat",
      avatar:
        propChatAvatar ||
        otherUser?.profile_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          propChatName || otherUser?.username || "Chat"
        )}`,
      type: propChatType || "private",
      participants: [],
    }),
    [realChatId, propChatName, propChatAvatar, propChatType, otherUser]
  );

  // FIX: Reset all per-chat caches so the new chat starts clean
  useEffect(() => {
    sentMsgIdsRef.current = new Set();
    pendingOptRef.current = new Map();
    statusRef.current = new Map();
    rowH.current = {};
    prevCountRef.current = 0;
    atBottomRef.current = true;
    optimisticMap.current = new Map();
    chatKeyRef.current = null;
    setChatKey(null);
  }, [realChatId]);

  // Draft
  useEffect(() => {
    if (!chat.id) return;
    const s = localStorage.getItem(`draft_${chat.id}`);
    if (s) setNewMsg(s);
    setDraftOk(true);
  }, [chat.id]);
  useEffect(() => {
    if (!draftOk || !chat.id) return;
    newMsg.trim()
      ? localStorage.setItem(`draft_${chat.id}`, newMsg)
      : localStorage.removeItem(`draft_${chat.id}`);
  }, [newMsg, chat.id, draftOk]);

  // Block / mute persistence
  useEffect(() => {
    if (!realChatId) return;
    setBlocked(localStorage.getItem(`blocked_${realChatId}`) === "1");
    setMuted(localStorage.getItem(`muted_${realChatId}`) === "1");
  }, [realChatId]);

  const toggleBlock = async () => {
    const next = !blocked;
    setBlocked(next);
    next
      ? localStorage.setItem(`blocked_${realChatId}`, "1")
      : localStorage.removeItem(`blocked_${realChatId}`);
    try {
      await api.post(
        `/api/users/${otherUser?.id ?? "me"}/${next ? "block" : "unblock"}`,
        { chatId: realChatId }
      );
    } catch { /* server enforcement unavailable — local guard still active */ }
  };
  const toggleMute = () => {
    setMuted((m) => {
      localStorage.setItem(`muted_${realChatId}`, m ? "0" : "1");
      return !m;
    });
  };
  const clearChatLocal = () => {
    setMessages([]);
    setShowSettings(false);
  };

  /* ── E2E key resolution ── */
  const resolveChatKey = useCallback(async (cid) => {
    if (chatKeyRef.current) return chatKeyRef.current;
    try {
      const d = await api.get(`/api/chats/${cid}/keys`);
      if (d.publicKey) {
        const k = await encryptionService.getChatKey(String(cid), d.publicKey);
        chatKeyRef.current = k;
        setChatKey(k);
        return k;
      }
    } catch { /* peer hasn't published a key yet */ }
    return null;
  }, []);

  /* ── message normalization (decrypts text with the shared key) ── */
  const normalizeServerMsg = useCallback(async (raw, key) => ({
    ...raw,
    fromSelf: Number(raw.sender_id) === Number(meIdRef.current),
    is_read: !!raw.is_read,
    status: raw.is_read ? "seen" : "sent",
    reactions: raw.reactions || {},
    content:
      raw.type === "text"
        ? await encryptionService.decrypt(raw.content, key)
        : raw.content,
  }), []);

  /* ── shared GET (initial load, resume refetch, pagination) ── */
  const fetchMessages = useCallback(async (ident) => {
    const d = await api.get(`/api/chats/${ident}/messages`);
    const cid = d.chatId ?? ident;
    if (d.meId != null) {
      meIdRef.current = d.meId;
      setMeId(d.meId);
    }
    if (d.otherUser) setOtherUser(d.otherUser);
    if (String(cid) !== String(realChatIdRef.current)) {
      realChatIdRef.current = cid;
      setRealChatId(cid);
    }
    const key = chatKeyRef.current ?? (await resolveChatKey(String(cid)));
    const list = await Promise.all(
      (d.messages || []).map((m) => normalizeServerMsg(m, key))
    );
    list.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    setMessages((prev) => {
      const pending = prev.filter(
        (m) => m.failed || m.isQueued || m.status === "queued"
      );
      const ids = new Set(list.map((m) => String(m.id)));
      
      // FIX: Track every server id we've integrated
      list.forEach((m) => sentMsgIdsRef.current.add(String(m.id)));
      
      return [...list, ...pending.filter((m) => !ids.has(String(m.id)))].sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      );
    });
    return d;
  }, [normalizeServerMsg, resolveChatKey]);

  /* ── refetch on app resume ── */
  const refetchOnVisible = useCallback(() => {
    if (document.visibilityState !== "visible" || !realChatIdRef.current) return;
    fetchMessages(realChatIdRef.current).catch(() => {});
  }, [fetchMessages]);
  useEffect(() => {
    document.addEventListener("visibilitychange", refetchOnVisible);
    return () =>
      document.removeEventListener("visibilitychange", refetchOnVisible);
  }, [refetchOnVisible]);

  /* ── load (identity publish → key → messages) ── */
  useEffect(() => {
    if (!identifier) {
      setError("No conversation id — open a profile and tap Message.");
      setIsLoading(false);
      return;
    }
    if (!getAuthHeaders().Authorization) {
      navigate("/auth");
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    (async () => {
      try {
        await encryptionService.publishIdentity(api);
        if (cancelled) return;
        await fetchMessages(identifier);
        if (!cancelled) setError("");
      } catch (err) {
        if (!cancelled) setError(err.message || "Load failed");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [identifier, reloadKey, fetchMessages, navigate]);

  // best-effort restrictions (never blocks the chat load)
  useEffect(() => {
    (async () => {
      try {
        const d = await api.get("/api/users/me");
        const u = d.user || d;
        if (u?.status === "banned")
          setRestrictions((p) => ({
            ...p,
            isBanned: true,
            suspendedUntil: "Permanent",
          }));
        if (
          u?.dob &&
          new Date().getFullYear() - new Date(u.dob).getFullYear() < 18
        )
          setIsMinor(true);
      } catch { /* endpoint optional */ }
    })();
  }, []);

  /* ── Processed messages (separators + grouping + unread) ── */
  const { processedMessages, unreadDividerIdx: calcDiv } = useMemo(() => {
    if (!messages.length) return { processedMessages: [], unreadDividerIdx: -1 };
    const lastRead = localStorage.getItem(`lastRead_${chat.id}`);
    const lrt = lastRead ? new Date(lastRead).getTime() : Infinity;
    let withDiv = [...messages];
    let divI = -1;
    for (let i = 0; i < messages.length; i++) {
      if (
        new Date(messages[i].timestamp).getTime() > lrt &&
        !messages[i].fromSelf
      ) {
        divI = i;
        withDiv.splice(i, 0, {
          _type: "unread-divider",
          _count: messages.length - i,
          id: `div-${i}`,
          timestamp: messages[i]?.timestamp,
        });
        break;
      }
    }
    const result = [];
    let lastDate = "", lastSender = null, lastTime = 0;
    for (let i = 0; i < withDiv.length; i++) {
      const m = withDiv[i];
      if (m._type) {
        result.push(m);
        lastSender = null;
        lastTime = 0;
        continue;
      }
      const md = new Date(m.timestamp).toLocaleDateString();
      if (md !== lastDate) {
        const td = new Date().toLocaleDateString();
        const yd = new Date(Date.now() - 864e5).toLocaleDateString();
        let label =
          md === td
            ? "Today"
            : md === yd
            ? "Yesterday"
            : new Date(m.timestamp).toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              });
        result.push({
          _type: "date-separator",
          _label: label,
          id: `date-${i}`,
          timestamp: m.timestamp,
        });
        lastDate = md;
        lastSender = null;
        lastTime = 0;
      }
      const mt = new Date(m.timestamp).getTime();
      const same = lastSender === m.fromSelf && mt - lastTime < 3e5;
      const first = !same;
      result.push({ ...m, _isFirstInGroup: first, _isLastInGroup: false });
      if (first && result.length >= 2 && !result[result.length - 2]._type) {
        result[result.length - 2] = {
          ...result[result.length - 2],
          _isLastInGroup: true,
        };
      }
      lastSender = m.fromSelf;
      lastTime = mt;
    }
    for (let i = result.length - 1; i >= 0; i--) {
      if (!result[i]._type) {
        result[i] = { ...result[i], _isLastInGroup: true };
        break;
      }
    }
    let ndi = -1;
    if (divI !== -1) {
      for (let i = 0; i < result.length; i++) {
        if (result[i]._type === "unread-divider") { ndi = i; break; }
      }
    }
    return { processedMessages: result, unreadDividerIdx: ndi };
  }, [messages, chat.id]);

  useEffect(() => {
    setUnreadIdx(calcDiv);
    unreadRef.current = calcDiv;
  }, [calcDiv]);

  const searchMatches = useMemo(() => {
    if (!searchQuery?.trim() || !searchMode) return [];
    const q = searchQuery.toLowerCase();
    const m = [];
    processedMessages.forEach((msg, i) => {
      if (
        !msg._type &&
        msg.type === "text" &&
        typeof msg.content === "string" &&
        msg.content.toLowerCase().includes(q)
      ) {
        m.push(i);
      }
    });
    return m;
  }, [searchQuery, searchMode, processedMessages]);
  useEffect(() => {
    if (!searchMatches.length) setSearchIdx(0);
    else if (searchIdx >= searchMatches.length)
      setSearchIdx(searchMatches.length - 1);
  }, [searchMatches.length]);
  useEffect(() => {
    if (searchMatches.length && listRef.current)
      listRef.current.scrollToItem(searchMatches[searchIdx], "center");
  }, [searchIdx, searchMatches]);

  const emitTyping = useCallback(() => {
    if (socketRef.current?.connected)
      socketRef.current.emit("typing", { chatId: realChatId });
  }, [realChatId]);
  const handleInputChange = (e) => {
    setNewMsg(e.target.value);
    emitTyping();
    if (typeTimeoutRef.current) clearTimeout(typeTimeoutRef.current);
    typeTimeoutRef.current = setTimeout(() => {}, 3000);
  };

  const setRowH = useCallback((i, h) => {
    if (rowH.current[i] !== h) {
      rowH.current = { ...rowH.current, [i]: h };
      listRef.current?.resetAfterIndex(i);
    }
  }, []);

  const getRowSize = useCallback(
    (i) => {
      const m = processedMessages[i];
      if (!m) return 60;
      if (m._type === "unread-divider") return 44;
      if (m._type === "date-separator") return 52;
      const c = rowH.current[i];
      if (c) return c;
      if (m.type === "image" || m.type === "gif") return 240;
      if (m.type === "video") return 280;
      if (m.type === "voice" || m.type === "audio") return 72;
      if (m.type === "poll") return 180;
      if (m.type === "text" && typeof m.content === "string") {
        // FIX: Better text height estimate to prevent list reflow jumps
        const softLines = Math.ceil(m.content.length / 38);
        const hardLines = m.content.split("\n").length;
        const lines = Math.max(1, softLines, hardLines);
        return lines * 21 + (m._isFirstInGroup ? 20 : 0) + 22;
      }
      return 60;
    },
    [processedMessages]
  );

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((e) => {
      if (e[0].contentRect.height > 0)
        setListHeight(Math.floor(e[0].contentRect.height));
    });
    ro.observe(containerRef.current);
    const r = requestAnimationFrame(() => {
      if (containerRef.current)
        setListHeight(
          Math.floor(containerRef.current.getBoundingClientRect().height)
        );
    });
    return () => { ro.disconnect(); cancelAnimationFrame(r); };
  }, []);
  useEffect(() => {
    const r = requestAnimationFrame(() => {
      if (containerRef.current)
        setListHeight(
          Math.floor(containerRef.current.getBoundingClientRect().height)
        );
    });
    return () => cancelAnimationFrame(r);
  }, [searchMode, isTyping]);

  const jumpToUnread = useCallback(() => {
    const di = unreadRef.current;
    if (di === -1 || !listRef.current) return;
    listRef.current.scrollToItem(di, "start");
    if (messages.length) {
      localStorage.setItem(
        `lastRead_${chat.id}`,
        messages[messages.length - 1].timestamp
      );
      unreadRef.current = -1;
      setUnreadIdx(-1);
      setShowJump(false);
    }
  }, [messages, chat.id]);

  const handleScroll = useCallback(
    ({ scrollOffset, scrollDirection, scrollUpdateWasRequested }) => {
      const el = listRef.current?._outerRef;
      if (el)
        atBottomRef.current =
          el.scrollHeight - el.scrollTop - el.clientHeight < 80;

      if (scrollDirection === "backward" && scrollOffset < 50 && hasMore)
        loadMoreRef.current?.();
      const di = unreadRef.current;
      if (di !== -1 && !scrollUpdateWasRequested && listRef.current) {
        let off = 0;
        const n = Math.min(di, processedMessages.length);
        for (let i = 0; i < n; i++) off += getRowSize(i);
        setShowJump(off > scrollOffset + listHeight);
      } else if (di === -1) {
        setShowJump(false);
      }
    },
    [hasMore, processedMessages.length, getRowSize, listHeight]
  );

  const getQ = () => {
    try {
      return JSON.parse(localStorage.getItem(`queue_${chat.id}`) || "[]");
    } catch {
      return [];
    }
  };

  /* ── send (encrypt text + media with shared key) ── */
  const sendToServer = async (msg, retry = false) => {
    if (blockedRef.current) {
      setMessages((p) =>
        p.map((m) => (m.id === msg.id ? { ...m, failed: true } : m))
      );
      flashError("Unblock this user to send messages");
      return;
    }
    let mu = msg.media_url;
    let fc = typeof msg.content === "string" ? msg.content : "";
    const blobLike =
      msg.content instanceof Blob ||
      (typeof msg.content === "string" &&
        (msg.content.startsWith("blob:") ||
          msg.content.startsWith("file://")));
    if (blobLike) {
      try {
        let f;
        if (
          typeof msg.content === "string" &&
          msg.content.startsWith("file://")
        ) {
          f = await nativeFileToBlob(
            msg.content,
            msg.type === "voice"
              ? "audio/aac"
              : msg.type === "video"
              ? "video/mp4"
              : "image/jpeg"
          );
        } else {
          f =
            msg.content instanceof Blob
              ? msg.content
              : await fetch(msg.content).then((r) => r.blob());
        }
        const key = chatKeyRef.current;
        // E2E media: encrypt blob, mark filename .enc so receivers decrypt
        const f2 = key ? await encryptionService.encryptBlob(f, key) : f;
        const ext = key
          ? "enc"
          : msg.type === "voice"
          ? "webm"
          : msg.type === "video"
          ? "mp4"
          : "jpg";
        const ur = await api.upload(
          "/api/upload",
          f2,
          `${msg.type}-${Date.now()}.${ext}`
        );
        mu = ur.url || ur.media_url || ur.fileUrl || ur.secure_url;
        fc = mu;
      } catch {
        setMessages((p) =>
          p.map((m) => (m.id === msg.id ? { ...m, failed: true } : m))
        );
        return;
      }
    }
    if (!isConnected && !retry) {
      const q = getQ();
      q.push(msg);
      localStorage.setItem(`queue_${chat.id}`, JSON.stringify(q));
      setMessages((p) =>
        p.map((m) => (m.id === msg.id ? { ...m, isQueued: true } : m))
      );
      return;
    }
    
    // FIX: Set status to sent before making the POST call
    statusRef.current.set(String(msg.id), "sent");
    setMessages((p) => p.map(m =>
      m.id === msg.id ? { ...m, status: "sent" } : m
    ));
    
    try {
      const key = chatKeyRef.current;
      const pl = {
        content:
          msg.type === "text"
            ? await encryptionService.encrypt(String(fc), key)
            : fc,
        type: msg.type,
        media_url: mu,
      };
      if (msg.replyTo)
        pl.replyTo = {
          content:
            typeof msg.replyTo.content === "string"
              ? msg.replyTo.content
              : "",
          fromSelf: msg.replyTo.fromSelf,
        };
      if (msg.poll) pl.poll = msg.poll;
      const res = await api.post(
        `/api/chats/${realChatIdRef.current}/messages`,
        pl
      );
      
      // FIX: Bulletproof reconciliation to prevent duplicates & glitches
      const real = res?.message;
      if (real?.id != null) {
        const realIdStr = String(real.id);
        const tempIdStr = String(msg.id);

        // Mark both ids as "seen" by us so socket echo won't re-add
        sentMsgIdsRef.current.add(realIdStr);
        pendingOptRef.current.set(tempIdStr, realIdStr);

        // Persist the freshest status we know about
        const knownStatus = statusRef.current.get(tempIdStr) || (real.is_read ? "seen" : "delivered");

        setMessages((p) => {
          // Remove BOTH the optimistic temp AND any socket-echoed duplicate.
          const filtered = p.filter(
            (m) => String(m.id) !== tempIdStr && String(m.id) !== realIdStr
          );
          return [
            ...filtered,
            {
              ...real,
              fromSelf: true,
              is_read: !!real.is_read,
              status: knownStatus,
              reactions: real.reactions || {},
              content: msg.type === "text" ? String(fc) : real.content,
              media_url: real.media_url || mu,
            },
          ].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        });

        statusRef.current.set(realIdStr, knownStatus);
        statusRef.current.delete(tempIdStr);
      } else {
        setMessages((p) =>
          p.map((m) =>
            m.id === msg.id
              ? {
                  ...m,
                  status: "sent",
                  isQueued: false,
                  failed: false,
                  ...(blobLike ? { content: mu || String(fc) } : {}),
                }
              : m
          )
        );
      }
    } catch {
      setMessages((p) =>
        p.map((m) =>
          m.id === msg.id ? { ...m, failed: true, isQueued: false } : m
        )
      );
    }
  };
  sendRef.current = sendToServer;

  const processQueue = useCallback(async () => {
    const q = getQ();
    if (!q.length) return;
    localStorage.removeItem(`queue_${chat.id}`);
    for (const m of q) {
      try {
        await sendRef.current(m, true);
      } catch {}
    }
  }, [chat.id]);

  /* ── pagination ── */
  const loadMore = async () => {
    if (!hasMore || loadingMoreRef.current) return;
    const oldest = messages.find((m) => !m._type);
    if (!oldest || !realChatIdRef.current) return;
    loadingMoreRef.current = true;
    const l = listRef.current;
    const ph = l?._outerRef?.scrollHeight || 0;
    const po = l?.state?.scrollOffset || 0;
    try {
      const d = await api.get(
        `/api/chats/${realChatIdRef.current}/messages?before=${encodeURIComponent(
          oldest.timestamp
        )}`
      );
      const older = await Promise.all(
        (d.messages || []).map((m) => normalizeServerMsg(m, chatKeyRef.current))
      );
      if (!older.length) setHasMore(false);
      else
        setMessages((p) =>
          [...older, ...p].sort(
            (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
          )
        );
    } catch {
      setHasMore(false);
    } finally {
      loadingMoreRef.current = false;
      requestAnimationFrame(() => {
        if (l?._outerRef)
          l.scrollTo(po + (l._outerRef.scrollHeight - ph));
      });
    }
  };
  loadMoreRef.current = loadMore;

  /* ── Socket ── */
  useEffect(() => {
    if (!currentUser) return;
    const token =
      localStorage.getItem("token") || localStorage.getItem("mintza_token");
    if (!token) return;
    const s = io(BACKEND, {
      auth: { token },
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1e3,
      reconnectionDelayMax: 3e4,
      timeout: 2e4,
    });
    socketRef.current = s;
    s.on("connect", () => {
      setIsConnected(true);
      s.emit("join-chat", realChatId);
      s.emit("join-room", `user-${currentUser.id}`);
      processQueue();
    });
    s.on("disconnect", () => setIsConnected(false));
    s.io.on("reconnect_attempt", () => setIsConnected(false));
    s.io.on("reconnect", () => {
      setIsConnected(true);
      s.emit("join-chat", realChatId);
    });
    s.on("privacy_alert", (a) => {
      setEliteAlert(a);
      setTimeout(() => setEliteAlert(null), 5000);
    });
    s.on("user-typing", ({ userId }) => {
      if (userId !== currentUser.id) {
        setIsTyping(true);
        if (typeTimeoutRef.current) clearTimeout(typeTimeoutRef.current);
        typeTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });
    
    // FIX: Bulletproof socket `new-message` handler
    s.on("new-message", async (raw) => {
      if (!raw?.id) return;
      const rawIdStr = String(raw.id);

      // 1) Already integrated via HTTP or earlier socket event → drop
      if (sentMsgIdsRef.current.has(rawIdStr)) return;

      // 2) Wrong chat → drop (use ref, not closure value)
      if (String(raw.chat_id) !== String(realChatIdRef.current)) return;

      // 3) Mark seen BEFORE async decrypt so a parallel event can't slip in
      sentMsgIdsRef.current.add(rawIdStr);

      const isOwn = Number(raw.sender_id) === Number(meIdRef.current);
      const c =
        raw.type === "text"
          ? await encryptionService.decrypt(raw.content, chatKeyRef.current)
          : raw.content;

      setMessages((p) => {
        // Re-check inside updater (Set may have been mutated during await)
        if (p.some((m) => String(m.id) === rawIdStr)) return p;

        const next = {
          ...raw,
          content: c,
          fromSelf: isOwn,
          is_read: !!raw.is_read,
          status: isOwn ? (raw.is_read ? "seen" : "delivered") : "seen",
          reactions: raw.reactions || {},
        };
        statusRef.current.set(rawIdStr, next.status);

        return [...p, next].sort(
          (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
        );
      });
    });
    
    // FIX: Targeted read receipts without clobbering state
    s.on("messages-read", ({ chatId: cid, messageIds }) => {
      if (String(cid) !== String(realChatIdRef.current)) return;
      setMessages((p) =>
        p.map((m) => {
          if (!m.fromSelf) return m;
          // If backend sent specific ids, only mark those. Otherwise mark all sent.
          const shouldMark = !messageIds || messageIds.includes(String(m.id));
          if (!shouldMark) return m;
          statusRef.current.set(String(m.id), "seen");
          return { ...m, is_read: true, status: "seen" };
        })
      );
    });

    // FIX: Delivery receipts (single check → double check)
    s.on("message-delivered", ({ messageId, chatId }) => {
      if (String(chatId) !== String(realChatIdRef.current)) return;
      const idStr = String(messageId);
      setMessages((p) =>
        p.map((m) => {
          if (String(m.id) !== idStr) return m;
          if (m.status === "seen") return m; // never downgrade
          statusRef.current.set(idStr, "delivered");
          return { ...m, status: "delivered" };
        })
      );
    });
    
    return () => {
      s.disconnect();
      s.off();
    };
  }, [currentUser, realChatId, processQueue]);

  /* ── Audio recording ── */
  const stopAudio = async () => {
    if (isCapacitorNative()) {
      try {
        const { MediaRecorder } = await import(CAP_MEDIA);
        const r = await MediaRecorder.stopRecording();
        if (audioIntRef.current) clearInterval(audioIntRef.current);
        setRecAud(false);
        setAudDur(0);
        if (r?.path) {
          const t = {
            id: Date.now(),
            fromSelf: true,
            type: "voice",
            content: r.path,
            timestamp: new Date().toISOString(),
            status: "sent",
            reactions: {},
          };
          setMessages((p) =>
            [...p, t].sort(
              (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
            )
          );
          sendRef.current(t);
        }
      } catch {}
      return;
    }
    if (audioRecRef.current?.state !== "inactive")
      audioRecRef.current.stop();
  };
  const cancelAudio = () => {
    if (audioRecRef.current) {
      audioRecRef.current.onstop = null;
      if (audioRecRef.current.state !== "inactive")
        audioRecRef.current.stop();
      audioRecRef.current = null;
    }
    audioChunksRef.current = [];
    if (audioIntRef.current) clearInterval(audioIntRef.current);
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    setRecAud(false);
    setAudDur(0);
  };
  const startAudio = async () => {
    if (isMinor) return;
    if (isCapacitorNative()) {
      try {
        const { MediaRecorder } = await import(CAP_MEDIA);
        await MediaRecorder.startRecording({ audio: true, video: false });
        setRecAud(true);
        audioStartRef.current = Date.now();
        audioIntRef.current = setInterval(() => {
          const e = Date.now() - audioStartRef.current;
          setAudDur(e);
          if (e >= MAX_REC) stopAudio();
        }, 100);
      } catch {}
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = s;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const r = new MediaRecorder(s, { mimeType: mime });
      audioRecRef.current = r;
      audioChunksRef.current = [];
      r.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      r.onstop = () => {
        if (audioIntRef.current) clearInterval(audioIntRef.current);
        const b = new Blob(audioChunksRef.current, { type: mime });
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((t) => t.stop());
          audioStreamRef.current = null;
        }
        setRecAud(false);
        setAudDur(0);
        if (b.size < 1e3) return;
        const u = URL.createObjectURL(b);
        const t = {
          id: Date.now(),
          fromSelf: true,
          type: "voice",
          content: u,
          timestamp: new Date().toISOString(),
          status: "sent",
          reactions: {},
        };
        setMessages((p) =>
          [...p, t].sort(
            (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
          )
        );
        sendRef.current(t);
      };
      r.start(100);
      setRecAud(true);
      audioStartRef.current = Date.now();
      audioIntRef.current = setInterval(() => {
        const e = Date.now() - audioStartRef.current;
        setAudDur(e);
        if (e >= MAX_REC) stopAudio();
      }, 100);
    } catch {}
  };

  /* ── Send message ── */
  const sendMessage = useCallback(
    (type, content, extra) => {
      if (isMinor && type !== "text") return;
      if (blockedRef.current) {
        flashError("Unblock this user to send messages");
        return;
      }
      const t = {
        id: Date.now() + Math.random(), // FIX: better collision resistance
        fromSelf: true,
        type,
        content,
        timestamp: new Date().toISOString(),
        status: "sending", // FIX: start as sending
        reactions: {},
        ...extra,
      };
      statusRef.current.set(String(t.id), "sending");
      
      if (replyingTo) {
        t.replyTo = replyingTo;
        setReplyingTo(null);
      }
      setMessages((p) =>
        [...p, t].sort(
          (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
        )
      );
      setNewMsg("");
      localStorage.removeItem(`draft_${chat.id}`);
      setShowCam(false);
      setShowGallery(false);
      setShowGif(false);
      setShowPoll(false);
      sendRef.current(t);
    },
    [isMinor, replyingTo, chat.id, flashError]
  );

  useEffect(() => {
    if (
      processedMessages.length > prevCountRef.current &&
      processedMessages.length > 0
    ) {
      const l = processedMessages[processedMessages.length - 1];
      if ((l?.fromSelf && !l._type) || atBottomRef.current)
        setTimeout(
          () => listRef.current?.scrollToItem(processedMessages.length - 1, "end"),
          80
        );
    }
    prevCountRef.current = processedMessages.length;
  }, [processedMessages.length]);

  useEffect(() => {
    if (!isLoading && processedMessages.length > 0)
      setTimeout(
        () => listRef.current?.scrollToItem(processedMessages.length - 1, "end"),
        150
      );
  }, [isLoading]);

  /* ── Camera ── */
  useEffect(() => {
    if (showCam) {
      (async () => {
        try {
          const s = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false,
          });
          streamRef.current = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        } catch {
          setShowCam(false);
        }
      })();
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      setRecVid(false);
      setRecDur(0);
      setEditingPhoto(null);
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [showCam]);

  /* ── Contacts ── */
  useEffect(() => {
    (async () => {
      let list = [];
      try {
        const d = await api.get("/api/chats");
        list = (d.chats || d || []).map((c) => ({
          id: c.id || c._id,
          name: c.name || c.participants?.[0]?.username || "Chat",
          avatar:
            c.avatar ||
            c.participants?.[0]?.avatar ||
            `https://ui-avatars.com/api/?name=${c.name || "U"}`,
        }));
      } catch {}
      if (!list.length && realChatId) {
        list = [{ id: realChatId, name: chat.name, avatar: chat.avatar }];
      }
      setContacts(list);
    })();
  }, [otherUser, chat.name, chat.avatar, realChatId]);

  const handlePickedFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      flashError("Only images are supported right now");
      return;
    }
    setPreviewMedia({ type: "image", url: URL.createObjectURL(file) });
  };

  const handleVote = useCallback(
    (msgId, oi) => {
      setMessages((p) =>
        p.map((m) => {
          if (m.id !== msgId || !m.poll) return m;
          const ev = m.poll.voters?.[currentUser?.id];
          const nv = { ...(m.poll.voters || {}) };
          let nt = m.poll.totalVotes || 0;
          if (ev !== undefined) {
            if (ev === oi) {
              delete nv[currentUser.id];
              nt = Math.max(0, nt - 1);
            } else nv[currentUser.id] = oi;
          } else {
            nv[currentUser.id] = oi;
            nt += 1;
          }
          return { ...m, poll: { ...m.poll, voters: nv, totalVotes: nt } };
        })
      );
    },
    [currentUser?.id]
  );

  // FIX: Hoist openCtx so itemData doesn't churn
  const openCtx = useCallback((e, id) => {
    e.preventDefault?.();
    setCtxMenu({
      v: true,
      id,
      x: Math.min(e.clientX || 0, window.innerWidth - 200),
      y: Math.min(e.clientY || 0, window.innerHeight - 320),
    });
  }, []);

  const itemData = useMemo(
    () => ({
      messages: processedMessages,
      chatName: chat.name,
      chatAvatar: chat.avatar,
      isGroup: chat.type === "group",
      currentUser,
      chatKey,
      searchQuery: searchMode ? searchQuery : "",
      searchMatches,
      setRowH,
      handleVote,
      openCtx,
    }),
    [
      processedMessages, chat.name, chat.avatar, chat.type,
      currentUser, chatKey, searchMode, searchQuery, searchMatches,
      setRowH, handleVote, openCtx,
    ]
  );

  useEffect(() => {
    if (!ctxMenu.v) return;
    const h = () => setCtxMenu({ v: false, id: "", x: 0, y: 0 });
    window.addEventListener("click", h);
    return () => window.removeEventListener("click", h);
  }, [ctxMenu.v]);

  const debugBar = DEBUG ? (
    <div className="shrink-0 px-3 py-1 text-[10px] break-all"
      style={{ color: T.yellow, background: "rgba(240,178,50,0.08)" }}>
      identifier={String(identifier)} · chatId={String(realChatId)} ·
      meId={String(meId)} · key={chatKey ? "✓" : "✗"} · backend={BACKEND} ·
      msgs={messages.length}
    </div>
  ) : null;

  if (!isLoading && error && messages.length === 0) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100dvh",
          gap: 12,
          background: T.bgDarkest,
          color: T.textSecondary,
          padding: 24,
          textAlign: "center",
        }}
      >
        <AlertTriangle size={28} style={{ color: T.yellow }} />
        <p className="text-sm" style={{ maxWidth: 320 }}>{error}</p>
        <button
          onClick={() => { setError(""); setReloadKey((k) => k + 1); }}
          className="px-5 py-2 rounded-full text-sm font-bold text-white transition active:scale-95"
          style={{
            background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
          }}>
          Retry
        </button>
        {debugBar}
      </div>
    );
  }

  /* ─── RENDER ─── */
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        height: "100dvh",
        width: "100%",
        overflow: "hidden",
        background: T.bgDarkest,
      }}
    >
      {debugBar}

      {/* ═══ HEADER ═══ */}
      <div
        className="shrink-0 flex items-center justify-between px-3 gap-2"
        style={{
          height: 56,
          background: T.bgDark,
          borderBottom: `1px solid ${T.border}`,
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            onClick={() => (onBack ? onBack() : navigate(-1))}
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition hover:bg-white/5"
            style={{ color: T.textSecondary }}>
            <ChevronLeft size={20} />
          </button>
          <div className="relative shrink-0">
            <img src={chat.avatar}
              className="w-9 h-9 rounded-full object-cover"
              style={{ border: `2px solid ${T.border}` }} alt=""
              onError={(e) => {
                e.target.src =
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(chat.name)}`;
              }} />
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
              style={{
                background: isConnected ? T.green : T.textDim,
                borderColor: T.bgDark,
              }} />
          </div>
          <div className="min-w-0">
            <h2 className="text-[14px] font-bold truncate"
              style={{ color: T.textPrimary }}>
              {chat.name}
            </h2>
            <p className="text-[11px] truncate"
              style={{
                color: !isConnected ? T.red : isTyping ? T.accentMid : T.textMuted,
              }}>
              {!isConnected
                ? "Reconnecting..."
                : isTyping
                ? "typing..."
                : blocked
                ? "Blocked"
                : chat.type === "group"
                ? `${chat.participants.length || 0} members`
                : "Online"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {[
            {
              Icon: Phone,
              action: () =>
                setActiveCall({
                  type: "audio",
                  chatId: chat.id,
                  chatName: chat.name,
                  chatAvatar: chat.avatar,
                }),
            },
            {
              Icon: Video,
              action: () =>
                setActiveCall({
                  type: "video",
                  chatId: chat.id,
                  chatName: chat.name,
                  chatAvatar: chat.avatar,
                }),
            },
            { Icon: Search, action: () => setSearchMode(true) },
            { Icon: Info, action: () => setShowSettings(true) },
          ].map(({ Icon, action }, i) => (
            <button key={i} onClick={action}
              className="w-9 h-9 rounded-lg flex items-center justify-center transition hover:bg-white/5"
              style={{ color: T.textMuted }}>
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>

      {/* Accent line */}
      <div className="shrink-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${T.accentMid}40, transparent)`,
        }} />

      {/* Search */}
      {searchMode && (
        <InChatSearch
          query={searchQuery}
          onChange={setSearchQuery}
          resultCount={searchMatches.length}
          resultIndex={searchIdx}
          onPrev={() => setSearchIdx((i) => Math.max(0, i - 1))}
          onNext={() =>
            setSearchIdx((i) => Math.min(searchMatches.length - 1, i + 1))
          }
          onClose={() => {
            setSearchMode(false);
            setSearchQuery("");
            setSearchIdx(0);
          }}
        />
      )}

      {/* Typing */}
      {isTyping && <TypingIndicator name={chat.name} />}

      {/* ═══ MESSAGE LIST ═══ */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <EliteAlertBanner alert={eliteAlert} onDismiss={() => setEliteAlert(null)} />
        <SuspensionBanner
          restrictions={restrictions}
          onDismiss={() =>
            setRestrictions((r) => ({ ...r, suspendedUntil: null }))
          }
        />

        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader className="animate-spin" size={28} style={{ color: T.textDim }} />
          </div>
        ) : !processedMessages.length ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <img src={chat.avatar} className="w-16 h-16 rounded-full object-cover" alt="" />
            <p className="text-sm" style={{ color: T.textDim }}>
              {chat.name} · Say hi 👋
            </p>
            {chatKey && (
              <p className="text-[11px] flex items-center gap-1"
                style={{ color: T.green }}>
                🔒 End-to-end encrypted
              </p>
            )}
          </div>
        ) : (
          <List
            ref={listRef}
            height={listHeight}
            width="100%"
            itemCount={processedMessages.length}
            itemSize={getRowSize}
            onScroll={handleScroll}
            overscanCount={10}
            itemData={itemData}
            outerElementType={ListOuter}
            innerElementType={ListInner}
          >
            {ChatRow}
          </List>
        )}

        {showJump && (
          <button
            onClick={jumpToUnread}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-bold text-white animate-fade-in active:scale-95 transition-transform"
            style={{
              background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
              boxShadow: `0 4px 20px ${T.accentGlow}`,
            }}>
            <ArrowDown size={13} /> Jump to unread
          </button>
        )}

        <div
          className="absolute top-0 left-0 right-0 h-6 pointer-events-none z-10"
          style={{
            background: `linear-gradient(180deg, ${T.bgDarkest}, transparent)`,
          }} />
      </div>

      {/* ═══ INPUT AREA ═══ */}
      <div
        className="shrink-0 relative"
        style={{
          background: T.bgMid,
          borderTop: `1px solid ${T.border}`,
          padding: "10px 12px",
          paddingBottom: "max(10px, env(safe-area-inset-bottom))",
        }}
      >
        {flash && (
          <div className="flex items-center gap-2 mb-2 rounded-lg px-3 py-2"
            style={{ background: `${T.red}15`, border: `1px solid ${T.red}30` }}>
            <AlertTriangle size={13} style={{ color: T.red }} />
            <span className="text-[12px]" style={{ color: T.red }}>{flash}</span>
          </div>
        )}

        {blocked ? (
          <div className="flex items-center justify-between rounded-xl p-3"
            style={{ background: `${T.red}10`, border: `1px solid ${T.red}30` }}>
            <span className="text-[12px]" style={{ color: T.red }}>
              You blocked {chat.name}
            </span>
            <button onClick={toggleBlock}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold"
              style={{ background: T.green, color: "white" }}>
              Unblock
            </button>
          </div>
        ) : (
          <>
            {replyingTo && (
              <div className="flex items-center gap-2 mb-2 rounded-lg p-2.5 border-l-2"
                style={{ background: T.accentGlow, borderLeftColor: T.accentMid }}>
                <Reply size={13} style={{ color: T.accentMid }} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold" style={{ color: T.accentMid }}>
                    {replyingTo.fromSelf ? "You" : chat.name}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: T.textMuted }}>
                    {typeof replyingTo.content === "string"
                      ? replyingTo.content
                      : "Media"}
                  </p>
                </div>
                <button onClick={() => setReplyingTo(null)}
                  className="p-1 rounded hover:bg-white/5 transition"
                  style={{ color: T.textDim }}>
                  <X size={13} />
                </button>
              </div>
            )}

            {recAud && (
              <div className="flex items-center justify-between mb-2 rounded-xl p-2.5 border"
                style={{ background: `${T.red}10`, borderColor: `${T.red}30` }}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full animate-pulse"
                    style={{ background: T.red }} />
                  <span className="text-[13px] font-bold tabular-nums"
                    style={{ color: T.red }}>
                    {Math.floor(audDur / 6e4)}:
                    {String(Math.floor((audDur % 6e4) / 1e3)).padStart(2, "0")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={cancelAudio}
                    className="p-1.5 rounded-lg hover:bg-white/10 transition">
                    <X size={15} style={{ color: T.textSecondary }} />
                  </button>
                  <button onClick={stopAudio}
                    className="p-1.5 rounded-lg transition" style={{ background: T.red }}>
                    <Send size={15} className="text-white" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-end gap-2">
              <div className="relative">
                <button
                  onClick={() => {
                    setShowAttach(!showAttach);
                    setShowEmoji(false);
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition hover:bg-white/5 shrink-0"
                  style={{ color: showAttach ? T.accentMid : T.textMuted }}>
                  <Plus size={22} />
                </button>
                {showAttach && (
                  <AttachmentMenu
                    onSelect={(type) => {
                      if (type === "photo") setShowGallery(true);
                      else if (type === "camera") setShowCam(true);
                      else if (type === "gif") setShowGif(true);
                      else if (type === "poll") setShowPoll(true);
                    }}
                    onClose={() => setShowAttach(false)}
                  />
                )}
              </div>

              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={newMsg}
                  onChange={handleInputChange}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (newMsg.trim()) sendMessage("text", newMsg.trim());
                    }
                  }}
                  placeholder={`Message @${chat.name}`}
                  rows={1}
                  className="w-full text-[14px] rounded-xl px-4 py-2.5 pr-11 resize-none outline-none transition"
                  style={{
                    background: T.bgInput,
                    color: T.textPrimary,
                    border: `1px solid ${T.border}`,
                    maxHeight: 120,
                    minHeight: 40,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = T.borderFocus;
                    e.target.style.boxShadow = `0 0 0 3px ${T.accentGlow}`;
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = T.border;
                    e.target.style.boxShadow = "none";
                  }}
                  onInput={(e) => {
                    e.target.style.height = "auto";
                    e.target.style.height =
                      Math.min(e.target.scrollHeight, 120) + "px";
                    requestAnimationFrame(() => {
                      if (containerRef.current)
                        setListHeight(
                          Math.floor(
                            containerRef.current.getBoundingClientRect().height
                          )
                        );
                    });
                  }}
                />
                <button
                  onClick={() => {
                    setShowEmoji(!showEmoji);
                    setShowAttach(false);
                  }}
                  className="absolute right-2.5 bottom-2 p-1 rounded transition hover:bg-white/5"
                  style={{ color: showEmoji ? T.accentMid : T.textDim }}>
                  <Smile size={18} />
                </button>
              </div>

              {newMsg.trim() || previewMedia ? (
                <button
                  onClick={() => {
                    if (previewMedia) {
                      sendMessage(
                        previewMedia.type === "gif" ? "gif" : "image",
                        previewMedia.url
                      );
                      setPreviewMedia(null);
                    } else if (newMsg.trim())
                      sendMessage("text", newMsg.trim());
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 transition active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                    boxShadow: `0 2px 12px ${T.accentGlow}`,
                  }}>
                  <Send size={18} />
                </button>
              ) : (
                <button
                  onMouseDown={startAudio}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    startAudio();
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition hover:bg-white/5"
                  style={{ color: T.textMuted }}>
                  <Mic size={20} />
                </button>
              )}
            </div>

            {!isConnected && (
              <div className="flex items-center justify-center gap-1.5 mt-1.5"
                style={{ color: T.yellow }}>
                <WifiOff size={11} />
                <span className="text-[11px]">Waiting to reconnect...</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ═══ OVERLAYS ═══ */}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePickedFile} />
      {showEmoji && (
        <SimpleEmojiPicker
          onSelect={(em) => setNewMsg((p) => p + em)}
          onClose={() => setShowEmoji(false)}
        />
      )}
      {showGif && (
        <GifPicker
          onSelect={(url) => {
            setPreviewMedia({ type: "gif", url });
            setShowGif(false);
          }}
          onClose={() => setShowGif(false)}
        />
      )}
      {showGallery && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: T.bgDarkest }}>
          <div className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{ borderBottom: `1px solid ${T.border}` }}>
            <button onClick={() => setShowGallery(false)}
              className="p-2 rounded-lg hover:bg-white/5 transition"
              style={{ color: T.textSecondary }}>
              <ChevronLeft size={20} />
            </button>
            <span className="text-sm font-bold" style={{ color: T.textPrimary }}>
              Select Photo
            </span>
            <div className="w-8" />
          </div>
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3">
            <button onClick={() => fileRef.current?.click()}
              className="px-6 py-3 rounded-xl text-white text-sm font-bold transition active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
              }}>
              Choose from device
            </button>
            <p className="text-sm" style={{ color: T.textDim }}>
              Pick a photo to preview and send
            </p>
          </div>
          {previewMedia && (
            <div className="shrink-0 p-3 flex items-center gap-3"
              style={{ borderTop: `1px solid ${T.border}`, background: T.bgMid }}>
              <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0"
                style={{ background: T.bgCard }}>
                <MediaPreview media={previewMedia} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: T.textPrimary }}>
                  Selected {previewMedia.type}
                </p>
                <p className="text-[11px] truncate" style={{ color: T.textMuted }}>
                  {previewMedia.url}
                </p>
              </div>
              <button
                onClick={() => {
                  sendMessage(
                    previewMedia.type === "gif" ? "gif" : "image",
                    previewMedia.url
                  );
                  setPreviewMedia(null);
                  setShowGallery(false);
                }}
                className="px-5 py-2.5 rounded-xl text-white text-sm font-bold transition active:scale-95 shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                }}>
                Send
              </button>
            </div>
          )}
        </div>
      )}
      {showPoll && (
        <PollCreator
          onSend={(poll) => sendMessage("poll", "", { poll })}
          onClose={() => setShowPoll(false)}
        />
      )}
      {showForward && (
        <ForwardModal
          contacts={contacts}
          onClose={() => {
            setShowForward(false);
            setMsgToForward(null);
          }}
          onForward={async (ids) => {
            if (!msgToForward) return;
            const content =
              typeof msgToForward.content === "string"
                ? msgToForward.content
                : "";
            for (const id of ids) {
              try {
                await api.post(`/api/chats/${id}/messages`, {
                  content,
                  type: msgToForward.type === "text" ? "text" : "image",
                  media_url:
                    msgToForward.media_url ||
                    (/^https?:\/\//.test(content) ? content : undefined),
                });
              } catch {}
            }
          }}
        />
      )}
      {showSettings && (
        <ChatSettingsModal
          chat={chat}
          otherUser={otherUser}
          messages={messages}
          chatKey={chatKey}
          muted={muted}
          blocked={blocked}
          onToggleMute={toggleMute}
          onToggleBlock={toggleBlock}
          onClearChat={clearChatLocal}
          onClose={() => setShowSettings(false)}
          onViewProfile={
            otherUser?.username
              ? () => {
                  setShowSettings(false);
                  navigate(`/viewprofile/${otherUser.username}`);
                }
              : undefined
          }
        />
      )}
            {activeCall && (
        <CallModal 
          type={activeCall.type} 
          channelName={activeCall.chatId} 
          callingUser={activeCall.chatName} 
          onClose={() => setActiveCall(null)} 
        />
      )}

      {/* Context menu */}
      {ctxMenu.v && (
        <MessageActionPopup
          message={messages.find((m) => m.id === ctxMenu.id)}
          isGroup={chat.type === "group"}
          position={{ x: ctxMenu.x, y: ctxMenu.y }}
          onClose={() => setCtxMenu({ v: false, id: "", x: 0, y: 0 })}
          onReact={(em) => {
            setMessages((p) =>
              p.map((m) => {
                if (m.id !== ctxMenu.id) return m;
                const r = { ...(m.reactions || {}) };
                r[em] = (r[em] || 0) + 1;
                return { ...m, reactions: r };
              })
            );
          }}
          onDelete={() =>
            setMessages((p) => p.filter((m) => m.id !== ctxMenu.id))
          }
          onEdit={() => {
            const m = messages.find((m) => m.id === ctxMenu.id);
            if (m?.type === "text") {
              setNewMsg(typeof m.content === "string" ? m.content : "");
              inputRef.current?.focus();
            }
          }}
          onForward={() => {
            setMsgToForward(messages.find((m) => m.id === ctxMenu.id));
            setShowForward(true);
          }}
          onPin={() =>
            setMessages((p) =>
              p.map((m) =>
                m.id !== ctxMenu.id ? m : { ...m, isPinned: !m.isPinned }
              )
            )
          }
          onReply={() => setReplyingTo(messages.find((m) => m.id === ctxMenu.id))}
          onScreenshot={() => {
            if (socketRef.current?.connected)
              socketRef.current.emit("screenshot-taken", { chatId: chat.id });
          }}
        />
      )}

      {/* ═══ CAMERA ═══ */}
      {showCam && !editingPhoto && (
        <div className="fixed inset-0 z-[200] flex flex-col" style={{ background: "#000" }}>
          <div className="flex items-center justify-between p-3 shrink-0">
            <button onClick={() => setShowCam(false)}
              className="p-2 rounded-lg hover:bg-white/10 transition">
              <X size={22} className="text-white" />
            </button>
            <span className="text-white text-sm font-bold">Camera</span>
            <div className="w-8" />
          </div>
          <div className="flex-1 relative min-h-0">
            <video ref={videoRef} autoPlay playsInline muted
              className="w-full h-full object-cover" />
            {recVid && (
              <div
                className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full text-white text-xs font-bold"
                style={{ background: T.red }}>
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                {Math.floor(recDur / 6e4)}:
                {String(Math.floor((recDur % 6e4) / 1e3)).padStart(2, "0")}
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-8 p-6 pb-10 shrink-0">
            <button
              onClick={() => {
                if (!videoRef.current?.srcObject) return;
                const c = document.createElement("canvas");
                c.width = videoRef.current.videoWidth || 640;
                c.height = videoRef.current.videoHeight || 480;
                c.getContext("2d").drawImage(videoRef.current, 0, 0);
                setEditingPhoto(c.toDataURL("image/jpeg", 0.92));
              }}
              className="p-3.5 rounded-full text-white transition active:scale-95"
              style={{ background: "rgba(255,255,255,0.15)" }}>
              <ScreenshotIcon size={24} />
            </button>
            <button
              onClick={async () => {
                if (!streamRef.current) return;
                if (!recVid) {
                  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
                    ? "video/webm;codecs=vp9"
                    : "video/webm";
                  const r = new MediaRecorder(streamRef.current, { mimeType: mime });
                  mediaRecRef.current = r;
                  const ch = [];
                  r.ondataavailable = (e) => {
                    if (e.data.size > 0) ch.push(e.data);
                  };
                  r.onstop = () => {
                    setRecVid(false);
                    setRecDur(0);
                    sendMessage(
                      "video",
                      URL.createObjectURL(new Blob(ch, { type: mime }))
                    );
                    setShowCam(false);
                  };
                  r.start(100);
                  setRecVid(true);
                  audioStartRef.current = Date.now();
                  audioIntRef.current = setInterval(() => {
                    const e = Date.now() - audioStartRef.current;
                    setRecDur(e);
                    if (e >= MAX_REC) mediaRecRef.current?.stop();
                  }, 100);
                } else {
                  mediaRecRef.current?.stop();
                }
              }}
              className="p-4 rounded-full text-white transition active:scale-95"
              style={{ background: T.red }}>
              {recVid ? (
                <StopCircle size={26} />
              ) : (
                <div className="w-6 h-6 bg-white rounded-full" />
              )}
            </button>
          </div>
        </div>
      )}

      {editingPhoto && (
        <PhotoEditor
          src={editingPhoto}
          onDone={(blob) => {
            setEditingPhoto(null);
            setShowCam(false);
            sendMessage("image", URL.createObjectURL(blob));
          }}
          onCancel={() => setEditingPhoto(null)}
        />
      )}
    </div>
  );
};

export default ChatModule;
