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

/* ── Defensive fallbacks for missing dependencies (IIFE pattern — no TDZ risk) ── */
const io = (() => {
  try {
    const m = require("socket.io-client");
    return m.io || m.default?.io || m.default;
  } catch {
    return () => ({
      on: () => {},
      emit: () => {},
      connect: () => {},
      disconnect: () => {},
      connected: false,
      leave: () => {},
    });
  }
})();

const DOMPurify = (() => {
  try { return require("dompurify"); }
  catch { return { sanitize: (s) => s, addHook: () => {} }; }
})();

const VariableSizeList = (() => {
  try { return require("react-window").VariableSizeList; }
  catch { return null; }
})();

const BACKEND = (() => {
  try {
    const m = require("../utils/api");
    return m.BACKEND || m.default?.BACKEND || "https://quick-production-b60d.up.railway.app";
  } catch {
    return "https://quick-production-b60d.up.railway.app";
  }
})();

const CallModal = (() => {
  try { return require("./CallModal").default; }
  catch { return () => null; }
})();

const MessageBubble = (() => {
  try { return require("./MessageBubble").default; }
  catch {
    return ({ msg }) => (
      <div style={{
        padding: 10,
        color: "#F2F3F5",
        fontSize: 14,
        maxWidth: 300,
        wordBreak: "break-word",
        background: msg?.fromSelf ? "#4F46E5" : "#2F3136",
        borderRadius: 16,
        borderBottomRightRadius: msg?.fromSelf ? 4 : 16,
        borderBottomLeftRadius: msg?.fromSelf ? 16 : 4,
      }}>
        {msg?.content || "Message"}
      </div>
    );
  }
})();

const MediaPreview = (() => {
  try { return require("./MediaPreview").default; }
  catch { return () => null; }
})();

const PhotoEditor = (() => {
  try { return require("./PhotoEditor").default; }
  catch { return () => null; }
})();

const GifPicker = (() => {
  try { return require("./GifPicker").default; }
  catch { return () => null; }
})();

/* ─────────────────────────────────────────────
   API HELPER
   ───────────────────────────────────────────── */
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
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
      <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, transparent, ${T.border})` }} />
      <span className="text-[11px] font-semibold tracking-wide uppercase shrink-0" style={{ color: T.textMuted }}>
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${T.border}, transparent)` }} />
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
  const isPerm = restrictions.isBanned || restrictions.suspendedUntil === "Permanent";
  const dur = isPerm ? "Permanent" : restrictions.warningCount >= 5 ? "10 Weeks" : "2 Weeks";
  return (
    <div className="absolute bottom-14 left-3 right-3 z-40 p-3.5 rounded-xl border animate-fade-in" style={{ background: T.bgDark, borderColor: `${T.red}40` }}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: `${T.red}20`, color: T.red }}>
          <Ban size={16} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold" style={{ color: T.red }}>
            {isPerm ? "Account Banned" : "Messaging Suspended"}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: T.textMuted }}>
            {isPerm ? "You have been permanently banned." : `Suspended for ${dur}. (${restrictions.warningCount}/5 Warnings)`}
          </p>
        </div>
        <button onClick={onDismiss} className="p-1 rounded hover:bg-white/5" style={{ color: T.textDim }}>
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

const TypingIndicator = ({ name }) => (
  <div className="flex items-center gap-2.5 px-5 py-1.5 select-none shrink-0">
    <div className="flex items-center gap-1">
      <span className="w-[5px] h-[5px] rounded-full animate-bounce" style={{ background: T.accentMid, animationDelay: "0ms", animationDuration: "1.1s" }} />
      <span className="w-[5px] h-[5px] rounded-full animate-bounce" style={{ background: T.accentMid, animationDelay: "150ms", animationDuration: "1.1s" }} />
      <span className="w-[5px] h-[5px] rounded-full animate-bounce" style={{ background: T.accentMid, animationDelay: "300ms", animationDuration: "1.1s" }} />
    </div>
    <span className="text-[12px] italic" style={{ color: T.textMuted }}>
      <span style={{ color: T.textSecondary }}>{name}</span> is typing<span className="animate-pulse">...</span>
    </span>
  </div>
);

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = ["😀","😂","😍","🥰","😎","🤔","👍","👎","🔥","❤️","🎉","✨","💯","👀","🙏","💪","😭","😡","🤯","🥳","😴","🤒","🤢","👻","💩","🫡","🤝","💕","🥺","😏"];
  return (
    <div className="absolute bottom-16 left-3 z-50 p-3 rounded-2xl shadow-2xl animate-scale-in grid grid-cols-6 gap-1 w-[280px]"
      style={{ background: `${T.bgMid}ee`, backdropFilter: "blur(20px)", border: `1px solid ${T.border}` }}>
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-[26px] p-1.5 rounded-lg hover:bg-white/10 transition active:scale-90">{e}</button>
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
    <div className="absolute bottom-14 left-2 z-50 p-2 rounded-xl shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}>
      {items.map((item, i) => (
        <button key={i} onClick={() => { onSelect(item.label.toLowerCase()); onClose(); }}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-white/5 transition text-left min-w-[160px]">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${item.color}20`, color: item.color }}>
            <item.icon size={16} />
          </div>
          <span className="text-[13px] font-medium" style={{ color: T.textPrimary }}>{item.label}</span>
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
    <div className="p-5 rounded-2xl max-w-md w-full mx-auto shadow-2xl animate-scale-in"
      style={{ background: T.bgMid, border: `1px solid ${T.border}` }}>
      <h3 className="text-lg font-bold mb-5 flex items-center gap-2" style={{ color: T.textPrimary }}>
        <BarChart3 size={18} style={{ color: T.accentMid }} /> Create Poll
      </h3>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question..."
        className="w-full rounded-xl p-3.5 mb-3 text-sm outline-none transition"
        style={{ background: T.bgInput, border: `1px solid ${T.border}`, color: T.textPrimary }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)} />
      <div className="space-y-2 mb-4">
        {opts.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={12} style={{ color: T.textDim }} />
            <input value={opt} onChange={(e) => { const o = [...opts]; o[i] = e.target.value; setOpts(o); }}
              placeholder={`Option ${i + 1}`} maxLength={150}
              className="flex-1 rounded-lg p-2.5 text-sm border outline-none transition"
              style={{ background: T.bgInput, borderColor: T.border, color: T.textPrimary }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)} />
            {opts.length > 2 && (
              <button onClick={() => setOpts(opts.filter((_, idx) => idx !== i))} className="p-1.5 rounded-lg hover:bg-white/5 transition" style={{ color: T.red }}>
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button onClick={() => opts.length < 10 && setOpts([...opts, ""])} className="text-sm flex items-center gap-1.5 mb-5 transition" style={{ color: T.accentMid }}>
        <Plus size={15} /> Add Option
      </button>
      <div className="flex gap-2 mb-6 flex-wrap">
        {[{ l: "5m", v: "5m" }, { l: "1h", v: "1h" }, { l: "24h", v: "24h" }].map((d) => (
          <button key={d.v} onClick={() => setDur(d.v)}
            className="px-4 py-1.5 rounded-full text-[11px] font-bold border transition-all"
            style={dur === d.v ? { background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`, border: "transparent", color: "white" } : { borderColor: T.border, color: T.textMuted }}>
            {d.l}
          </button>
        ))}
      </div>
      <div className="flex gap-2.5">
        <button onClick={onClose} className="flex-1 py-3 rounded-xl font-semibold transition" style={{ background: T.bgCard, color: T.textMuted }}>Cancel</button>
        <button onClick={send} className="flex-1 py-3 rounded-xl text-white font-bold transition"
          style={{ background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`, boxShadow: `0 4px 16px ${T.accentGlow}` }}>
          Send Poll
        </button>
      </div>
    </div>
  );
};

const ForwardModal = ({ onClose, contacts, onForward }) => {
  const [sel, setSel] = useState([]);
  const [search, setSearch] = useState("");
  const filtered = (contacts || []).filter((c) => (c.name || "").toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-fade-in" style={{ background: "rgba(0,0,0,0.7)" }} onClick={onClose}>
      <div className="w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col shadow-2xl animate-scale-in"
        style={{ background: T.bgDark, border: `1px solid ${T.border}` }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b shrink-0" style={{ borderColor: T.border }}>
          <h2 className="text-lg font-bold" style={{ color: T.textPrimary }}>Forward to...</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 transition" style={{ color: T.textMuted }}><X size={18} /></button>
        </div>
        <div className="p-3 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={15} style={{ color: T.textDim }} />
            <input type="text" placeholder="Search contacts..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-sm outline-none transition"
              style={{ background: T.bgInput, color: T.textPrimary, border: `1px solid ${T.border}` }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filtered.length === 0 ? (
            <div className="text-center py-10" style={{ color: T.textMuted }}><p className="text-sm">No contacts found</p></div>
          ) : (
            filtered.map((c) => (
              <div key={c.id} onClick={() => setSel((p) => p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id])}
                className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all mb-1"
                style={{ background: sel.includes(c.id) ? T.accentGlow : "transparent", border: sel.includes(c.id) ? `1px solid ${T.accentMid}40` : "1px solid transparent" }}>
                <div className="flex items-center gap-3">
                  <img src={c.avatar} className="w-10 h-10 rounded-full object-cover bg-gray-600" alt="" />
                  <span className="text-sm font-medium" style={{ color: T.textPrimary }}>{c.name}</span>
                </div>
                {sel.includes(c.id) ? <CheckCircle2 size={20} style={{ color: T.accentMid }} /> : <div className="w-5 h-5 rounded-full" style={{ border: `1.5px solid ${T.textDim}` }} />}
              </div>
            ))
          )}
        </div>
        <div className="p-4 border-t shrink-0" style={{ borderColor: T.border }}>
          <button onClick={() => sel.length && onForward(sel)} disabled={sel.length === 0}
            className="w-full py-3 rounded-xl font-bold text-sm transition-all active:scale-[0.98]"
            style={sel.length > 0 ? { background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`, color: "white", boxShadow: `0 4px 16px ${T.accentGlow}` } : { background: T.bgCard, color: T.textDim, cursor: "not-allowed" }}>
            Send to {sel.length} chat{sel.length !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </div>
  );
};

const ChatSettingsModal = ({ chat, onClose }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in" style={{ background: "rgba(0,0,0,0.7)" }}>
    <div className="w-full max-w-sm rounded-2xl shadow-2xl animate-scale-in overflow-hidden"
      style={{ background: T.bgDark, border: `1px solid ${T.border}` }}>
      <div className="h-32 flex flex-col items-center justify-center pt-4"
        style={{ background: `linear-gradient(180deg, ${T.accentGlow}, ${T.bgDark})` }}>
        <div className="w-20 h-20 rounded-full p-0.5" style={{ background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})` }}>
          <img src={chat.avatar || `https://ui-avatars.com/api/?name=${chat.name || "Chat"}`}
            className="w-full h-full rounded-full object-cover border-4" style={{ borderColor: T.bgDark }} alt="" />
        </div>
      </div>
      <div className="py-4 text-center border-b" style={{ borderColor: T.border }}>
        <h2 className="text-xl font-bold" style={{ color: T.textPrimary }}>{chat.name || "Chat"}</h2>
        <p className="text-[11px] mt-1" style={{ color: T.textMuted }}>{chat.type === "group" ? `${chat.participants.length} members` : "Active now"}</p>
      </div>
      <div className="p-4">
        <button onClick={onClose} className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
          style={{ background: T.bgCard, color: T.textMuted }}>Close</button>
      </div>
    </div>
  </div>
);

const InChatSearch = ({ query, onChange, resultCount, resultIndex, onPrev, onNext, onClose }) => (
  <div className="flex items-center gap-2 px-3 py-2 border-b animate-fade-in shrink-0" style={{ background: T.bgDarkest, borderColor: T.border }}>
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2" size={14} style={{ color: T.textDim }} />
      <input type="text" value={query} onChange={(e) => onChange(e.target.value)} placeholder="Search messages..." autoFocus
        className="w-full text-sm pl-9 pr-3 py-2 rounded-lg outline-none transition"
        style={{ background: T.bgInput, color: T.textPrimary, border: `1px solid ${T.border}` }}
        onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
        onBlur={(e) => (e.target.style.borderColor = T.border)} />
    </div>
    {query.trim() && (
      <div className="flex items-center gap-0.5 shrink-0">
        <span className="text-[10px] tabular-nums min-w-[36px] text-center" style={{ color: T.textDim }}>
          {resultCount > 0 ? `${resultIndex + 1}/${resultCount}` : "0/0"}
        </span>
        <button onClick={onPrev} disabled={resultCount === 0} className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition">
          <ChevronUp size={16} style={{ color: T.textSecondary }} />
        </button>
        <button onClick={onNext} disabled={resultCount === 0} className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition">
          <ChevronDown size={16} style={{ color: T.textSecondary }} />
        </button>
      </div>
    )}
    <button onClick={onClose} className="p-1 rounded hover:bg-white/5 transition shrink-0">
      <XCircle size={16} style={{ color: T.textMuted }} />
    </button>
  </div>
);

const MessageActionPopup = ({ message, isGroup, position, onClose, onReact, onDelete, onEdit, onForward, onPin, onReply }) => {
  if (!message) return null;
  const own = message.fromSelf;
  const actions = [
    ...(own ? [{ icon: Edit2, label: "Edit", color: T.accentMid, action: onEdit }] : []),
    { icon: Reply, label: "Reply", color: "#3B82F6", action: onReply },
    ...(isGroup ? [{ icon: Pin, label: message.isPinned ? "Unpin" : "Pin", color: T.yellow, action: onPin }] : []),
    { icon: Share, label: "Forward", color: T.green, action: onForward },
    ...(own ? [{ icon: Trash2, label: "Delete", color: T.red, action: onDelete }] : []),
  ];
  return (
    <div className="rounded-xl shadow-2xl animate-scale-in py-1.5 min-w-[180px] z-[100]"
      style={{ position: "fixed", top: position.y, left: position.x, background: T.bgDark, border: `1px solid ${T.border}` }}>
      <div className="flex justify-between px-2 pb-1.5 mb-1 border-b" style={{ borderColor: T.border }}>
        {["❤️", "😂", "😮", "🔥", "😢", "😡"].map((em) => (
          <button key={em} onClick={() => onReact(em)} className="text-xl p-1 rounded hover:bg-white/5 transition active:scale-90">{em}</button>
        ))}
      </div>
      {actions.map((a, i) => (
        <button key={i} onClick={() => { onClose(); a.action(); }}
          className="flex items-center gap-2.5 w-full px-3 py-2 text-left text-[13px] font-medium transition hover:bg-white/5"
          style={{ color: T.textPrimary }}>
          <a.icon size={15} style={{ color: a.color }} /> {a.label}
        </button>
      ))}
    </div>
  );
};

/* ═══════════════════════════════════════════════
   VIRTUAL LIST ROW
   ═══════════════════════════════════════════════ */
const ChatRow = React.memo(({ index, style, data }) => {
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

  const onRowTouchStart = useCallback((e) => {
    if (msg?._type) return;
    lpTimer.current = setTimeout(() => {
      const touch = e.touches?.[0];
      if (touch) data.openCtx({ clientX: touch.clientX, clientY: touch.clientY, preventDefault: () => {} }, msg.id);
    }, 500);
  }, [msg?.id, msg?._type, data.openCtx]);

  const onRowTouchEnd = useCallback(() => { if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; } }, []);
  const onRowTouchMove = useCallback(() => { if (lpTimer.current) { clearTimeout(lpTimer.current); lpTimer.current = null; } }, []);
  const onRowCtx = useCallback((e) => { e.preventDefault(); if (!msg?._type) data.openCtx(e, msg.id); }, [msg?.id, msg?._type, data.openCtx]);

  if (msg?._type === "date-separator") return <div ref={rowRef} style={style}><DateSeparator label={msg._label} /></div>;
  if (msg?._type === "unread-divider") return <div ref={rowRef} style={style}><UnreadBanner count={msg._count} /></div>;
  if (!msg) return null;

  const isOwn = msg.fromSelf;
  const isFirst = msg._isFirstInGroup;
  const isGroup = data.isGroup;
  const bubbleProps = { msg, chatName: data.chatName, currentUser: data.currentUser, isGroup, onLongPress: () => {}, onVote: (msgId, optIdx) => data.handleVote(msgId, optIdx) };

  if (isOwn) {
    return (
      <div ref={rowRef} style={style} onTouchStart={onRowTouchStart} onTouchEnd={onRowTouchEnd} onTouchMove={onRowTouchMove} onContextMenu={onRowCtx} className="flex justify-end px-4 py-[2px]">
        <MessageBubble {...bubbleProps} />
      </div>
    );
  }

  if (isFirst && isGroup) {
    return (
      <div ref={rowRef} style={style} onTouchStart={onRowTouchStart} onTouchEnd={onRowTouchEnd} onTouchMove={onRowTouchMove} onContextMenu={onRowCtx} className="px-4 py-[2px]">
        <div className="flex items-end gap-2.5">
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0" style={{ background: T.bgCard, marginBottom: 20 }}>
            <img src={data.chatAvatar} className="w-full h-full object-cover" alt="" onError={(e) => { e.target.style.display = "none"; }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold mb-0.5 ml-1" style={{ color: T.accentMid }}>{data.chatName}</p>
            <MessageBubble {...bubbleProps} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={rowRef} style={style} onTouchStart={onRowTouchStart} onTouchEnd={onRowTouchEnd} onTouchMove={onRowTouchMove} onContextMenu={onRowCtx}>
      <div style={{ paddingLeft: isGroup ? 52 : 16, paddingRight: 16, paddingTop: 2, paddingBottom: 2 }}>
        <MessageBubble {...bubbleProps} />
      </div>
    </div>
  );
});

ChatRow.displayName = "ChatRow";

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
  const typingStopRef = useRef(null);
  const fileInputRef = useRef(null);
  const camInputRef = useRef(null);

  const [ctxMenu, setCtxMenu] = useState({ v: false, id: "", x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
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
  const [restrictions, setRestrictions] = useState({ canSendMedia: true, suspendedUntil: null, warningCount: 0, isBanned: false });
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
  const [sendingMessage, setSendingMessage] = useState(false);
  const [editingMsg, setEditingMsg] = useState(null);

  // Auto-hide toast after 3 seconds
  useEffect(() => {
    if (toastMsg) {
      const timer = setTimeout(() => setToastMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMsg]);

  const chat = useMemo(() => ({
    id: realChatId,
    name: propChatName || "Chat",
    avatar: propChatAvatar || `https://ui-avatars.com/api/?name=${propChatName || "Chat"}`,
    type: propChatType || "private",
    participants: [],
  }), [realChatId, propChatName, propChatAvatar, propChatType]);

  // ═══════════════════════════════════════════
  // FETCH CURRENT USER
  // ═══════════════════════════════════════════
  useEffect(() => {
    const fetchUser = async () => {
      try {
        let userData = null;
        try { userData = await api.get('/api/users/me'); } catch {}
        if (!userData?.id) try { userData = await api.get('/api/auth/me'); } catch {}
        if (!userData?.id) try { userData = await api.get('/api/me'); } catch {}

        if (userData?.id) {
          setCurrentUser({
            id: userData.id,
            username: userData.username,
            profile_url: userData.profile_url || userData.avatar,
            role: userData.role,
          });
        } else {
          const token = localStorage.getItem("mintza_token");
          if (token) {
            try {
              const payload = JSON.parse(atob(token.split('.')[1]));
              if (payload.id) {
                setCurrentUser({
                  id: payload.id,
                  username: payload.username,
                  profile_url: null,
                  role: payload.role,
                });
              }
            } catch {}
          }
        }
      } catch (err) {
        console.error('Fetch user error:', err);
      }
    };
    fetchUser();
  }, []);

  // ═══════════════════════════════════════════
  // LOAD INITIAL MESSAGES
  // ═══════════════════════════════════════════
  const loadInitialMessages = useCallback(async () => {
    if (!realChatId) return;
    setIsLoading(true);
    try {
      const data = await api.get(`/api/chats/${realChatId}/messages?limit=50`);
      const msgs = Array.isArray(data.messages) ? data.messages : (Array.isArray(data.data) ? data.data : []);

      setMessages(msgs.map(m => ({
        id: m.id,
        content: m.content,
        timestamp: m.timestamp || m.created_at,
        fromSelf: m.fromSelf ?? m.sender_id === currentUser?.id,
        type: m.type || 'text',
        status: m.status || 'sent',
        reactions: m.reactions || {},
        media_url: m.media_url,
        replyTo: m.replyTo,
        poll: m.poll,
        isPinned: false,
        sender: m.sender,
      })));

      prevCountRef.current = msgs.length;
      setHasMore(msgs.length >= 50);

      if (msgs.length) {
        localStorage.setItem(`lastRead_${realChatId}`, msgs[msgs.length - 1].timestamp);
      }
    } catch (err) {
      console.error('Load messages error:', err);
      setToastMsg('Failed to load messages');
    } finally {
      setIsLoading(false);
    }
  }, [realChatId, currentUser?.id]);

  // ═══════════════════════════════════════════
  // SOCKET CONNECTION
  // ═══════════════════════════════════════════
  useEffect(() => {
    if (!realChatId || !currentUser) return;

    const token = localStorage.getItem("mintza_token");
    if (!token) {
      console.warn('No token found for socket connection');
      setIsConnected(false);
      return;
    }

    let socket;
    try {
      socket = io(BACKEND, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
      });
    } catch (err) {
      console.error('Socket creation error:', err);
      setIsConnected(false);
      return;
    }

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Chat socket connected:', socket.id);
      setIsConnected(true);
      socket.emit('join-chat', realChatId);
      processQueue();
    });

    socket.on('disconnect', (reason) => {
      console.log('Chat socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    socket.on('error', (err) => {
      console.error('Socket error:', err);
      if (err?.message) setToastMsg(err.message);
    });

    socket.on('new-message', (messageData) => {
      console.log('Received new message:', messageData);
      if (messageData.sender_id === currentUser.id) return;

      const incoming = {
        id: messageData.id,
        content: messageData.content,
        timestamp: messageData.timestamp,
        fromSelf: false,
        type: messageData.type || 'text',
        status: 'sent',
        reactions: messageData.reactions || {},
        media_url: messageData.media_url,
        replyTo: messageData.replyTo,
        poll: messageData.poll,
        isPinned: false,
        sender: messageData.sender,
      };

      setMessages(prev => {
        if (prev.some(m => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });

      if (document.hidden) {
        try {
          const ctx = audioCtx.get();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 800;
          gain.gain.value = 0.1;
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
        } catch {}
      }
    });

    socket.on('user-typing', (data) => {
      if (data.userId !== currentUser.id) {
        setIsTyping(true);
        if (typingStopRef.current) clearTimeout(typingStopRef.current);
        typingStopRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });

    socket.on('user-stopped-typing', (data) => {
      if (data.userId !== currentUser.id) {
        setIsTyping(false);
        if (typingStopRef.current) clearTimeout(typingStopRef.current);
      }
    });

    socket.on('message-edited', (data) => {
      setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, content: data.content } : m));
    });

    socket.on('message-deleted', (data) => {
      setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, content: "Message deleted", type: "text", media_url: null } : m));
    });

    socket.on('reaction-added', (data) => {
      setMessages(prev => prev.map(m => m.id === data.messageId ? { ...m, reactions: data.reactions } : m));
    });

    loadInitialMessages();

    return () => {
      if (socket.connected) {
        socket.emit('leave-chat', realChatId);
      }
      socket.disconnect();
      socketRef.current = null;
    };
  }, [realChatId, currentUser]);

  // Draft
  useEffect(() => {
    const s = localStorage.getItem(`draft_${chat.id}`);
    if (s) setNewMsg(s);
    setDraftOk(true);
  }, [chat.id]);
  useEffect(() => {
    if (!draftOk) return;
    newMsg.trim() ? localStorage.setItem(`draft_${chat.id}`, newMsg) : localStorage.removeItem(`draft_${chat.id}`);
  }, [newMsg, chat.id, draftOk]);

  // Processed messages with date separators + grouping + unread
  const { processedMessages, unreadDividerIdx: calcDiv } = useMemo(() => {
    if (!messages.length) return { processedMessages: [], unreadDividerIdx: -1 };
    const lastRead = localStorage.getItem(`lastRead_${chat.id}`);
    const lrt = lastRead ? new Date(lastRead).getTime() : Infinity;
    let withDiv = [...messages];
    let divI = -1;
    for (let i = 0; i < messages.length; i++) {
      if (new Date(messages[i].timestamp).getTime() > lrt && !messages[i].fromSelf) {
        divI = i;
        withDiv.splice(i, 0, { _type: "unread-divider", _count: messages.length - i, id: `div-${i}`, timestamp: messages[i]?.timestamp });
        break;
      }
    }
    const result = [];
    let lastDate = "", lastSender = null, lastTime = 0;
    for (let i = 0; i < withDiv.length; i++) {
      const m = withDiv[i];
      if (m._type) { result.push(m); lastSender = null; lastTime = 0; continue; }
      const md = new Date(m.timestamp).toLocaleDateString();
      if (md !== lastDate) {
        const td = new Date().toLocaleDateString();
        const yd = new Date(Date.now() - 864e5).toLocaleDateString();
        let label = md === td ? "Today" : md === yd ? "Yesterday" : new Date(m.timestamp).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
        result.push({ _type: "date-separator", _label: label, id: `date-${i}`, timestamp: m.timestamp });
        lastDate = md; lastSender = null; lastTime = 0;
      }
      const mt = new Date(m.timestamp).getTime();
      const same = lastSender === m.fromSelf && mt - lastTime < 3e5;
      const first = !same;
      result.push({ ...m, _isFirstInGroup: first, _isLastInGroup: false });
      if (first && result.length >= 2 && !result[result.length - 2]._type) {
        result[result.length - 2] = { ...result[result.length - 2], _isLastInGroup: true };
      }
      lastSender = m.fromSelf;
      lastTime = mt;
    }
    for (let i = result.length - 1; i >= 0; i--) {
      if (!result[i]._type) { result[i] = { ...result[i], _isLastInGroup: true }; break; }
    }
    let ndi = -1;
    if (divI !== -1) { for (let i = 0; i < result.length; i++) { if (result[i]._type === "unread-divider") { ndi = i; break; } } }
    return { processedMessages: result, unreadDividerIdx: ndi };
  }, [messages, chat.id]);

  useEffect(() => { setUnreadIdx(calcDiv); unreadRef.current = calcDiv; }, [calcDiv]);

  const searchMatches = useMemo(() => {
    if (!searchQuery?.trim() || !searchMode) return [];
    const q = searchQuery.toLowerCase();
    const m = [];
    processedMessages.forEach((msg, i) => {
      if (!msg._type && msg.type === "text" && typeof msg.content === "string" && msg.content.toLowerCase().includes(q)) m.push(i);
    });
    return m;
  }, [searchQuery, searchMode, processedMessages]);

  useEffect(() => {
    if (!searchMatches.length) setSearchIdx(0);
    else if (searchIdx >= searchMatches.length) setSearchIdx(searchMatches.length - 1);
  }, [searchMatches.length]);

  useEffect(() => {
    if (searchMatches.length && listRef.current) listRef.current.scrollToItem(searchMatches[searchIdx], "center");
  }, [searchIdx, searchMatches]);

  // ═══════════════════════════════════════════
  // TYPING EMISSION
  // ═══════════════════════════════════════════
  const emitTyping = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing", { chatId: realChatId });
    }
  }, [realChatId]);

  const emitTypingStop = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing-stop", { chatId: realChatId });
    }
  }, [realChatId]);

  const handleInputChange = (e) => {
    setNewMsg(e.target.value);
    emitTyping();
    if (typeTimeoutRef.current) clearTimeout(typeTimeoutRef.current);
    typeTimeoutRef.current = setTimeout(() => {
      emitTypingStop();
    }, 2000);
  };

  const setRowH = useCallback((i, h) => {
    if (rowH.current[i] !== h) {
      rowH.current = { ...rowH.current, [i]: h };
      if (listRef.current) listRef.current.resetAfterIndex(i);
    }
  }, []);

  const getRowSize = useCallback((i) => {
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
  }, [processedMessages]);

  // Measure list container
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((e) => { if (e[0].contentRect.height > 0) setListHeight(Math.floor(e[0].contentRect.height)); });
    ro.observe(containerRef.current);
    const r = requestAnimationFrame(() => { if (containerRef.current) setListHeight(Math.floor(containerRef.current.getBoundingClientRect().height)); });
    return () => { ro.disconnect(); cancelAnimationFrame(r); };
  }, []);

  useEffect(() => {
    const r = requestAnimationFrame(() => { if (containerRef.current) setListHeight(Math.floor(containerRef.current.getBoundingClientRect().height)); });
    return () => cancelAnimationFrame(r);
  }, [searchMode, isTyping]);

  const jumpToUnread = useCallback(() => {
    const di = unreadRef.current;
    if (di === -1 || !listRef.current) return;
    listRef.current.scrollToItem(di, "start");
    if (messages.length) {
      localStorage.setItem(`lastRead_${chat.id}`, messages[messages.length - 1].timestamp);
      unreadRef.current = -1;
      setUnreadIdx(-1);
      setShowJump(false);
    }
  }, [messages, chat.id]);

  const handleScroll = useCallback(({ scrollOffset, scrollDirection, scrollUpdateWasRequested }) => {
    if (scrollDirection === "backward" && scrollOffset < 50 && hasMore) loadMore();
    const di = unreadRef.current;
    if (di !== -1 && !scrollUpdateWasRequested && listRef.current) {
      let off = 0;
      const n = Math.min(di, processedMessages.length);
      for (let i = 0; i < n; i++) off += getRowSize(i);
      setShowJump(off > scrollOffset + listHeight);
    } else if (di === -1) {
      setShowJump(false);
    }
  }, [hasMore, processedMessages.length, getRowSize, listHeight]);

  const getQ = () => { try { return JSON.parse(localStorage.getItem(`queue_${chat.id}`) || "[]"); } catch { return []; } };

  // ═══════════════════════════════════════════
  // SEND MESSAGE TO SERVER
  // ═══════════════════════════════════════════
  const sendToServer = useCallback(async (msg, retry = false) => {
    let mu = msg.media_url;
    let fc = typeof msg.content === "string" ? msg.content : "";
    const blobLike = msg.content instanceof Blob || (typeof msg.content === "string" && (msg.content.startsWith("blob:") || msg.content.startsWith("file://")));

    if (blobLike) {
      try {
        let f;
        if (typeof msg.content === "string" && msg.content.startsWith("file://")) {
          f = await nativeFileToBlob(msg.content, msg.type === "voice" ? "audio/aac" : msg.type === "video" ? "video/mp4" : "image/jpeg");
        } else {
          f = msg.content instanceof Blob ? msg.content : await fetch(msg.content).then((r) => r.blob());
        }
        const ext = msg.type === "voice" ? "webm" : msg.type === "video" ? "mp4" : "jpg";
        const ur = await api.upload("/api/upload", f, `${msg.type}-${Date.now()}.${ext}`);
        mu = ur.url;
        fc = ur.url;
      } catch {
        setMessages((p) => p.map((m) => m.id === msg.id ? { ...m, failed: true } : m));
        return;
      }
    }

    if (!isConnected && !retry) {
      const q = getQ();
      q.push(msg);
      localStorage.setItem(`queue_${chat.id}`, JSON.stringify(q));
      setMessages((p) => p.map((m) => m.id === msg.id ? { ...m, isQueued: true } : m));
      return;
    }

    try {
      const pl = {
        content: msg.type === "text" ? await encryptionService.encrypt(String(fc), chat.id) : fc,
        type: msg.type,
        media_url: mu,
        sender_id: currentUser?.id,
      };
      if (msg.replyTo) pl.replyTo = { content: typeof msg.replyTo.content === "string" ? msg.replyTo.content : "", fromSelf: msg.replyTo.fromSelf };
      if (msg.poll) pl.poll = msg.poll;

      await api.post(`/api/chats/${realChatId}/messages`, pl);

      setMessages((p) => p.map((m) => m.id === msg.id ? { ...m, status: "sent", isQueued: false, failed: false, ...(blobLike ? { content: mu || String(fc) } : {}) } : m));
    } catch {
      setMessages((p) => p.map((m) => m.id === msg.id ? { ...m, failed: true, isQueued: false } : m));
    }
  }, [isConnected, chat.id, realChatId, currentUser?.id]);

  sendRef.current = sendToServer;

  const processQueue = useCallback(async () => {
    const q = getQ();
    if (!q.length) return;
    localStorage.removeItem(`queue_${chat.id}`);
    for (const m of q) { try { await sendRef.current(m, true); } catch {} }
  }, [chat.id]);

  const loadMore = useCallback(async () => {
    if (!hasMore || !realChatId) return;
    const l = listRef.current;
    const ph = l?._outerRef?.scrollHeight || 0;
    const po = l?.state?.scrollOffset || 0;
    const oldestMsg = messages.find(m => !m._type);
    const beforeTimestamp = oldestMsg?.timestamp || new Date().toISOString();

    try {
      const data = await api.get(`/api/chats/${realChatId}/messages?before=${encodeURIComponent(beforeTimestamp)}&limit=50`);
      const olderMessages = Array.isArray(data.data) ? data.data : Array.isArray(data.messages) ? data.messages : [];

      if (olderMessages.length === 0) { setHasMore(false); return; }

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

      const existingIds = new Set(messages.map(m => m.id));
      const newMessages = processed.filter(m => !existingIds.has(m.id));

      if (newMessages.length < 50) setHasMore(false);
      setMessages((p) => [...newMessages, ...p]);

      requestAnimationFrame(() => {
        if (l?._outerRef) {
          const newHeight = l._outerRef.scrollHeight;
          l.scrollTo(po + (newHeight - ph));
        }
      });
    } catch (err) {
      console.error("Failed to load older messages:", err);
    }
  }, [hasMore, realChatId, messages, currentUser?.id]);

  // ═══════════════════════════════════════════
  // SEND MESSAGE
  // ═══════════════════════════════════════════
  const sendMessage = useCallback(async (overrideText) => {
    const text = (overrideText ?? newMsg).trim();
    if (!text || sendingMessage) return;
    if (restrictions.isBanned || restrictions.suspendedUntil) {
      setToastMsg("You cannot send messages");
      return;
    }

    setSendingMessage(true);
    const msgId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const msg = {
      id: msgId,
      content: text,
      timestamp: new Date().toISOString(),
      fromSelf: true,
      type: "text",
      status: "sending",
      reactions: {},
      media_url: null,
      replyTo: replyingTo ? { content: replyingTo.content, fromSelf: replyingTo.fromSelf, id: replyingTo.id } : null,
      poll: null,
      isPinned: false,
      sender: currentUser,
    };

    setMessages(prev => [...prev, msg]);
    setNewMsg("");
    setReplyingTo(null);
    setEditingMsg(null);
    emitTypingStop();
    if (typeTimeoutRef.current) clearTimeout(typeTimeoutRef.current);

    try {
      await sendToServer(msg);
    } catch {}

    setSendingMessage(false);

    requestAnimationFrame(() => {
      if (listRef.current && processedMessages.length > 0) {
        listRef.current.scrollToItem(processedMessages.length - 1, "end");
      }
    });
  }, [newMsg, sendingMessage, restrictions, replyingTo, currentUser, processedMessages.length, emitTypingStop, sendToServer]);

  // ═══════════════════════════════════════════
  // SEND MEDIA
  // ═══════════════════════════════════════════
  const sendMedia = useCallback(async (file, type) => {
    if (!file || sendingMessage) return;
    if (restrictions.isBanned || restrictions.suspendedUntil) {
      setToastMsg("You cannot send messages");
      return;
    }

    setSendingMessage(true);
    const msgId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const preview = URL.createObjectURL(file);
    const msg = {
      id: msgId,
      content: preview,
      timestamp: new Date().toISOString(),
      fromSelf: true,
      type,
      status: "sending",
      reactions: {},
      media_url: null,
      replyTo: replyingTo ? { content: replyingTo.content, fromSelf: replyingTo.fromSelf, id: replyingTo.id } : null,
      poll: null,
      isPinned: false,
      sender: currentUser,
    };

    setMessages(prev => [...prev, msg]);
    setReplyingTo(null);

    try {
      await sendToServer(msg);
    } catch {}

    setSendingMessage(false);

    requestAnimationFrame(() => {
      if (listRef.current && processedMessages.length > 0) {
        listRef.current.scrollToItem(processedMessages.length - 1, "end");
      }
    });
  }, [sendingMessage, restrictions, replyingTo, currentUser, processedMessages.length, sendToServer]);

  // ═══════════════════════════════════════════
  // SEND POLL
  // ═══════════════════════════════════════════
  const sendPoll = useCallback(async (pollData) => {
    if (sendingMessage) return;
    setSendingMessage(true);
    const msgId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const msg = {
      id: msgId,
      content: JSON.stringify(pollData),
      timestamp: new Date().toISOString(),
      fromSelf: true,
      type: "poll",
      status: "sending",
      reactions: {},
      media_url: null,
      replyTo: null,
      poll: pollData,
      isPinned: false,
      sender: currentUser,
    };

    setMessages(prev => [...prev, msg]);

    try {
      await sendToServer(msg);
    } catch {}

    setSendingMessage(false);
  }, [sendingMessage, currentUser, sendToServer]);

  // ═══════════════════════════════════════════
  // VOICE RECORDING
  // ═══════════════════════════════════════════
  const startAudioRec = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm" });
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: rec.mimeType });
        if (blob.size < 100) return;
        await sendMedia(blob, "voice");
      };
      rec.start(200);
      audioRecRef.current = rec;
      audioStartRef.current = Date.now();
      setRecAud(true);
      setAudDur(0);
      audioIntRef.current = setInterval(() => setAudDur(Math.floor((Date.now() - audioStartRef.current) / 1000)), 1000);
    } catch {
      setToastMsg("Microphone access denied");
    }
  }, [sendMedia]);

  const stopAudioRec = useCallback(() => {
    if (audioRecRef.current && audioRecRef.current.state !== "inactive") {
      audioRecRef.current.stop();
    }
    if (audioIntRef.current) clearInterval(audioIntRef.current);
    setRecAud(false);
  }, []);

  // ═══════════════════════════════════════════
  // VIDEO RECORDING
  // ═══════════════════════════════════════════
  const startVideoRec = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
        const blob = new Blob(audioChunksRef.current, { type: rec.mimeType });
        if (blob.size < 1000) return;
        await sendMedia(blob, "video");
      };
      rec.start(200);
      mediaRecRef.current = rec;
      audioStartRef.current = Date.now();
      setRecVid(true);
      setRecDur(0);
      audioIntRef.current = setInterval(() => setRecDur(Math.floor((Date.now() - audioStartRef.current) / 1000)), 1000);
    } catch {
      setToastMsg("Camera access denied");
    }
  }, [sendMedia]);

  const stopVideoRec = useCallback(() => {
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      mediaRecRef.current.stop();
    }
    if (audioIntRef.current) clearInterval(audioIntRef.current);
    setRecVid(false);
  }, []);

  // ═══════════════════════════════════════════
  // CONTEXT MENU / ACTIONS
  // ═══════════════════════════════════════════
  const openCtx = useCallback((e, msgId) => {
    const x = Math.min(e.clientX || 0, window.innerWidth - 200);
    const y = Math.min(e.clientY || 0, window.innerHeight - 300);
    setCtxMenu({ v: true, id: msgId, x, y });
  }, []);

  const closeCtx = useCallback(() => setCtxMenu({ v: false, id: "", x: 0, y: 0 }), []);

  const handleReact = useCallback((emoji) => {
    if (!ctxMenu.id || !socketRef.current?.connected) return;
    socketRef.current.emit("add-reaction", { chatId: realChatId, messageId: ctxMenu.id, emoji });
    closeCtx();
  }, [ctxMenu.id, realChatId, closeCtx]);

  const handleDelete = useCallback(() => {
    const msg = messages.find(m => m.id === ctxMenu.id);
    if (!msg || !msg.fromSelf) return;
    if (socketRef.current?.connected) {
      socketRef.current.emit("delete-message", { chatId: realChatId, messageId: ctxMenu.id });
    }
    setMessages(prev => prev.map(m => m.id === ctxMenu.id ? { ...m, content: "Message deleted", type: "text", media_url: null } : m));
    closeCtx();
  }, [ctxMenu.id, messages, realChatId, closeCtx]);

  const handleEdit = useCallback(() => {
    const msg = messages.find(m => m.id === ctxMenu.id);
    if (!msg || !msg.fromSelf || msg.type !== "text") return;
    setEditingMsg(msg);
    setNewMsg(msg.content);
    inputRef.current?.focus();
    closeCtx();
  }, [ctxMenu.id, messages, closeCtx]);

  const handleEditSubmit = useCallback(() => {
    if (!editingMsg || !newMsg.trim()) return;
    const newContent = newMsg.trim();
    setMessages(prev => prev.map(m => m.id === editingMsg.id ? { ...m, content: newContent } : m));
    if (socketRef.current?.connected) {
      socketRef.current.emit("edit-message", { chatId: realChatId, messageId: editingMsg.id, content: newContent });
    }
    setEditingMsg(null);
    setNewMsg("");
  }, [editingMsg, newMsg, realChatId]);

  const handleReply = useCallback(() => {
    const msg = messages.find(m => m.id === ctxMenu.id);
    if (!msg) return;
    setReplyingTo({ content: msg.content, fromSelf: msg.fromSelf, id: msg.id, type: msg.type });
    inputRef.current?.focus();
    closeCtx();
  }, [ctxMenu.id, messages, closeCtx]);

  const handlePin = useCallback(() => {
    setMessages(prev => prev.map(m => m.id === ctxMenu.id ? { ...m, isPinned: !m.isPinned } : m));
    closeCtx();
  }, [ctxMenu.id, closeCtx]);

  const handleForward = useCallback(() => {
    const msg = messages.find(m => m.id === ctxMenu.id);
    if (!msg) return;
    setMsgToForward(msg);
    setShowForward(true);
    closeCtx();
  }, [ctxMenu.id, messages, closeCtx]);

  const handleForwardSend = useCallback(async (chatIds) => {
    if (!msgToForward) return;
    for (const cid of chatIds) {
      try {
        await api.post(`/api/chats/${cid}/messages`, {
          content: msgToForward.content,
          type: msgToForward.type,
          media_url: msgToForward.media_url,
          sender_id: currentUser?.id,
        });
      } catch {}
    }
    setShowForward(false);
    setMsgToForward(null);
    setToastMsg(`Forwarded to ${chatIds.length} chat${chatIds.length !== 1 ? "s" : ""}`);
  }, [msgToForward, currentUser?.id]);

  const handleVote = useCallback((msgId, optIdx) => {
    if (!socketRef.current?.connected) return;
    socketRef.current.emit("vote-poll", { chatId: realChatId, messageId: msgId, optionIndex: optIdx });
  }, [realChatId]);

  // ═══════════════════════════════════════════
  // ATTACHMENT HANDLING
  // ═══════════════════════════════════════════
  const handleAttachmentSelect = useCallback((type) => {
    if (type === "photo") {
      fileInputRef.current?.click();
    } else if (type === "camera") {
      camInputRef.current?.click();
    } else if (type === "gif") {
      setShowGif(true);
    } else if (type === "poll") {
      setShowPoll(true);
    }
  }, []);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      sendMedia(file, "image");
    } else if (file.type.startsWith("video/")) {
      sendMedia(file, "video");
    } else {
      setToastMsg("Unsupported file type");
    }
    e.target.value = "";
  }, [sendMedia]);

  const handleGifSelect = useCallback((gifUrl) => {
    const msgId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const msg = {
      id: msgId,
      content: gifUrl,
      timestamp: new Date().toISOString(),
      fromSelf: true,
      type: "gif",
      status: "sending",
      reactions: {},
      media_url: gifUrl,
      replyTo: null,
      poll: null,
      isPinned: false,
      sender: currentUser,
    };
    setMessages(prev => [...prev, msg]);
    sendToServer(msg);
    setShowGif(false);
  }, [currentUser, sendToServer]);

  // ═══════════════════════════════════════════
  // CALL HANDLING
  // ═══════════════════════════════════════════
  const startCall = useCallback((type) => {
    setActiveCall({ type, status: "ringing" });
  }, []);

  const endCall = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setActiveCall(null);
  }, []);

  // ═══════════════════════════════════════════
  // FORMAT HELPERS
  // ═══════════════════════════════════════════
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // ═══════════════════════════════════════════
  // SCROLL TO BOTTOM ON NEW MESSAGE
  // ═══════════════════════════════════════════
  const prevMsgCount = useRef(0);
  useEffect(() => {
    if (messages.length > prevMsgCount.current && listRef.current && processedMessages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg?.fromSelf || document.hasFocus()) {
        requestAnimationFrame(() => {
          listRef.current?.scrollToItem(processedMessages.length - 1, "end");
        });
      }
    }
    prevMsgCount.current = messages.length;
  }, [messages.length, processedMessages.length]);

  // ═══════════════════════════════════════════
  // ROW DATA FOR VIRTUAL LIST
  // ═══════════════════════════════════════════
  const row_data = useMemo(() => ({
    messages: processedMessages,
    setRowH,
    openCtx,
    isGroup: chat.type === "group",
    chatName: chat.name,
    chatAvatar: chat.avatar,
    currentUser,
    handleVote,
  }), [processedMessages, setRowH, openCtx, chat.type, chat.name, chat.avatar, currentUser, handleVote]);

  // ═══════════════════════════════════════════
  // KEY PRESS
  // ═══════════════════════════════════════════
  const handleKeyDown = useCallback((e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (editingMsg) {
        handleEditSubmit();
      } else {
        sendMessage();
      }
    }
    if (e.key === "Escape") {
      if (editingMsg) { setEditingMsg(null); setNewMsg(""); }
      if (replyingTo) setReplyingTo(null);
      if (showEmoji) setShowEmoji(false);
      if (showAttach) setShowAttach(false);
      if (searchMode) setSearchMode(false);
    }
  }, [editingMsg, handleEditSubmit, sendMessage, replyingTo, showEmoji, showAttach, searchMode]);

  // ═══════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════
  const ctxMsg = ctxMenu.v ? messages.find(m => m.id === ctxMenu.id) : null;

  return (
    <div className="flex flex-col h-full relative" style={{ background: T.bgDarkest }} onClick={closeCtx}>

      {/* ── HEADER ── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0" style={{ background: T.bgDark, borderColor: T.border }}>
        {onBack && (
          <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-white/5 transition" style={{ color: T.textSecondary }}>
            <ChevronLeft size={22} />
          </button>
        )}
        <div className="w-10 h-10 rounded-full overflow-hidden shrink-0" style={{ background: T.bgCard }}>
          <img src={chat.avatar} className="w-full h-full object-cover" alt="" onError={(e) => { e.target.style.display = "none"; }} />
        </div>
        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setShowSettings(true)}>
          <p className="text-[15px] font-semibold truncate" style={{ color: T.textPrimary }}>{chat.name}</p>
          <div className="flex items-center gap-1.5">
            <span className="w-[6px] h-[6px] rounded-full shrink-0" style={{ background: isConnected ? T.green : T.red }} />
            <p className="text-[11px]" style={{ color: T.textMuted }}>
              {isTyping ? "typing..." : isConnected ? "Online" : "Connecting..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setSearchMode(true)} className="p-2 rounded-lg hover:bg-white/5 transition" style={{ color: T.textSecondary }}>
            <Search size={18} />
          </button>
          <button onClick={() => startCall("audio")} className="p-2 rounded-lg hover:bg-white/5 transition" style={{ color: T.textSecondary }}>
            <Phone size={18} />
          </button>
          <button onClick={() => startCall("video")} className="p-2 rounded-lg hover:bg-white/5 transition" style={{ color: T.textSecondary }}>
            <Video size={18} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); }} className="p-2 rounded-lg hover:bg-white/5 transition" style={{ color: T.textSecondary }}>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* ── SEARCH BAR ── */}
      {searchMode && (
        <InChatSearch
          query={searchQuery}
          onChange={setSearchQuery}
          resultCount={searchMatches.length}
          resultIndex={searchIdx}
          onPrev={() => setSearchIdx(p => Math.max(0, p - 1))}
          onNext={() => setSearchIdx(p => Math.min(searchMatches.length - 1, p + 1))}
          onClose={() => { setSearchMode(false); setSearchQuery(""); setSearchIdx(0); }}
        />
      )}

      {/* ── MESSAGE LIST ── */}
      <div ref={containerRef} className="flex-1 min-h-0 relative overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <Loader size={28} className="animate-spin" style={{ color: T.accentMid }} />
              <p className="text-sm" style={{ color: T.textMuted }}>Loading messages...</p>
            </div>
          </div>
        ) : !isConnected && messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
            <WifiOff size={40} style={{ color: T.textDim }} />
            <p className="text-sm font-medium" style={{ color: T.textSecondary }}>No connection</p>
            <p className="text-[12px]" style={{ color: T.textMuted }}>Check your internet and try again</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
            <MessageSquare size={40} style={{ color: T.textDim }} />
            <p className="text-sm font-medium" style={{ color: T.textSecondary }}>No messages yet</p>
            <p className="text-[12px]" style={{ color: T.textMuted }}>Send a message to start the conversation</p>
          </div>
        ) : VariableSizeList ? (
          <VariableSizeList
            ref={listRef}
            height={listHeight}
            width="100%"
            itemCount={processedMessages.length}
            itemSize={getRowSize}
            itemData={row_data}
            onScroll={handleScroll}
            overscanCount={5}
            className="scrollbar-thin"
            style={{ overflowX: "hidden" }}
          >
            {ChatRow}
          </VariableSizeList>
        ) : (
          <div className="overflow-y-auto h-full px-4 py-2 space-y-1">
            {processedMessages.map((msg, i) => {
              if (msg._type === "date-separator") return <DateSeparator key={msg.id} label={msg._label} />;
              if (msg._type === "unread-divider") return <UnreadBanner key={msg.id} count={msg._count} />;
              return (
                <div key={msg.id} className={msg.fromSelf ? "flex justify-end" : ""}>
                  <MessageBubble msg={msg} chatName={chat.name} currentUser={currentUser} isGroup={chat.type === "group"} onVote={handleVote} />
                </div>
              );
            })}
          </div>
        )}

        {/* Jump to unread FAB */}
        {showJump && (
          <button
            onClick={jumpToUnread}
            className="absolute bottom-4 right-4 z-30 flex items-center gap-2 px-4 py-2.5 rounded-full text-[12px] font-bold text-white shadow-lg transition hover:brightness-110 active:scale-95 animate-fade-in"
            style={{ background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`, boxShadow: `0 4px 20px ${T.accentGlow}` }}
          >
            <ArrowDown size={14} /> Jump to new
          </button>
        )}

        {/* Suspension banner */}
        <SuspensionBanner restrictions={restrictions} onDismiss={() => {}} />
      </div>

      {/* ── TYPING INDICATOR ── */}
      {isTyping && <TypingIndicator name={chat.name} />}

      {/* ── REPLY BAR ── */}
      {replyingTo && (
        <div className="flex items-center gap-3 px-4 py-2 border-t shrink-0" style={{ background: T.bgDark, borderColor: T.border }}>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold" style={{ color: T.accentMid }}>Replying to {replyingTo.fromSelf ? "yourself" : chat.name}</p>
            <p className="text-[12px] truncate" style={{ color: T.textMuted }}>{typeof replyingTo.content === "string" ? replyingTo.content : "Media"}</p>
          </div>
          <button onClick={() => setReplyingTo(null)} className="p-1 rounded hover:bg-white/5" style={{ color: T.textDim }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── EDITING BAR ── */}
      {editingMsg && (
        <div className="flex items-center gap-3 px-4 py-2 border-t shrink-0" style={{ background: T.bgDark, borderColor: `${T.accentMid}40` }}>
          <Edit2 size={14} style={{ color: T.accentMid }} />
          <p className="text-[11px] font-semibold" style={{ color: T.accentMid }}>Editing message</p>
          <div className="flex-1" />
          <button onClick={() => { setEditingMsg(null); setNewMsg(""); }} className="p-1 rounded hover:bg-white/5" style={{ color: T.textDim }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── RECORDING INDICATOR ── */}
      {recAud && (
        <div className="flex items-center gap-3 px-4 py-2.5 border-t shrink-0" style={{ background: `${T.red}15`, borderColor: `${T.red}30` }}>
          <span className="w-3 h-3 rounded-full animate-pulse" style={{ background: T.red }} />
          <span className="text-[13px] font-bold tabular-nums" style={{ color: T.red }}>{fmtTime(audDur)}</span>
          <span className="text-[11px]" style={{ color: T.textMuted }}>Recording...</span>
          <div className="flex-1" />
          <button onClick={stopAudioRec} className="p-2 rounded-full hover:bg-white/10 transition" style={{ background: T.red, color: "white" }}>
            <StopCircle size={18} />
          </button>
        </div>
      )}

      {/* ── INPUT BAR ── */}
      {!recAud && !recVid && (
        <div className="flex items-end gap-2 px-3 py-2.5 border-t shrink-0" style={{ background: T.bgDark, borderColor: T.border }}>
          <button onClick={(e) => { e.stopPropagation(); setShowAttach(v => !v); }} className="p-2 rounded-lg hover:bg-white/5 transition shrink-0" style={{ color: T.textSecondary }}>
            <Plus size={20} />
          </button>
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={newMsg}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Message..."
              rows={1}
              className="w-full rounded-2xl px-4 py-2.5 text-sm outline-none transition resize-none max-h-[120px]"
              style={{
                background: T.bgInput,
                color: T.textPrimary,
                border: `1px solid ${T.border}`,
                lineHeight: "1.4",
              }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
              onInput={(e) => {
                e.target.style.height = "auto";
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
              }}
            />
          </div>
          <button onClick={(e) => { e.stopPropagation(); setShowEmoji(v => !v); }} className="p-2 rounded-lg hover:bg-white/5 transition shrink-0" style={{ color: T.textSecondary }}>
            <Smile size={20} />
          </button>
          {(newMsg.trim() || sendingMessage) ? (
            <button
              onClick={() => sendMessage()}
              disabled={sendingMessage}
              className="p-2.5 rounded-xl shrink-0 transition active:scale-90 disabled:opacity-40"
              style={{ background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`, color: "white", boxShadow: `0 2px 12px ${T.accentGlow}` }}
            >
              {sendingMessage ? <Loader size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          ) : (
            <button onClick={startAudioRec} className="p-2 rounded-lg hover:bg-white/5 transition shrink-0" style={{ color: T.textSecondary }}>
              <Mic size={20} />
            </button>
          )}
        </div>
      )}

      {/* ── VIDEO RECORDING OVERLAY ── */}
      {recVid && (
        <div className="absolute inset-0 z-50 flex flex-col" style={{ background: "#000" }}>
          <video ref={videoRef} autoPlay muted playsInline className="flex-1 object-cover" />
          <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: `${T.red}cc` }}>
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
            <span className="text-[13px] font-bold text-white tabular-nums">{fmtTime(recDur)}</span>
          </div>
          <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6">
            <button onClick={stopVideoRec} className="w-16 h-16 rounded-full flex items-center justify-center transition active:scale-90" style={{ background: T.red, boxShadow: `0 0 30px ${T.red}60` }}>
              <StopCircle size={28} color="white" />
            </button>
          </div>
        </div>
      )}

      {/* ── EMOJI PICKER ── */}
      {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMsg(p => p + e)} onClose={() => setShowEmoji(false)} />}

      {/* ── ATTACHMENT MENU ── */}
      {showAttach && <AttachmentMenu onSelect={handleAttachmentSelect} onClose={() => setShowAttach(false)} />}

      {/* ── GIF PICKER ── */}
      {showGif && <GifPicker onSelect={handleGifSelect} onClose={() => setShowGif(false)} />}

      {/* ── POLL CREATOR ── */}
      {showPoll && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }} onClick={() => setShowPoll(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <PollCreator onSend={sendPoll} onClose={() => setShowPoll(false)} />
          </div>
        </div>
      )}

      {/* ── FORWARD MODAL ── */}
      {showForward && (
        <ForwardModal
          onClose={() => { setShowForward(false); setMsgToForward(null); }}
          contacts={contacts}
          onForward={handleForwardSend}
        />
      )}

      {/* ── SETTINGS MODAL ── */}
      {showSettings && <ChatSettingsModal chat={chat} onClose={() => setShowSettings(false)} />}

      {/* ── CALL MODAL ── */}
      {activeCall && <CallModal call={activeCall} onEnd={endCall} chatName={chat.name} chatAvatar={chat.avatar} />}

      {/* ── MEDIA PREVIEW ── */}
      {previewMedia && <MediaPreview media={previewMedia} onClose={() => setPreviewMedia(null)} />}

      {/* ── PHOTO EDITOR ── */}
      {editingPhoto && <PhotoEditor photo={editingPhoto} onClose={() => setEditingPhoto(null)} onSend={(blob) => { sendMedia(blob, "image"); setEditingPhoto(null); }} />}

      {/* ── CONTEXT MENU ── */}
      {ctxMenu.v && ctxMsg && (
        <MessageActionPopup
          message={ctxMsg}
          isGroup={chat.type === "group"}
          position={{ x: ctxMenu.x, y: ctxMenu.y }}
          onClose={closeCtx}
          onReact={handleReact}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onForward={handleForward}
          onPin={handlePin}
          onReply={handleReply}
        />
      )}

      {/* ── TOAST ── */}
      {toastMsg && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[200] px-4 py-2.5 rounded-xl text-[13px] font-medium shadow-lg animate-fade-in"
          style={{ background: T.bgCard, color: T.textPrimary, border: `1px solid ${T.border}` }}>
          {toastMsg}
        </div>
      )}

      {/* ── HIDDEN FILE INPUTS ── */}
      <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
      <input ref={camInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
    </div>
  );
};

export default ChatModule;
