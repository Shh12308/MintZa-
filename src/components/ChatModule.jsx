import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Smile, Image as ImageIcon,
  Info, MessageSquare, Film, Check,
  Ban, Trash2, BarChart2, BarChart3, Plus, CircleDot,
  Search, Share, Pin, Edit2, Reply,
  ChevronLeft, CheckCircle2, Camera as CameraIcon,
  Play, Pause, Loader2, WifiOff, ArrowDown, XCircle,
  ChevronUp, ChevronDown, MoreHorizontal
} from "lucide-react";

/* Inline fallbacks for icons that may not exist in your lucide version */
const Loader = Loader2;
const CornerUpLeft = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
const StopCircle = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" /><rect x="9" y="9" width="6" height="6" rx="1" />
  </svg>
);
const CheckCheck = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" />
  </svg>
);

/* ── Defensive fallbacks for missing dependencies ── */
let io;
try { const m = require("socket.io-client"); io = m.io || m.default?.io || m.default; } catch { io = () => ({ on: () => {}, emit: () => {}, connect: () => {}, disconnect: () => {}, connected: false }); }
let DOMPurify;
try { DOMPurify = require("dompurify"); } catch { DOMPurify = { sanitize: (s) => s, addHook: () => {} }; }
let VariableSizeList;
try { VariableSizeList = require("react-window").VariableSizeList; } catch { VariableSizeList = null; }
let BACKEND;
try { const m = require("../utils/api"); BACKEND = m.BACKEND || m.default?.BACKEND || "https://quick-production-b60d.up.railway.app"; } catch { BACKEND = "https://quick-production-b60d.up.railway.app"; }

let CallModal;
try { CallModal = require("./CallModal").default; } catch { CallModal = () => null; }
let MessageBubble;
try { MessageBubble = require("./MessageBubble").default; } catch { MessageBubble = ({ msg }) => <div style={{ padding: 8, color: "#B5BAC1", fontSize: 13, maxWidth: 280, wordBreak: "break-word" }}>{msg?.content || "Message"}</div>; }
let MediaPreview;
try { MediaPreview = require("./MediaPreview").default; } catch { MediaPreview = () => null; }
let PhotoEditor;
try { PhotoEditor = require("./PhotoEditor").default; } catch { PhotoEditor = () => null; }
let GifPicker;
try { GifPicker = require("./GifPicker").default; } catch { GifPicker = () => null; }

/* ─────────────────────────────────────────────
   API HELPER
   ───────────────────────────────────────────── */
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token") || localStorage.getItem("mintza_token");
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

/* ─────────────────────────────────────────────
   AES-GCM ENCRYPTION
   ───────────────────────────────────────────── */
class CryptoService {
  constructor() {
    this.sessionKeys = new Map();
  }
  async getKey(id) {
    if (!window.crypto?.subtle) return null;
    if (!this.sessionKeys.has(id)) {
      this.sessionKeys.set(
        id,
        await window.crypto.subtle.generateKey(
          { name: "AES-GCM", length: 256 },
          true,
          ["encrypt", "decrypt"]
        )
      );
    }
    return this.sessionKeys.get(id);
  }
  async encrypt(content, id) {
    if (!content) return content;
    const key = await this.getKey(id);
    if (!key) return content;
    try {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const ct = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(content)
      );
      return btoa(
        JSON.stringify({ iv: [...iv], data: [...new Uint8Array(ct)] })
      );
    } catch {
      return content;
    }
  }
  async decrypt(enc, id) {
    if (!enc || enc.startsWith("http") || enc.startsWith("blob:") || enc.startsWith("file:"))
      return enc;
    const key = await this.getKey(id);
    if (!key) return enc;
    try {
      const p = JSON.parse(atob(enc));
      return new TextDecoder().decode(
        await window.crypto.subtle.decrypt(
          { name: "AES-GCM", iv: new Uint8Array(p.iv) },
          key,
          new Uint8Array(p.data)
        )
      );
    } catch {
      return enc;
    }
  }
}
const encryptionService = new CryptoService();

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
      <div
        className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${T.border})` }}
      />
      <span
        className="text-[11px] font-semibold tracking-wide uppercase shrink-0"
        style={{ color: T.textMuted }}
      >
        {label}
      </span>
      <div
        className="flex-1 h-px"
        style={{ background: `linear-gradient(90deg, ${T.border}, transparent)` }}
      />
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
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: `${T.red}20`, color: T.red }}
        >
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
        <button
          onClick={onDismiss}
          className="p-1 rounded hover:bg-white/5"
          style={{ color: T.textDim }}
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

const TypingIndicator = ({ name }) => (
  <div className="flex items-center gap-2.5 px-5 py-1.5 select-none shrink-0">
    <div className="flex items-center gap-1">
      <span
        className="w-[5px] h-[5px] rounded-full animate-bounce"
        style={{
          background: T.accentMid,
          animationDelay: "0ms",
          animationDuration: "1.1s",
        }}
      />
      <span
        className="w-[5px] h-[5px] rounded-full animate-bounce"
        style={{
          background: T.accentMid,
          animationDelay: "150ms",
          animationDuration: "1.1s",
        }}
      />
      <span
        className="w-[5px] h-[5px] rounded-full animate-bounce"
        style={{
          background: T.accentMid,
          animationDelay: "300ms",
          animationDuration: "1.1s",
        }}
      />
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
        <button
          key={i}
          onClick={() => {
            onSelect(e);
            onClose();
          }}
          className="text-[26px] p-1.5 rounded-lg hover:bg-white/10 transition active:scale-90"
        >
          {e}
        </button>
      ))}
    </div>
  );
};

const AttachmentMenu = ({ onSelect, onClose }) => {
  const items = [
    { icon: ImageIcon, label: "Photo", color: "#4F46E5" },
    { icon: CameraIcon, label: "Camera", color: "#7C3AED" },
    { icon: Film, label: "GIF", color: "#EC4899" },
    { icon: BarChart3, label: "Poll", color: "#F59E0B" },
  ];
  return (
    <div
      className="absolute bottom-14 left-2 z-50 p-2 rounded-xl shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}
    >
      {items.map((item, i) => (
        <button
          key={i}
          onClick={() => {
            onSelect(item.label.toLowerCase());
            onClose();
          }}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-white/5 transition text-left min-w-[160px]"
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: `${item.color}20`, color: item.color }}
          >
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
    onSend({
      question: q,
      options: v,
      duration: dur,
      voters: {},
      totalVotes: 0,
    });
    onClose();
  };
  return (
    <div
      className="p-5 rounded-2xl max-w-md w-full mx-auto shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}
    >
      <h3
        className="text-lg font-bold mb-5 flex items-center gap-2"
        style={{ color: T.textPrimary }}
      >
        <BarChart3 size={18} style={{ color: T.accentMid }} /> Create Poll
      </h3>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ask a question..."
        className="w-full rounded-xl p-3.5 mb-3 text-sm outline-none transition"
        style={{
          background: T.bgInput,
          border: `1px solid ${T.border}`,
          color: T.textPrimary,
        }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)}
      />
      <div className="space-y-2 mb-4">
        {opts.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={12} style={{ color: T.textDim }} />
            <input
              value={opt}
              onChange={(e) => {
                const o = [...opts];
                o[i] = e.target.value;
                setOpts(o);
              }}
              placeholder={`Option ${i + 1}`}
              maxLength={150}
              className="flex-1 rounded-lg p-2.5 text-sm border outline-none transition"
              style={{
                background: T.bgInput,
                borderColor: T.border,
                color: T.textPrimary,
              }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
            />
            {opts.length > 2 && (
              <button
                onClick={() => setOpts(opts.filter((_, idx) => idx !== i))}
                className="p-1.5 rounded-lg hover:bg-white/5 transition"
                style={{ color: T.red }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button
        onClick={() => opts.length < 10 && setOpts([...opts, ""])}
        className="text-sm flex items-center gap-1.5 mb-5 transition"
        style={{ color: T.accentMid }}
      >
        <Plus size={15} /> Add Option
      </button>
      <div className="flex gap-2 mb-6 flex-wrap">
        {[
          { l: "5m", v: "5m" },
          { l: "1h", v: "1h" },
          { l: "24h", v: "24h" },
        ].map((d) => (
          <button
            key={d.v}
            onClick={() => setDur(d.v)}
            className="px-4 py-1.5 rounded-full text-[11px] font-bold border transition-all"
            style={
              dur === d.v
                ? {
                    background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                    border: "transparent",
                    color: "white",
                  }
                : { borderColor: T.border, color: T.textMuted }
            }
          >
            {d.l}
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        <button
          onClick={onClose}
          className="flex-1 py-3 rounded-xl font-semibold transition"
          style={{ background: T.bgCard, color: T.textMuted }}
        >
          Cancel
        </button>
        <button
          onClick={send}
          className="flex-1 py-3 rounded-xl text-white font-bold transition"
          style={{
            background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
            boxShadow: `0 4px 16px ${T.accentGlow}`,
          }}
        >
          Send Poll
        </button>
      </div>
    </div>
  );
};

const ForwardModal = ({ onClose, contacts, onForward }) => {
  const [sel, setSel] = useState([]);
  const [search, setSearch] = useState("");
  
  const filtered = (contacts || []).filter((c) =>
    (c.name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col shadow-2xl animate-scale-in"
        style={{ background: T.bgDark, border: `1px solid ${T.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between p-4 border-b shrink-0"
          style={{ borderColor: T.border }}
        >
          <h2 className="text-lg font-bold" style={{ color: T.textPrimary }}>
            Forward to...
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 transition"
            style={{ color: T.textMuted }}
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-3 shrink-0">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2"
              size={15}
              style={{ color: T.textDim }}
            />
            <input
              type="text"
              placeholder="Search contacts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-sm outline-none transition"
              style={{
                background: T.bgInput,
                color: T.textPrimary,
                border: `1px solid ${T.border}`,
              }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filtered.length === 0 ? (
            <div className="text-center py-10" style={{ color: T.textMuted }}>
              <p className="text-sm">No contacts found</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div
                key={c.id}
                onClick={() =>
                  setSel((p) =>
                    p.includes(c.id)
                      ? p.filter((x) => x !== c.id)
                      : [...p, c.id]
                  )
                }
                className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all mb-1"
                style={{
                  background: sel.includes(c.id) ? T.accentGlow : "transparent",
                  border: sel.includes(c.id)
                    ? `1px solid ${T.accentMid}40`
                    : "1px solid transparent",
                }}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={c.avatar}
                    className="w-10 h-10 rounded-full object-cover bg-gray-600"
                    alt=""
                  />
                  <span
                    className="text-sm font-medium"
                    style={{ color: T.textPrimary }}
                  >
                    {c.name}
                  </span>
                </div>
                {sel.includes(c.id) ? (
                  <CheckCircle2 size={20} style={{ color: T.accentMid }} />
                ) : (
                  <div
                    className="w-5 h-5 rounded-full"
                    style={{ border: `1.5px solid ${T.textDim}` }}
                  />
                )}
              </div>
            ))
          )}
        </div>
        <div className="p-4 border-t shrink-0" style={{ borderColor: T.border }}>
          <button
            onClick={() => {
              if (sel.length) {
                onForward(sel);
              }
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
                : {
                    background: T.bgCard,
                    color: T.textDim,
                    cursor: "not-allowed",
                  }
            }
          >
            Send to {sel.length} chat{sel.length !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </div>
  );
};

const ChatSettingsModal = ({ chat, onClose }) => (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
    style={{ background: "rgba(0,0,0,0.7)" }}
  >
    <div
      className="w-full max-w-sm rounded-2xl shadow-2xl animate-scale-in overflow-hidden"
      style={{ background: T.bgDark, border: `1px solid ${T.border}` }}
    >
      <div
        className="h-32 flex flex-col items-center justify-center pt-4"
        style={{
          background: `linear-gradient(180deg, ${T.accentGlow}, ${T.bgDark})`,
        }}
      >
        <div
          className="w-20 h-20 rounded-full p-0.5"
          style={{
            background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
          }}
        >
          <img
            src={
              chat.avatar ||
              `https://ui-avatars.com/api/?name=${chat.name || "Chat"}`
            }
            className="w-full h-full rounded-full object-cover border-4"
            style={{ borderColor: T.bgDark }}
            alt=""
          />
        </div>
      </div>
      <div className="py-4 text-center border-b" style={{ borderColor: T.border }}>
        <h2 className="text-xl font-bold" style={{ color: T.textPrimary }}>
          {chat.name || "Chat"}
        </h2>
        <p className="text-[11px] mt-1" style={{ color: T.textMuted }}>
          {chat.type === "group"
            ? `${chat.participants.length} members`
            : "Active now"}
        </p>
      </div>
      <div className="p-4">
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
          style={{ background: T.bgCard, color: T.textMuted }}
        >
          Close
        </button>
      </div>
    </div>
  </div>
);

const InChatSearch = ({
  query,
  onChange,
  resultCount,
  resultIndex,
  onPrev,
  onNext,
  onClose,
}) => (
  <div
    className="flex items-center gap-2 px-3 py-2 border-b animate-fade-in shrink-0"
    style={{ background: T.bgDarkest, borderColor: T.border }}
  >
    <div className="relative flex-1">
      <Search
        className="absolute left-3 top-1/2 -translate-y-1/2"
        size={14}
        style={{ color: T.textDim }}
      />
      <input
        type="text"
        value={query}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search messages..."
        autoFocus
        className="w-full text-sm pl-9 pr-3 py-2 rounded-lg outline-none transition"
        style={{
          background: T.bgInput,
          color: T.textPrimary,
          border: `1px solid ${T.border}`,
        }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)}
      />
    </div>
    {query.trim() && (
      <div className="flex items-center gap-0.5 shrink-0">
        <span
          className="text-[10px] tabular-nums min-w-[36px] text-center"
          style={{ color: T.textDim }}
        >
          {resultCount > 0
            ? `${resultIndex + 1}/${resultCount}`
            : "0/0"}
        </span>
        <button
          onClick={onPrev}
          disabled={resultCount === 0}
          className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition"
        >
          <ChevronUp size={16} style={{ color: T.textSecondary }} />
        </button>
        <button
          onClick={onNext}
          disabled={resultCount === 0}
          className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition"
        >
          <ChevronDown size={16} style={{ color: T.textSecondary }} />
        </button>
      </div>
    )}
    <button
      onClick={onClose}
      className="p-1 rounded hover:bg-white/5 transition shrink-0"
    >
      <XCircle size={16} style={{ color: T.textMuted }} />
    </button>
  </div>
);

const MessageActionPopup = ({
  message,
  isGroup,
  position,
  onClose,
  onReact,
  onDelete,
  onEdit,
  onForward,
  onPin,
  onReply,
}) => {
  if (!message) return null;
  const own = message.fromSelf;
  const actions = [
    ...(own
      ? [{ icon: Edit2, label: "Edit", color: T.accentMid, action: onEdit }]
      : []),
    { icon: Reply, label: "Reply", color: "#3B82F6", action: onReply },
    ...(isGroup
      ? [{ icon: Pin, label: message.isPinned ? "Unpin" : "Pin", color: T.yellow, action: onPin }]
      : []),
    { icon: Share, label: "Forward", color: T.green, action: onForward },
    ...(own
      ? [{ icon: Trash2, label: "Delete", color: T.red, action: onDelete }]
      : []),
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
      <div
        className="flex justify-between px-2 pb-1.5 mb-1 border-b"
        style={{ borderColor: T.border }}
      >
        {["❤️", "😂", "😮", "🔥", "😢", "😡"].map((em) => (
          <button
            key={em}
            onClick={() => onReact(em)}
            className="text-xl p-1 rounded hover:bg-white/5 transition active:scale-90"
          >
            {em}
          </button>
        ))}
      </div>
      {actions.map((a, i) => (
        <button
          key={i}
          onClick={() => {
            onClose();
            a.action();
          }}
          className="flex items-center gap-2.5 w-full px-3 py-2 text-left text-[13px] font-medium transition hover:bg-white/5"
          style={{ color: T.textPrimary }}
        >
          <a.icon size={15} style={{ color: a.color }} /> {a.label}
        </button>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   VIRTUAL LIST ROW
   ═══════════════════════════════════════════════ */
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
            {
              clientX: touch.clientX,
              clientY: touch.clientY,
              preventDefault: () => {},
            },
            msg.id
          );
        }
      }, 500);
    },
    [msg?.id, msg?._type, data.openCtx]
  );

  const onRowTouchEnd = useCallback(() => {
    if (lpTimer.current) {
      clearTimeout(lpTimer.current);
      lpTimer.current = null;
    }
  }, []);

  const onRowTouchMove = useCallback(() => {
    if (lpTimer.current) {
      clearTimeout(lpTimer.current);
      lpTimer.current = null;
    }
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
    onLongPress: () => {},
    onVote: (msgId, optIdx) => data.handleVote(msgId, optIdx),
  };

  if (isOwn) {
    return (
      <div
        ref={rowRef}
        style={style}
        onTouchStart={onRowTouchStart}
        onTouchEnd={onRowTouchEnd}
        onTouchMove={onRowTouchMove}
        onContextMenu={onRowCtx}
        className="flex justify-end px-4 py-[2px]"
      >
        <MessageBubble {...bubbleProps} />
      </div>
    );
  }

  if (isFirst && isGroup) {
    return (
      <div
        ref={rowRef}
        style={style}
        onTouchStart={onRowTouchStart}
        onTouchEnd={onRowTouchEnd}
        onTouchMove={onRowTouchMove}
        onContextMenu={onRowCtx}
        className="px-4 py-[2px]"
      >
        <div className="flex items-end gap-2.5">
          <div
            className="w-9 h-9 rounded-full overflow-hidden shrink-0"
            style={{ background: T.bgCard, marginBottom: 20 }}
          >
            <img
              src={data.chatAvatar}
              className="w-full h-full object-cover"
              alt=""
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p
              className="text-[11px] font-semibold mb-0.5 ml-1"
              style={{ color: T.accentMid }}
            >
              {data.chatName}
            </p>
            <MessageBubble {...bubbleProps} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rowRef}
      style={style}
      onTouchStart={onRowTouchStart}
      onTouchEnd={onRowTouchEnd}
      onTouchMove={onRowTouchMove}
      onContextMenu={onRowCtx}
    >
      <div
        style={{
          paddingLeft: isGroup ? 52 : 16,
          paddingRight: 16,
          paddingTop: 2,
          paddingBottom: 2,
        }}
      >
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
  const typeTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const unreadRef = useRef(-1);
  const prevCountRef = useRef(0);

  const [ctxMenu, setCtxMenu] = useState({
    v: false,
    id: "",
    x: 0,
    y: 0,
  });
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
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
  const [toastMsg, setToastMsg] = useState(null);
  const [restrictions, setRestrictions] = useState({
    canSendMedia: true,
    suspendedUntil: null,
    warningCount: 0,
    isBanned: false,
  });
  const [isMinor, setIsMinor] = useState(false);
  const [isElite, setIsElite] = useState(false);
  const [realChatId, setRealChatId] = useState(propChatId);
  const [isTyping, setIsTyping] = useState(false);
  const [draftOk, setDraftOk] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIdx, setSearchIdx] = useState(0);
  const [unreadIdx, setUnreadIdx] = useState(-1);
  const [showJump, setShowJump] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [previewMedia, setPreviewMedia] = useState(null);

  // Auto-hide toast after 3 seconds
  useEffect(() => {
    if (toastMsg) {
      const timer = setTimeout(() => setToastMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMsg]);

  const chat = useMemo(
    () => ({
      id: realChatId,
      name: propChatName || "Chat",
      avatar:
        propChatAvatar ||
        `https://ui-avatars.com/api/?name=${propChatName || "Chat"}`,
      type: propChatType || "private",
      participants: [],
    }),
    [realChatId, propChatName, propChatAvatar, propChatType]
  );

  // Draft
  useEffect(() => {
    const s = localStorage.getItem(`draft_${chat.id}`);
    if (s) setNewMsg(s);
    setDraftOk(true);
  }, [chat.id]);
  useEffect(() => {
    if (!draftOk) return;
    newMsg.trim()
      ? localStorage.setItem(`draft_${chat.id}`, newMsg)
      : localStorage.removeItem(`draft_${chat.id}`);
  }, [newMsg, chat.id, draftOk]);

  // Processed messages with date separators + grouping + unread
  const {
    processedMessages,
    unreadDividerIdx: calcDiv,
  } = useMemo(() => {
    if (!messages.length)
      return { processedMessages: [], unreadDividerIdx: -1 };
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
    let lastDate = "",
      lastSender = null,
      lastTime = 0;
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
      if (
        first &&
        result.length >= 2 &&
        !result[result.length - 2]._type
      ) {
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
        if (result[i]._type === "unread-divider") {
          ndi = i;
          break;
        }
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

  const setRowH = useCallback(
    (i, h) => {
      if (rowH.current[i] !== h) {
        rowH.current = { ...rowH.current, [i]: h };
        listRef.current?.resetAfterIndex(i);
      }
    },
    []
  );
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
        const l = Math.max(1, Math.ceil(m.content.length / 30));
        return l * 20 + (m._isFirstInGroup ? 18 : 0) + 28;
      }
      return 60;
    },
    [processedMessages]
  );

  // Measure list container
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
    return () => {
      ro.disconnect();
      cancelAnimationFrame(r);
    };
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
      if (scrollDirection === "backward" && scrollOffset < 50 && hasMore)
        loadMore();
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

  const sendToServer = async (msg, retry = false) => {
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
        const ext =
          msg.type === "voice"
            ? "webm"
            : msg.type === "video"
            ? "mp4"
            : "jpg";
        const ur = await api.upload(
          "/api/upload",
          f,
          `${msg.type}-${Date.now()}.${ext}`
        );
        mu = ur.url;
        fc = ur.url;
      } catch {
        setMessages((p) =>
          p.map((m) =>
            m.id === msg.id ? { ...m, failed: true } : m
          )
        );
        return;
      }
    }
    if (!isConnected && !retry) {
      const q = getQ();
      q.push(msg);
      localStorage.setItem(`queue_${chat.id}`, JSON.stringify(q));
      setMessages((p) =>
        p.map((m) =>
          m.id === msg.id ? { ...m, isQueued: true } : m
        )
      );
      return;
    }
    try {
      const pl = {
  content:
    msg.type === "text"
      ? await encryptionService.encrypt(String(fc), chat.id)
      : fc,
  type: msg.type,
  media_url: mu,
  // Include sender info if available
  sender_id: currentUser?.id,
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
      await api.post(`/api/chats/${realChatId}/messages`, pl);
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
    } catch {
      setMessages((p) =>
        p.map((m) =>
          m.id === msg.id
            ? { ...m, failed: true, isQueued: false }
            : m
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

  const loadMore = async () => {
    if (!hasMore || !realChatId) return;
    
    const l = listRef.current;
    const ph = l?._outerRef?.scrollHeight || 0;
    const po = l?.state?.scrollOffset || 0;
    
    // Get the oldest message timestamp for pagination
    const oldestMsg = messages.find(m => !m._type);
    const beforeTimestamp = oldestMsg?.timestamp || new Date().toISOString();
    
    try {
      const data = await api.get(
        `/api/chats/${realChatId}/messages?before=${encodeURIComponent(beforeTimestamp)}&limit=50`
      );
      
      const olderMessages = Array.isArray(data.data) 
        ? data.data 
        : Array.isArray(data.messages) 
          ? data.messages 
          : [];
      
      if (olderMessages.length === 0) {
        setHasMore(false);
        return;
      }
      
      // Process and add older messages
      const processed = olderMessages.map(m => ({
        id: m.id || `msg-${Date.now()}-${Math.random()}`,
        content: m.content || "",
        timestamp: m.timestamp || m.created_at || new Date().toISOString(),
        fromSelf: m.fromSelf ?? m.sender_id === currentUser?.id ?? false,
        type: m.type || "text",
        status: m.status || "sent",
        reactions: m.reactions || {},
        media_url: m.media_url || null,
        replyTo: m.replyTo || null,
        poll: m.poll || null,
        isPinned: m.isPinned || false,
        sender: m.sender || null,
      }));
      
      // Deduplicate by ID
      const existingIds = new Set(messages.map(m => m.id));
      const newMessages = processed.filter(m => !existingIds.has(m.id));
      
      if (newMessages.length < 50) {
        setHasMore(false);
      }
      
      setMessages((p) => [...newMessages, ...p]);
      
      // Restore scroll position
      requestAnimationFrame(() => {
        if (l?._outerRef) {
          const newHeight = l._outerRef.scrollHeight;
          l.scrollTo(po + (newHeight - ph));
        }
      });
    } catch (err) {
      console.error("Failed to load older messages:", err);
      // Don't set hasMore to false on error - allow retry
    }
  };

  // Audio recording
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

  // Send message
  const sendMessage = useCallback(
    (type, content, extra) => {
      if (isMinor && type !== "text") return;
      const t = {
        id: Date.now(),
        fromSelf: true,
        type,
        content,
        timestamp: new Date().toISOString(),
        status: "sent",
        reactions: {},
        ...extra,
      };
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
    [isMinor, replyingTo, chat.id]
  );

  // Socket connection
  const isMountedRef = useRef(true);
  useEffect(() => () => { isMountedRef.current = false; }, []);

  useEffect(() => {
    if (!realChatId || realChatId.startsWith("mock")) return;
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("mintza_token");
      const socket = io(BACKEND.replace("/api", ""), {
        auth: { token },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 2000,
      });
      socketRef.current = socket;

      socket.on("connect", () => {
        if (isMountedRef.current) setIsConnected(true);
        processQueue();
      });
      socket.on("disconnect", () => {
        if (isMountedRef.current) setIsConnected(false);
      });
      socket.on("newMessage", (msg) => {
        if (isMountedRef.current) {
          setMessages((p) =>
            [...p, msg].sort(
              (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
            )
          );
        }
      });
      socket.on("typing", () => {
        if (isMountedRef.current) {
          setIsTyping(true);
          setTimeout(() => {
            if (isMountedRef.current) setIsTyping(false);
          }, 3000);
        }
      });
      socket.on("messageUpdate", (update) => {
        if (isMountedRef.current) {
          setMessages((p) =>
            p.map((m) =>
              m.id === update.messageId
                ? { ...m, ...update.changes }
                : m
            )
          );
        }
      });
      socket.on("deleteMessage", ({ messageId }) => {
        if (isMountedRef.current) {
          setMessages((p) => p.filter((m) => m.id !== messageId));
        }
      });
      socket.on("screenshot", () => {
        if (isMountedRef.current && isElite) {
          setToastMsg("📸 The other participant took a screenshot!");
        }
      });

      socket.connect();
    } catch {}
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [realChatId, processQueue, isElite]);

  // Capacitor Native Screenshot Detection
  useEffect(() => {
    let screenshotListener;
    const setupScreenshotDetection = async () => {
      if (!isCapacitorNative()) return;
      try {
        // Dynamically import a native screenshot plugin (e.g., @capacitor-community/screenshot)
        // Make sure to install the plugin in your native app project
        const ScreenshotPlugin = await import("@capacitor-community/screenshot");
        const Screenshot = ScreenshotPlugin.Screenshot || ScreenshotPlugin.default?.Screenshot;
        if (Screenshot && Screenshot.addListener) {
          screenshotListener = await Screenshot.addListener("screenshotTaken", () => {
            if (socketRef.current?.connected) {
              socketRef.current.emit("screenshot", { chatId: realChatId });
            }
          });
        }
      } catch (err) {
        console.log("Screenshot detection plugin not found or failed to load.");
      }
    };
    setupScreenshotDetection();

    return () => {
      if (screenshotListener && screenshotListener.remove) {
        screenshotListener.remove();
      }
    };
  }, [realChatId]);

  // Fetch messages
  // Add this useEffect for initial message loading (if not already present)
useEffect(() => {
  if (!realChatId) return;
  
  const loadInitialMessages = async () => {
    setIsLoading(true);
    try {
      const data = await api.get(`/api/chats/${realChatId}/messages?limit=50`);
      
      const fetchedMessages = Array.isArray(data.data) 
        ? data.data 
        : Array.isArray(data.messages) 
          ? data.messages 
          : [];
      
      const processed = fetchedMessages.map(m => ({
        id: m.id || `msg-${Date.now()}-${Math.random()}`,
        content: m.content || "",
        timestamp: m.timestamp || m.created_at || new Date().toISOString(),
        fromSelf: m.fromSelf ?? m.sender_id === currentUser?.id ?? false,
        type: m.type || "text",
        status: m.status || "sent",
        reactions: m.reactions || {},
        media_url: m.media_url || null,
        replyTo: m.replyTo || null,
        poll: m.poll || null,
        isPinned: m.isPinned || false,
        sender: m.sender || null,
      }));
      
      setMessages(processed);
      setHasMore(fetchedMessages.length >= 50);
      
      // Mark messages as read
      if (fetchedMessages.length > 0) {
        const lastMsg = fetchedMessages[fetchedMessages.length - 1];
        localStorage.setItem(`lastRead_${chat.id}`, lastMsg.timestamp || lastMsg.created_at);
      }
    } catch (err) {
      console.error("Failed to load messages:", err);
      setMessages([]);
    } finally {
      setIsLoading(false);
    }
  };
  
  loadInitialMessages();
}, [realChatId, currentUser?.id]);

  // Fetch contacts for forward
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/api/users/friends");
        if (Array.isArray(res)) {
          setContacts(
            res.map((u) => ({
              id: u.id || u._id,
              name: u.username || u.name || "User",
              avatar:
                u.avatar ||
                `https://ui-avatars.com/api/?name=${u.username || "U"}&background=6D5CE7`,
            }))
          );
        }
      } catch {
        setContacts([
          { id: "c1", name: "jessica.m", avatar: "https://ui-avatars.com/api/?name=jessica&background=EC4899" },
          { id: "c2", name: "mark.w", avatar: "https://ui-avatars.com/api/?name=mark&background=3B82F6" },
          { id: "c3", name: "lily.rose", avatar: "https://ui-avatars.com/api/?name=lily&background=EC4899" },
        ]);
      }
    })();
  }, []);

  // Handle vote on polls
  const handleVote = useCallback((msgId, optIdx) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.poll) return m;
        const voters = { ...m.poll.voters };
        const uid = currentUser?.id || "me";
        const current = voters[uid];
        if (current === optIdx) {
          delete voters[uid];
        } else {
          voters[uid] = optIdx;
        }
        const totalVotes = Object.keys(voters).length;
        return {
          ...m,
          poll: { ...m.poll, voters, totalVotes },
        };
      })
    );
  }, [currentUser]);

  // Row data for virtual list
  const rowData = useMemo(() => ({
    messages: processedMessages,
    isGroup: chat.type === "group",
    chatName: chat.name,
    chatAvatar: chat.avatar,
    currentUser,
    setRowH,
    openCtx: (e, id) => {
      e.preventDefault?.();
      setCtxMenu({ v: true, id, x: e.clientX || e.pageX || 0, y: e.clientY || e.pageY || 0 });
    },
    handleVote,
  }), [processedMessages, chat.type, chat.name, chat.avatar, currentUser, setRowH, handleVote]);

  // Close context menu on scroll/click outside
  useEffect(() => {
    if (!ctxMenu.v) return;
    const close = () => setCtxMenu((p) => ({ ...p, v: false }));
    window.addEventListener("scroll", close, { once: true });
    window.addEventListener("resize", close, { once: true });
    return () => {
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [ctxMenu.v]);

  const formatDuration = (ms) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  const handleSendImage = useCallback(
    async (file) => {
      if (!file) return;
      const url = URL.createObjectURL(file);
      sendMessage("image", url);
    },
    [sendMessage]
  );

  const handleSendGif = useCallback(
    (gif) => {
      if (!gif) return;
      sendMessage("gif", gif.url, { gif });
    },
    [sendMessage]
  );

  const handleSendPoll = useCallback(
    (poll) => {
      sendMessage("poll", "", { poll });
    },
    [sendMessage]
  );

  // Render
  if (isLoading) {
    return (
      <div className="fullscreen-page" style={{ background: T.bgDark }}>
        <div className="chat-header">
          <button
            onClick={onBack}
            className="p-2 rounded-lg hover:bg-white/5 transition"
            style={{ color: T.textSecondary }}
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full overflow-hidden"
              style={{ background: T.bgCard }}
            >
              <img
                src={propChatAvatar}
                className="w-full h-full object-cover"
                alt=""
              />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: T.textPrimary }}>
                {propChatName || "Chat"}
              </p>
            </div>
          </div>
          <div style={{ width: 20 }} />
        </div>
        <div
          className="flex-1 flex items-center justify-center"
          style={{ background: T.bgDarkest }}
        >
          <Loader2 className="animate-spin" size={28} style={{ color: T.accentMid }} />
        </div>
      </div>
    );
  }

  return (
    <div className="fullscreen-page" style={{ background: T.bgDark }}>
      {/* Header */}
      <div className="chat-header">
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-white/5 transition"
          style={{ color: T.textSecondary }}
        >
          <ChevronLeft size={20} />
        </button>
        <div
          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
          onClick={() => setShowSettings(true)}
        >
          <div
            className="w-9 h-9 rounded-full overflow-hidden shrink-0"
            style={{ background: T.bgCard }}
          >
            <img
              src={propChatAvatar}
              className="w-full h-full object-cover"
              alt=""
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: T.textPrimary }}>
              {propChatName || "Chat"}
            </p>
            <p className="text-[11px]" style={{ color: isConnected ? T.green : T.textMuted }}>
              {isConnected ? "Online" : "Reconnecting..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveCall({ type: "audio" })}
            className="p-2 rounded-lg hover:bg-white/5 transition"
            style={{ color: T.textSecondary }}
          >
            <Phone size={18} />
          </button>
          <button
            onClick={() => setActiveCall({ type: "video" })}
            className="p-2 rounded-lg hover:bg-white/5 transition"
            style={{ color: T.textSecondary }}
          >
            <Video size={18} />
          </button>
        </div>
      </div>

      {/* Search bar */}
      {searchMode && (
        <InChatSearch
          query={searchQuery}
          onChange={setSearchQuery}
          resultCount={searchMatches.length}
          resultIndex={searchIdx}
          onPrev={() => setSearchIdx((i) => Math.max(0, i - 1))}
          onNext={() => setSearchIdx((i) => Math.min(searchMatches.length - 1, i + 1))}
          onClose={() => { setSearchMode(false); setSearchQuery(""); setSearchIdx(0); }}
        />
      )}

      {/* Typing indicator */}
      {isTyping && !searchMode && <TypingIndicator name={chat.name} />}

      {/* Messages list */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden">
        {VariableSizeList ? (
          <VariableSizeList
            ref={listRef}
            height={listHeight}
            width={containerRef.current?.offsetWidth || 400}
            itemCount={processedMessages.length}
            itemSize={getRowSize}
            itemData={rowData}
            onScroll={handleScroll}
            overscanCount={5}
            style={{ overflow: "hidden" }}
          >
            {ChatRow}
          </VariableSizeList>
        ) : (
          <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "16px 16px 100px" }}>
            {processedMessages.map((msg, i) => (
              <ChatRow key={msg.id || `r-${i}`} index={i} style={{}} data={rowData} />
            ))}
          </div>
        )}

        {/* Jump to unread */}
        {showJump && (
          <button
            onClick={jumpToUnread}
            className="absolute bottom-20 left-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-bold text-white shadow-lg transition hover:scale-105 active:scale-95"
            style={{
              background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
              transform: "translateX(-50%)",
              boxShadow: `0 4px 16px ${T.accentGlow}`,
            }}
          >
            <ArrowDown size={14} /> New messages
          </button>
        )}

        {/* Banners */}
        <SuspensionBanner restrictions={restrictions} onDismiss={() => setRestrictions({ canSendMedia: true, suspendedUntil: null, warningCount: 0, isBanned: false })} />
      </div>

      {/* Replying to bar */}
      {replyingTo && (
        <div
          className="flex items-center gap-2 px-4 py-2 border-t shrink-0"
          style={{
            background: T.bgDark,
            borderColor: T.border,
            borderTopColor: `${T.accentMid}30`,
          }}
        >
          <div className="flex-1 min-w-0">
            <p className="text-[11px]" style={{ color: T.accentMid }}>
              Replying to <b>{replyingTo.fromSelf ? "yourself" : replyingTo.sender?.username || "them"}</b>
            </p>
            <p
              className="text-[12px] truncate"
              style={{ color: T.textSecondary }}
            >
              {replyingTo.content || "..."}
            </p>
          </div>
          <button
            onClick={() => { setReplyingTo(null); setReplyText(""); }}
            className="p-1 rounded-full hover:bg-white/5 transition shrink-0"
            style={{ color: T.textDim }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Recording indicator */}
      {recAud && (
        <div
          className="flex items-center justify-center gap-3 px-4 py-2 border-t shrink-0"
          style={{ background: `${T.red}15`, borderColor: `${T.red}30`, borderTopColor: `${T.red}30` }}
        >
          <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: T.red }} />
          <span className="text-[12px] font-medium" style={{ color: T.red }}>
            Recording {formatDuration(audDur)}
          </span>
          <button
            onClick={cancelAudio}
            className="p-1 rounded-full hover:bg-white/10 transition shrink-0"
            style={{ color: T.textSecondary }}
          >
            <XCircle size={18} />
          </button>
          <button
            onClick={stopAudio}
            className="px-3 py-1 rounded-full text-[12px] font-bold text-white transition hover:brightness-110 active:scale-95 shrink-0"
            style={{ background: T.green }}
          >
            Send
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="chat-input-area">
        {/* Attachments, emoji, GIF menus */}
        {showAttach && (
          <AttachmentMenu
            onSelect={(type) => {
              if (type === "photo") {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = "image/*";
                input.onchange = (e) => {
                  if (e.target.files[0]) handleSendImage(e.target.files[0]);
                };
                input.click();
              } else if (type === "camera") {
                setShowCam(true);
              } else if (type === "gif") {
                setShowGif(true);
              } else if (type === "poll") {
                setShowPoll(true);
              }
            }}
            onClose={() => setShowAttach(false)}
          />
        )}
        {showEmoji && (
          <SimpleEmojiPicker
            onSelect={(emoji) => {
              setNewMsg((p) => p + emoji);
              inputRef.current?.focus();
            }}
            onClose={() => setShowEmoji(false)}
          />
        )}
        {showGif && (
          <GifPicker
            onSelect={handleSendGif}
            onClose={() => setShowGif(false)}
          />
        )}
        {showPoll && (
          <div
            className="absolute bottom-16 left-2 right-2 z-50"
            style={{ maxHeight: "70vh", overflowY: "auto" }}
          >
            <PollCreator
              onSend={handleSendPoll}
              onClose={() => setShowPoll(false)}
            />
          </div>
        )}
        {showCam && (
          <div
            className="absolute bottom-16 left-2 right-2 z-50"
            style={{ maxHeight: "60vh" }}
          >
            <PhotoEditor
              onSend={handleSendImage}
              onClose={() => setShowCam(false)}
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            className="p-2 rounded-full hover:bg-white/5 transition shrink-0"
            style={{ color: T.textMuted }}
            onClick={() => {
              setShowAttach(!showAttach);
              setShowEmoji(false);
              setShowGif(false);
              setShowPoll(false);
            }}
          >
            <Plus size={20} />
          </button>
          <button
            className="p-2 rounded-full hover:bg-white/5 transition shrink-0"
            style={{ color: T.textMuted }}
            onClick={() => {
              setShowEmoji(!showEmoji);
              setShowAttach(false);
              setShowGif(false);
              setShowPoll(false);
            }}
          >
            <Smile size={20} />
          </button>
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={newMsg}
              onChange={handleInputChange}
              placeholder={restrictions.suspendedUntil || restrictions.isBanned ? "Messaging suspended" : "Type a message..."}
              disabled={restrictions.suspendedUntil || restrictions.isBanned}
              className="w-full rounded-2xl py-2.5 pl-4 pr-10 text-sm outline-none transition"
              style={{
                background: T.bgInput,
                border: `1px solid ${T.border}`,
                color: T.textPrimary,
              }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (newMsg.trim()) sendMessage("text", newMsg);
                }
              }}
            />
            {newMsg.trim() && (
              <button
                onClick={() => sendMessage("text", newMsg)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition hover:scale-110"
                style={{
                  background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                  color: "white",
                }}
              >
                <Send size={14} />
              </button>
            )}
          </div>
          <button
            className="p-2 rounded-full hover:bg-white/5 transition shrink-0"
            style={{ color: T.textMuted }}
            onClick={startAudio}
            disabled={isMinor || restrictions.suspendedUntil || restrictions.isBanned}
          >
            {recAud ? <StopCircle size={20} style={{ color: T.red }} /> : <Mic size={20} />}
          </button>
        </div>
      </div>

      {/* Context menu */}
      {ctxMenu.v && (
        <div
          className="fixed inset-0 z-[90]"
          onClick={() => setCtxMenu((p) => ({ ...p, v: false }))}
          style={{ background: "transparent" }}
        />
      )}
      {ctxMenu.v && (
        <MessageActionPopup
          message={messages.find((m) => m.id === ctxMenu.id)}
          isGroup={chat.type === "group"}
          position={{ x: ctxMenu.x, y: ctxMenu.y }}
          onClose={() => setCtxMenu((p) => ({ ...p, v: false }))}
          onReact={(emoji) => {
            setMessages((p) =>
              p.map((m) =>
                m.id === ctxMenu.id
                  ? {
                      ...m,
                      reactions: {
                        ...m.reactions,
                        [emoji]: (m.reactions?.[emoji] || 0) + 1,
                      },
                    }
                  : m
              )
            );
            setCtxMenu((p) => ({ ...p, v: false }));
          }}
          onDelete={() => {
            setMessages((p) => p.filter((m) => m.id !== ctxMenu.id));
            setCtxMenu((p) => ({ ...p, v: false }));
            try {
              api.post(`/api/chats/${realChatId}/messages/${ctxMenu.id}/delete`);
            } catch {}
          }}
          onEdit={() => {
            const msg = messages.find((m) => m.id === ctxMenu.id);
            if (msg && msg.type === "text") {
              setNewMsg(msg.content);
              setMessages((p) => p.filter((m) => m.id !== ctxMenu.id));
              setCtxMenu((p) => ({ ...p, v: false }));
            }
          }}
          onForward={() => {
            setMsgToForward(messages.find((m) => m.id === ctxMenu.id));
            setShowForward(true);
            setCtxMenu((p) => ({ ...p, v: false }));
          }}
          onPin={() => {
            setMessages((p) =>
              p.map((m) =>
                m.id === ctxMenu.id
                  ? { ...m, isPinned: !m.isPinned }
                  : m
              )
            );
            setCtxMenu((p) => ({ ...p, v: false }));
          }}
          onReply={() => {
            const msg = messages.find((m) => m.id === ctxMenu.id);
            if (msg) {
              setReplyingTo({
                content: msg.content,
                fromSelf: msg.fromSelf,
                sender: msg.sender,
              });
              setCtxMenu((p) => ({ ...p, v: false }));
              inputRef.current?.focus();
            }
          }}
        />
      )}

      {/* Forward modal */}
      {showForward && msgToForward && (
        <ForwardModal
          onClose={() => { setShowForward(false); setMsgToForward(null); }}
          contacts={contacts}
          onForward={async (ids) => {
            let successCount = 0;
            for (const id of ids) {
              try {
                // Preserve the original message type and media so images, videos, etc. forward perfectly
                await api.post(`/api/chats/${id}/messages`, {
                  type: msgToForward.type || "text",
                  content: msgToForward.content,
                  media_url: msgToForward.media_url || null,
                  forwarded: true,
                  originalMessageId: msgToForward.id,
                });
                successCount++;
              } catch (err) {
                console.error("Failed to forward message:", err);
              }
            }
            
            // Close the modal
            setShowForward(false);
            setMsgToForward(null);
            
            // Show success toast
            if (successCount > 0) {
              setToastMsg(`Forwarded to ${successCount} chat${successCount !== 1 ? "s" : ""}`);
            }
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] px-5 py-2.5 rounded-xl text-sm font-medium text-white shadow-2xl animate-fade-in"
          style={{ 
            background: T.bgCard, 
            border: `1px solid ${T.border}`,
            boxShadow: `0 4px 16px ${T.accentGlow}`
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Chat settings */}
      {showSettings && (
        <ChatSettingsModal
          chat={chat}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Media preview */}
      {previewMedia && (
        <MediaPreview
          url={previewMedia}
          onClose={() => setPreviewMedia(null)}
        />
      )}

      {/* Photo editor */}
      {editingPhoto && (
        <PhotoEditor
          image={editingPhoto}
          onSend={handleSendImage}
          onClose={() => setEditingPhoto(null)}
        />
      )}

      {/* Call modal */}
      {activeCall && (
        <CallModal
          call={activeCall}
          chat={chat}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
};

export default ChatModule;
