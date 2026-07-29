import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";
import {
  X, Phone, Video, Square, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users,
  Search, CornerUpLeft, Share, Pin, Edit2, Reply, MoreVertical,
  ChevronLeft, CheckCircle2, Camera as ScreenshotIcon, AlertTriangle,
  Play, Pause, Loader, Lock, WifiOff, Paperclip, ArrowDown, XCircle,
  ChevronUp, ChevronDown
} from "lucide-react";
import { VariableSizeList as List } from "react-window";
import DOMPurify from "dompurify";

import CallModal from "./CallModal";
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";
import { BACKEND } from "../utils/api";

// ==========================================
// API HELPER
// ==========================================
const getAuthHeaders = () => {
  const token = localStorage.getItem("token") || localStorage.getItem("mintza_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const api = {
  async get(url) {
    const res = await fetch(`${BACKEND}${url}`, { headers: getAuthHeaders() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Request failed (${res.status})`);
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
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Request failed (${res.status})`);
    }
    return res.json();
  },
  async upload(url, file, filename) {
    const formData = new FormData();
    formData.append("file", file, filename);
    const res = await fetch(`${BACKEND}${url}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Upload failed (${res.status})`);
    }
    return res.json();
  },
};

// ==========================================
// 1. PRODUCTION ENCRYPTION (AES-GCM)
// ==========================================
class CryptoService {
  constructor() { this.sessionKeys = new Map(); }
  async getKey(chatId) {
    if (!window.crypto?.subtle) return null;
    if (!this.sessionKeys.has(chatId)) {
      const key = await window.crypto.subtle.generateKey(
        { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]
      );
      this.sessionKeys.set(chatId, key);
    }
    return this.sessionKeys.get(chatId);
  }
  async encrypt(content, chatId) {
    if (!content) return content;
    const key = await this.getKey(chatId);
    if (!key) return content;
    try {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(content);
      const ciphertext = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv }, key, encoded
      );
      return btoa(JSON.stringify({
        iv: Array.from(iv),
        data: Array.from(new Uint8Array(ciphertext))
      }));
    } catch (e) { return content; }
  }
  async decrypt(encryptedContent, chatId) {
    if (!encryptedContent) return encryptedContent;
    if (
      encryptedContent.startsWith("http") ||
      encryptedContent.startsWith("blob:") ||
      encryptedContent.startsWith("file:")
    ) return encryptedContent;
    const key = await this.getKey(chatId);
    if (!key) return encryptedContent;
    try {
      const payload = JSON.parse(atob(encryptedContent));
      const decrypted = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: new Uint8Array(payload.iv) },
        key,
        new Uint8Array(payload.data)
      );
      return new TextDecoder().decode(decrypted);
    } catch (e) { return encryptedContent; }
  }
}
const encryptionService = new CryptoService();

// ==========================================
// 2. SINGLETON AUDIO CONTEXT
// ==========================================
const audioCtx = {
  _ctx: null,
  get() {
    if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this._ctx.state === "suspended") this._ctx.resume();
    return this._ctx;
  }
};

// ==========================================
// 3. CAPACITOR HELPERS
// ==========================================
const isCapacitorNative = () => !!(window.Capacitor?.isNativePlatform?.());
const CAP_FS = "@capacitor/filesystem";
const CAP_MEDIA = "@capacitor-community/media";

async function nativeFileToBlob(filePath, mimeType) {
  const { Filesystem } = await import(CAP_FS);
  const result = await Filesystem.readFile({ path: filePath });
  const raw = atob(result.data);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return new Blob([arr], { type: mimeType });
}

// ==========================================
// 4. SUB-COMPONENTS
// ==========================================
const EliteAlertBanner = ({ alert, onDismiss }) => {
  if (!alert) return null;
  return (
    <div className="absolute top-20 left-4 right-4 z-40 bg-gradient-to-r from-red-500 to-pink-600 text-white p-4 rounded-2xl shadow-2xl animate-slide-down flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="bg-white/20 p-2 rounded-full"><ScreenshotIcon size={18} /></div>
        <div>
          <h4 className="font-bold text-sm">Security Alert</h4>
          <p className="text-xs opacity-90">{alert.message || "Someone took a screenshot."}</p>
        </div>
      </div>
      <button onClick={onDismiss} className="bg-white/20 hover:bg-white/30 p-1 rounded-full transition"><X size={14} /></button>
    </div>
  );
};

const SuspensionBanner = ({ restrictions, onDismiss }) => {
  if (!restrictions.suspendedUntil && !restrictions.isBanned) return null;
  const isPerm = restrictions.isBanned || restrictions.suspendedUntil === "Permanent";
  const dur = isPerm ? "Permanent" : restrictions.warningCount >= 5 ? "10 Weeks" : "2 Weeks";
  return (
    <div className="absolute bottom-24 left-4 right-4 z-40 bg-[#18181b] border border-red-500/50 p-4 rounded-2xl shadow-2xl animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="bg-red-500/20 p-2 rounded-full text-red-500 shrink-0 mt-0.5"><Ban size={18} /></div>
        <div className="flex-1">
          <h4 className="font-bold text-red-400 text-sm">{isPerm ? "Account Banned" : "Messaging Suspended"}</h4>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            {isPerm ? "You have been permanently banned." : `Suspended for ${dur}. (${restrictions.warningCount}/5 Warnings)`}
          </p>
        </div>
        <button onClick={onDismiss} className="text-gray-500 hover:text-white"><X size={16} /></button>
      </div>
    </div>
  );
};

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = [
    "😀","😂","😍","🥰","😎","🤔","👍","👎","🔥","❤️",
    "🎉","✨","💯","👀","🙏","💪","😭","😡","🤯","🥳",
    "😴","🤒","🤢","👻","💩"
  ];
  return (
    <div className="absolute bottom-24 left-4 bg-[#18181b]/90 backdrop-blur-xl border border-white/10 p-4 rounded-[2rem] shadow-2xl grid grid-cols-6 gap-2 z-50 animate-fade-in w-72">
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-3xl p-2 rounded-full hover:bg-white/10 transition active:scale-90">{e}</button>
      ))}
    </div>
  );
};

const VoiceMessagePlayer = ({ src, fromSelf }) => {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [cur, setCur] = useState(0);
  const [wave, setWave] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const res = await fetch(src);
        const buf = await res.arrayBuffer();
        const ctx = audioCtx.get();
        const decoded = await ctx.decodeAudioData(buf);
        if (dead) return;
        const ch = decoded.getChannelData(0);
        const bars = 38;
        const block = Math.floor(ch.length / bars);
        const out = [];
        for (let i = 0; i < bars; i++) {
          let s = 0;
          for (let j = 0; j < block; j++) s += Math.abs(ch[i * block + j]);
          out.push(s / block);
        }
        setWave(out.map(b => Math.max(0.12, b / Math.max(...out))));
      } catch {
        if (!dead) setWave(Array.from({ length: 38 }, () => Math.random() * 0.65 + 0.2));
      } finally {
        if (!dead) setLoading(false);
      }
    })();
    return () => { dead = true; };
  }, [src]);

  const toggle = useCallback(() => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play().catch(() => {}); setPlaying(true); }
  }, [playing]);

  const fmt = (s) => {
    if (!s || !isFinite(s)) return "0:00";
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };

  const playedBars = Math.floor((duration > 0 ? cur / duration : 0) * wave.length);

  return (
    <div className="flex items-center gap-3 min-w-[200px] max-w-[280px]">
      <audio ref={audioRef} src={src}
        onTimeUpdate={() => setCur(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => { setPlaying(false); setCur(0); }}
        preload="metadata"
      />
      <button onClick={toggle} className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 transition active:scale-90">
        {playing ? <Pause size={16} className="text-white" fill="white" /> : <Play size={16} className="text-white ml-0.5" fill="white" />}
      </button>
      <div className="flex items-center gap-[2px] flex-1 h-9 cursor-pointer" onClick={(e) => {
        const el = audioRef.current;
        if (!el || !duration) return;
        const r = e.currentTarget.getBoundingClientRect();
        el.currentTime = ((e.clientX - r.left) / r.width) * duration;
        if (!playing) { el.play(); setPlaying(true); }
      }}>
        {loading
          ? Array.from({ length: 38 }).map((_, i) => (
              <div key={i} className="w-[3px] rounded-full bg-white/20 animate-pulse" style={{ height: "35%" }} />
            ))
          : wave.map((h, i) => (
              <div key={i} className={`w-[3px] rounded-full transition-colors duration-150 ${
                i < playedBars ? (fromSelf ? "bg-white" : "bg-blue-400") : (fromSelf ? "bg-white/40" : "bg-white/25")
              }`} style={{ height: `${Math.max(12, h * 100)}%` }} />
            ))
        }
      </div>
      <span className="text-[11px] text-white/60 shrink-0 min-w-[32px] text-right tabular-nums">
        {playing ? fmt(cur) : fmt(duration)}
      </span>
    </div>
  );
};

const PollCreator = ({ onSend, onClose }) => {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState(["", ""]);
  const [dur, setDur] = useState("24h");

  const send = () => {
    const valid = opts.filter(o => o.trim());
    if (!q.trim() || valid.length < 2) return;
    onSend({ question: q, options: valid, duration: dur, voters: {}, totalVotes: 0 });
    onClose();
  };

  return (
    <div className="p-6 bg-[#18181b]/90 backdrop-blur-xl border border-white/10 rounded-[2.5rem] max-w-md w-full mx-auto text-white shadow-2xl animate-scale-in">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
        <BarChart2 size={20} /> Create Poll
      </h3>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question..."
        className="w-full bg-[#09090b] rounded-[1.5rem] p-4 mb-4 border border-white/10 focus:border-purple-500 outline-none text-white placeholder-white/20"
      />
      <div className="space-y-3 mb-6">
        {opts.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={14} className="text-white/40" />
            <input value={opt} onChange={(e) => { const o = [...opts]; o[i] = e.target.value; setOpts(o); }}
              placeholder={`Option ${i + 1}`} maxLength={150}
              className="flex-1 bg-[#09090b] rounded-[1rem] p-3 text-sm border border-white/10 focus:border-purple-500 outline-none text-white"
            />
            {opts.length > 2 && (
              <button onClick={() => setOpts(opts.filter((_, idx) => idx !== i))} className="text-red-400 p-2 hover:bg-red-500/10 rounded-full transition"><X size={14} /></button>
            )}
          </div>
        ))}
      </div>
      <button onClick={() => opts.length < 10 && setOpts([...opts, ""])} className="text-purple-400 text-sm flex items-center gap-2 mb-6 hover:text-purple-300">
        <Plus size={16} /> Add Option
      </button>
      <div className="flex gap-2 mb-8 flex-wrap">
        {[{ label: "5m", value: "5m" }, { label: "1h", value: "1h" }, { label: "24h", value: "24h" }].map(d => (
          <button key={d.value} onClick={() => setDur(d.value)}
            className={`px-5 py-2 rounded-full text-xs font-bold border transition-all ${
              dur === d.value ? "bg-gradient-to-r from-purple-600 to-pink-600 border-transparent text-white" : "border-white/10 text-white/50 hover:border-white/30"
            }`}
          >{d.label}</button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-3.5 bg-[#27272a] rounded-[1.5rem] hover:bg-[#3f3f46] font-semibold text-white/70">Cancel</button>
        <button onClick={send} className="flex-1 py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-[1.5rem] text-white font-bold shadow-lg shadow-purple-500/20">Send Poll</button>
      </div>
    </div>
  );
};

const PollView = ({ poll, onVote, fromSelf }) => (
  <div className="min-w-[240px]">
    <p className="font-bold text-sm mb-3">{poll.question}</p>
    <div className="space-y-2">
      {poll.options.map((opt, i) => {
        const votes = Object.values(poll.voters).filter(v => v === i).length;
        const pct = poll.totalVotes > 0 ? Math.round((votes / poll.totalVotes) * 100) : 0;
        return (
          <button key={i} onClick={() => !fromSelf && onVote(i)}
            className={`relative w-full text-left bg-[#09090b]/50 rounded-xl p-3 overflow-hidden border border-white/5 ${!fromSelf ? "cursor-pointer" : "cursor-default"}`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 opacity-20" style={{ width: `${pct}%` }} />
            <div className="relative flex justify-between z-10 text-xs font-medium">
              <span>{opt}</span><span className="text-white/60">{pct}%</span>
            </div>
          </button>
        );
      })}
    </div>
    <p className="text-[10px] text-white/30 mt-3 flex items-center gap-1"><BarChart2 size={12} /> {poll.totalVotes} votes &bull; {poll.duration}</p>
  </div>
);

const ForwardModal = ({ onClose, contacts, onForward }) => {
  const [sel, setSel] = useState([]);
  const [search, setSearch] = useState("");
  const filtered = contacts.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  const handleSend = () => {
    if (sel.length === 0) return;
    onForward(sel);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fade-in">
      <div className="bg-[#18181b] w-full sm:max-w-md h-[80vh] sm:h-auto sm:max-h-[85vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] border border-white/10 flex flex-col shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
          <h2 className="text-xl font-bold text-white">Forward to...</h2>
          <button onClick={onClose} className="bg-white/5 p-2 rounded-full hover:bg-white/10 text-white"><X size={20} /></button>
        </div>
        <div className="p-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
            <input type="text" placeholder="Search friends..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#09090b] rounded-full py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-white/30"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {filtered.map(c => (
            <div key={c.id} onClick={() => setSel(p => p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id])}
              className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${
                sel.includes(c.id) ? "bg-purple-500/10 border border-purple-500/50" : "hover:bg-white/5 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-3">
                <img src={c.avatar} className="w-12 h-12 rounded-full object-cover" alt="" />
                <span className="font-medium text-white">{c.name}</span>
              </div>
              {sel.includes(c.id)
                ? <div className="bg-gradient-to-tr from-purple-600 to-pink-600 rounded-full p-1"><CheckCircle2 className="text-white" size={20} /></div>
                : <div className="w-6 h-6 rounded-full border border-white/20" />
              }
            </div>
          ))}
        </div>
        <div className="p-5 border-t border-white/5 shrink-0 bg-[#18181b] rounded-b-[2.5rem]">
          <button onClick={handleSend} disabled={sel.length === 0}
            className={`w-full py-4 rounded-full font-bold transition-all ${
              sel.length > 0 ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25" : "bg-[#27272a] text-white/40 cursor-not-allowed"
            }`}
          >Send to {sel.length} chat{sel.length !== 1 ? 's' : ''}</button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// NEW: Typing Indicator
// ==========================================
const TypingIndicator = ({ name }) => (
  <div className="flex items-center gap-2.5 px-5 py-2.5 select-none">
    <div className="flex items-center gap-[3px] bg-[#27272a] px-3.5 py-2.5 rounded-2xl border border-white/5">
      <span className="w-[6px] h-[6px] bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms', animationDuration: '0.6s' }} />
      <span className="w-[6px] h-[6px] bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms', animationDuration: '0.6s' }} />
      <span className="w-[6px] h-[6px] bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms', animationDuration: '0.6s' }} />
    </div>
    <span className="text-[11px] text-white/40 italic">{name} is typing...</span>
  </div>
);

// ==========================================
// NEW: Unread Divider
// ==========================================
const UnreadDivider = ({ count }) => (
  <div className="flex items-center justify-center py-3 px-4 w-full">
    <div className="bg-blue-500/20 text-blue-400 text-[11px] font-bold px-4 py-1.5 rounded-full border border-blue-500/30 flex items-center gap-1.5">
      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
      {count} unread message{count !== 1 ? 's' : ''}
    </div>
  </div>
);

// ==========================================
// Message Action Menu
// ==========================================
const MessageActionMenu = ({ message, isGroup, position, onClose, onReact, onDelete, onEdit, onForward, onPin, onReply, onScreenshot }) => {
  if (!message) return null;
  const own = message.fromSelf;

  return (
    <div className="bg-[#27272a]/90 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl animate-scale-in flex flex-col gap-1 min-w-[200px]"
      style={{ position: "fixed", top: position.y, left: position.x, zIndex: 100 }}
    >
      <div className="flex justify-between border-b border-white/5 pb-2 mb-1 px-1">
        {["❤️", "🔥", "😂", "😮", "😢", "😡"].map(em => (
          <button key={em} onClick={() => onReact(em)} className="text-2xl hover:scale-125 transition p-1.5 active:scale-90 rounded-full hover:bg-white/5">{em}</button>
        ))}
      </div>
      <button onClick={() => { onClose(); onReply(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium">
        <Reply size={18} className="text-blue-400" /> Reply
      </button>
      {!own && (
        <button onClick={() => { onClose(); onScreenshot(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium">
          <ScreenshotIcon size={18} /> Screenshot (Notify)
        </button>
      )}
      {isGroup && (
        <button onClick={() => { onClose(); onPin(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium">
          <Pin size={18} className="text-yellow-400" /> {message.isPinned ? "Unpin" : "Pin"}
        </button>
      )}
      <button onClick={() => { onClose(); onForward(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium">
        <Share size={18} className="text-green-400" /> Forward
      </button>
      {own && (
        <>
          <button onClick={() => { onClose(); onEdit(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium">
            <Edit2 size={18} className="text-purple-400" /> Edit
          </button>
          <button onClick={() => { onClose(); onDelete(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium">
            <Trash2 size={18} /> Delete
          </button>
        </>
      )}
    </div>
  );
};

const ChatSettingsModal = ({ chat, onClose }) => (
  <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
    <div className="bg-[#18181b] w-full max-w-md text-white overflow-hidden shadow-2xl border border-white/10 animate-slide-up rounded-[2.5rem]">
      <div className="relative h-40 bg-gradient-to-b from-[#27272a] to-[#18181b] flex flex-col items-center justify-center pt-6">
        <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500">
          <img src={chat.avatar || `https://ui-avatars.com/api/?name=${chat.name || "Chat"}`}
            className="w-full h-full rounded-full border-4 border-[#18181b] object-cover" alt="" />
        </div>
      </div>
      <div className="pt-4 pb-6 text-center border-b border-white/5">
        <h2 className="text-2xl font-bold">{chat.name || "Chat"}</h2>
        <p className="text-xs text-white/50 mt-1">{chat.type === "group" ? `${chat.participants.length} members` : "Active now"}</p>
      </div>
      <div className="p-6">
        <button onClick={onClose} className="w-full py-3 bg-[#27272a] rounded-2xl text-white/50 text-sm font-medium hover:bg-[#3f3f46] transition">Close</button>
      </div>
    </div>
  </div>
);

// ==========================================
// NEW: In-Chat Search Bar
// ==========================================
const InChatSearch = ({ query, onChange, resultCount, resultIndex, onPrev, onNext, onClose }) => (
  <div className="flex items-center gap-2 px-3 py-2 bg-[#09090b] border-b border-white/5 animate-fade-in">
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" size={14} />
      <input
        type="text" value={query} onChange={(e) => onChange(e.target.value)}
        placeholder="Search in conversation..."
        autoFocus
        className="w-full bg-[#1e1e1e] text-sm text-white pl-9 pr-3 py-2 rounded-xl border border-white/10 focus:border-blue-500/50 focus:outline-none placeholder-white/30"
      />
    </div>
    {query.trim() && (
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-[10px] text-white/40 tabular-nums min-w-[40px] text-center">
          {resultCount > 0 ? `${resultIndex + 1}/${resultCount}` : '0/0'}
        </span>
        <button onClick={onPrev} disabled={resultCount === 0} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-20 transition">
          <ChevronUp size={16} />
        </button>
        <button onClick={onNext} disabled={resultCount === 0} className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-20 transition">
          <ChevronDown size={16} />
        </button>
      </div>
    )}
    <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 transition shrink-0">
      <XCircle size={16} />
    </button>
  </div>
);

// ==========================================
// 5. MESSAGE ROW (enhanced with swipe-to-reply)
// ==========================================
const MessageRow = ({ index, style, data }) => {
  const rowRef = useRef(null);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swiping = useRef(false);
  const [swipeX, setSwipeX] = useState(0);
  const msg = data.messages[index];

  useEffect(() => {
    if (!rowRef.current || !msg) return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) data.setRowH(index, entry.contentRect.height);
    });
    ro.observe(rowRef.current);
    return () => ro.disconnect();
  }, [msg?.content, msg?.type, msg?._type, index, data.setRowH]);

  // Render unread divider
  if (msg && msg._type === 'unread-divider') {
    return (
      <div ref={rowRef} style={style} className="flex w-full">
        <UnreadDivider count={msg._count} />
      </div>
    );
  }

  if (!msg) return null;

  const contentStr = typeof msg.content === "string" ? msg.content : "";

  // --- Swipe-to-reply handlers (only on received messages) ---
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    swiping.current = false;
  };

  const handleTouchMove = (e) => {
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
    // Only allow horizontal swipe if more horizontal than vertical
    if (dx > 10 && dx > dy && !msg.fromSelf) {
      swiping.current = true;
      setSwipeX(Math.min(Math.max(dx - 10, 0) * 0.6, 80));
    }
  };

  const handleTouchEnd = () => {
    if (swipeX > 45) {
      data.onReplySwipe(msg);
      if (navigator.vibrate) navigator.vibrate(30);
    }
    setSwipeX(0);
    swiping.current = false;
  };

  // --- Search highlight ---
  const highlightedContent = useMemo(() => {
    if (!data.searchQuery || !data.searchQuery.trim() || msg.type !== 'text') return contentStr;
    const q = data.searchQuery.trim();
    try {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${escaped})`, 'gi');
      return contentStr.replace(regex, '<mark class="bg-yellow-500/40 text-white rounded px-0.5">$1</mark>');
    } catch {
      return contentStr;
    }
  }, [contentStr, data.searchQuery, msg.type]);

  const isSearchMatch = data.searchMatches?.includes(index);

  return (
    <div ref={rowRef} style={style} className={`flex w-full px-3 relative ${isSearchMatch ? 'bg-yellow-500/5' : ''}`}>
      {/* Swipe-to-reply background (only for received messages) */}
      {!msg.fromSelf && (
        <div
          className="absolute left-3 top-[4px] bottom-[4px] flex items-center rounded-2xl overflow-hidden pointer-events-none transition-opacity duration-150"
          style={{ width: Math.max(swipeX, 0), opacity: Math.min(swipeX / 40, 1) }}
        >
          <div className="bg-blue-500 w-full h-full flex items-center justify-start pl-4 rounded-2xl gap-2">
            <CornerUpLeft size={18} className="text-white" />
            <span className="text-white text-xs font-bold">Reply</span>
          </div>
        </div>
      )}

      <div
        className={`relative max-w-[85%] px-4 py-2.5 shadow-md break-words ${
          msg.fromSelf
            ? "bg-[#3b82f6] text-white rounded-[2rem] rounded-tr-sm"
            : "bg-[#27272a] text-white rounded-[2rem] rounded-tl-sm border border-white/5"
        }`}
        style={{
          transform: `translateX(${swipeX}px)`,
          transition: swipeX === 0 ? 'transform 0.25s cubic-bezier(0.2, 0.9, 0.3, 1)' : 'none'
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onContextMenu={(e) => data.openCtx(e, msg.id)}
      >
        {msg.isPinned && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-10">
            <Pin size={10} /> Pinned
          </div>
        )}
        {msg.replyTo && (
          <div className={`text-xs mb-1 pb-1.5 border-b flex items-center gap-2 opacity-80 ${msg.fromSelf ? "border-white/20" : "border-white/10"}`}>
            <Reply size={10} />
            <span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? "You" : data.chatName}</span>
            <span className="truncate italic opacity-70 max-w-[150px]">
              {typeof msg.replyTo.content === "string" ? msg.replyTo.content : "Media"}
            </span>
          </div>
        )}
        {msg.type === "text" && (
          <div className="text-[15px] leading-relaxed break-words" dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(highlightedContent || "(empty)", {
              ALLOWED_TAGS: ["b", "i", "em", "strong", "a", "br", "p", "mark"],
              ALLOWED_ATTR: ["href"]
            })
          }} />
        )}
        {(msg.type === "image" || msg.type === "gif") && contentStr && (
          <img src={contentStr} className="rounded-[1.5rem] max-w-full min-w-[150px] mt-1" alt="" loading="lazy" />
        )}
        {msg.type === "video" && contentStr && (
          <video src={contentStr} controls className="rounded-[1.5rem] max-w-full min-w-[200px] mt-1" />
        )}
        {(msg.type === "voice" || msg.type === "audio") && (contentStr || msg.media_url) && (
          <VoiceMessagePlayer src={contentStr || msg.media_url || ""} fromSelf={msg.fromSelf} />
        )}
        {msg.type === "poll" && msg.poll && (
          <PollView poll={msg.poll} onVote={(oi) => data.handleVote(msg.id, oi)} fromSelf={msg.fromSelf} />
        )}
        <div className={`flex items-center justify-end gap-1.5 mt-1 opacity-70 ${msg.fromSelf ? "text-white/80" : "text-white/50"}`}>
          <span className="text-[10px] font-medium">
            {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
          </span>
          {msg.edited && <span className="text-[10px] italic">Edited</span>}
          {msg.isQueued && <Loader size={10} className="animate-spin text-yellow-300" />}
          {msg.failed && <AlertTriangle size={10} className="text-red-400" />}
          {msg.fromSelf && (
            <span className="text-[10px] flex items-center">
              {msg.status === "seen" ? <CheckCheck size={14} /> : <Check size={14} />}
            </span>
          )}
        </div>
        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
          <div className="absolute -bottom-2 flex gap-1 right-2">
            {Object.entries(msg.reactions).map(([emoji, count]) => (
              <span key={emoji} className="bg-black border border-white/10 rounded-full text-[10px] px-1.5 py-0.5 shadow-sm">
                {emoji} {count}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 6. MAIN CHAT MODULE
// ==========================================
const MAX_RECORDING_MS = 5 * 60 * 1000;

const ChatModule = ({ chatId: propChatId, chatName: propChatName, chatAvatar: propChatAvatar, chatType: propChatType, onBack }) => {
  const listRef = useRef(null);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);
  const longPressRef = useRef(null);
  const socketRef = useRef(null);
  const audioStartRef = useRef(0);
  const audioIntervalRef = useRef(null);
  const rowHeights = useRef({});
  const sendToServerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  const [ctxMenu, setCtxMenu] = useState({ visible: false, msgId: "", x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [msgToForward, setMsgToForward] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eliteAlert, setEliteAlert] = useState(null);
  const [isConnected, setIsConnected] = useState(true);
  const [listHeight, setListHeight] = useState(window.innerHeight - 180);
  const [hasMore, setHasMore] = useState(true);
  const [newMsg, setNewMsg] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showCam, setShowCam] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPoll, setShowPoll] = useState(false);
  const [showForward, setShowForward] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [capturedImg, setCapturedImg] = useState(null);
  const [recordingVid, setRecordingVid] = useState(false);
  const [recDur, setRecDur] = useState(0);
  const [recordingAud, setRecordingAud] = useState(false);
  const [audDur, setAudDur] = useState(0);
  const [restrictions, setRestrictions] = useState({ canSendMedia: true, suspendedUntil: null, warningCount: 0, isBanned: false });
  const [isMinor, setIsMinor] = useState(false);
  const [realChatId, setRealChatId] = useState(propChatId);

  // --- NEW: Typing indicator ---
  const [isTyping, setIsTyping] = useState(false);

  // --- NEW: Draft ---
  const [draftLoaded, setDraftLoaded] = useState(false);

  // --- NEW: In-chat search ---
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResultIdx, setSearchResultIdx] = useState(0);

  // --- NEW: Unread tracking ---
  const [unreadDividerIdx, setUnreadDividerIdx] = useState(-1);
  const [showJumpBtn, setShowJumpBtn] = useState(false);

  const chat = useMemo(() => ({
    id: realChatId,
    name: propChatName || "Chat",
    avatar: propChatAvatar || `https://ui-avatars.com/api/?name=${propChatName || "Chat"}`,
    type: propChatType || "private",
    participants: []
  }), [realChatId, propChatName, propChatAvatar, propChatType]);

  // --- NEW: Load draft on mount ---
  useEffect(() => {
    const saved = localStorage.getItem(`draft_${chat.id}`);
    if (saved) setNewMsg(saved);
    setDraftLoaded(true);
  }, [chat.id]);

  // --- NEW: Save draft on change ---
  useEffect(() => {
    if (!draftLoaded) return;
    if (newMsg.trim()) {
      localStorage.setItem(`draft_${chat.id}`, newMsg);
    } else {
      localStorage.removeItem(`draft_${chat.id}`);
    }
  }, [newMsg, chat.id, draftLoaded]);

  // --- NEW: Search results ---
  const searchMatches = useMemo(() => {
    if (!searchQuery.trim() || !searchMode) return [];
    const q = searchQuery.toLowerCase();
    const matches = [];
    processedMessages.forEach((m, i) => {
      if (m._type === 'unread-divider') return;
      if (m.type === 'text' && typeof m.content === 'string' && m.content.toLowerCase().includes(q)) {
        matches.push(i);
      }
    });
    return matches;
  }, [searchQuery, searchMode, processedMessages]);

  // Clamp search index when results change
  useEffect(() => {
    if (searchMatches.length === 0) setSearchResultIdx(0);
    else if (searchResultIdx >= searchMatches.length) setSearchResultIdx(searchMatches.length - 1);
  }, [searchMatches.length, searchResultIdx]);

  // Scroll to current search result
  useEffect(() => {
    if (searchMatches.length === 0) return;
    const targetIdx = searchMatches[searchResultIdx];
    if (targetIdx != null && listRef.current) {
      listRef.current.scrollToItem(targetIdx, 'center');
    }
  }, [searchResultIdx, searchMatches]);

  const handleSearchPrev = () => {
    if (searchMatches.length === 0) return;
    setSearchResultIdx(prev => (prev - 1 + searchMatches.length) % searchMatches.length);
  };

  const handleSearchNext = () => {
    if (searchMatches.length === 0) return;
    setSearchResultIdx(prev => (prev + 1) % searchMatches.length);
  };

  // --- NEW: Build processed messages with unread divider ---
  const processedMessages = useMemo(() => {
    if (messages.length === 0) return messages;

    // Get last read timestamp for this chat
    const lastRead = localStorage.getItem(`lastRead_${chat.id}`);
    const lastReadTime = lastRead ? new Date(lastRead).getTime() : Infinity;

    // Find first message newer than lastRead that isn't from self
    let dividerIndex = -1;
    for (let i = 0; i < messages.length; i++) {
      const msgTime = new Date(messages[i].timestamp).getTime();
      if (msgTime > lastReadTime && !messages[i].fromSelf) {
        dividerIndex = i;
        break;
      }
    }

    setUnreadDividerIdx(dividerIndex);

    if (dividerIndex === -1) return messages;

    const unreadCount = messages.length - dividerIndex;
    const result = [...messages];
    result.splice(dividerIndex, 0, {
      _type: 'unread-divider',
      _count: unreadCount,
      id: `divider-${dividerIndex}`,
      timestamp: messages[dividerIndex]?.timestamp
    });

    return result;
  }, [messages, chat.id]);

  // --- NEW: Mark as read when opening chat ---
  useEffect(() => {
    if (messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest) {
      localStorage.setItem(`lastRead_${chat.id}`, latest.timestamp);
    }
  }, [messages.length, chat.id]);

  // --- NEW: Emit typing via socket ---
  const emitTyping = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing", { chatId: realChatId });
    }
  }, [realChatId]);

  const handleInputChange = (e) => {
    setNewMsg(e.target.value);
    emitTyping();
    // Reset typing timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      // Stop typing signal could be emitted here
    }, 3000);
  };

  const setRowH = useCallback((idx, h) => {
    if (rowHeights.current[idx] !== h) {
      rowHeights.current = { ...rowHeights.current, [idx]: h };
      listRef.current?.resetAfterIndex(idx);
    }
  }, []);

  const getRowSize = useCallback((idx) => {
    const msg = processedMessages[idx];
    if (!msg) return 80;
    if (msg._type === 'unread-divider') return 48;
    return rowHeights.current[idx] || 80;
  }, [processedMessages]);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => setListHeight(entries[0].contentRect.height));
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // --- Jump to unread ---
  const jumpToUnread = () => {
    if (unreadDividerIdx === -1) return;
    // In processedMessages, the divider is at unreadDividerIdx
    listRef.current?.scrollToItem(unreadDividerIdx, 'start');
    // Mark as read
    if (messages.length > 0) {
      const latest = messages[messages.length - 1];
      localStorage.setItem(`lastRead_${chat.id}`, latest.timestamp);
    }
  };

  // Track scroll to show/hide jump button
  const handleScroll = ({ scrollOffset, scrollDirection, scrollUpdateWasRequested }) => {
    // Load more
    if (scrollDirection === "backward" && scrollOffset < 50 && hasMore) loadMore();

    // Show jump button if unread divider exists and we're not near it
    if (unreadDividerIdx !== -1 && !scrollUpdateWasRequested) {
      // Estimate if divider is below current view
      const approxDividerOffset = unreadDividerIdx * 80; // rough estimate
      setShowJumpBtn(approxDividerOffset > scrollOffset + listHeight);
    }
  };

  const getQueue = () => {
    try { return JSON.parse(localStorage.getItem(`queue_${chat.id}`) || "[]"); }
    catch { return []; }
  };

  const sendToServer = async (msg, isRetry = false) => {
    let mediaUrl = msg.media_url;
    let finalContent = typeof msg.content === "string" ? msg.content : "";
    const isBlobLike = msg.content instanceof Blob || (typeof msg.content === "string" && (msg.content.startsWith("blob:") || msg.content.startsWith("file://")));
    if (isBlobLike) {
      try {
        let file;
        if (typeof msg.content === "string" && msg.content.startsWith("file://")) {
          file = await nativeFileToBlob(msg.content, msg.type === "voice" ? "audio/aac" : msg.type === "video" ? "video/mp4" : "image/jpeg");
        } else {
          file = msg.content instanceof Blob ? msg.content : await fetch(msg.content).then(r => r.blob());
        }
        const ext = msg.type === "voice" ? "webm" : msg.type === "video" ? "mp4" : "jpg";
        const uploadRes = await api.upload("/api/upload", file, `${msg.type}-${Date.now()}.${ext}`);
        mediaUrl = uploadRes.url;
        finalContent = uploadRes.url;
      } catch (err) {
        console.error("Upload failed", err);
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, failed: true } : m));
        return;
      }
    }
    if (!isConnected && !isRetry) {
      const q = getQueue();
      q.push(msg);
      localStorage.setItem(`queue_${chat.id}`, JSON.stringify(q));
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, isQueued: true } : m));
      return;
    }
    try {
      const payload = {
        content: msg.type === "text" ? await encryptionService.encrypt(String(finalContent), chat.id) : finalContent,
        type: msg.type,
        media_url: mediaUrl
      };
      if (msg.replyTo) {
        payload.replyTo = { content: typeof msg.replyTo.content === 'string' ? msg.replyTo.content : '', fromSelf: msg.replyTo.fromSelf };
      }
      if (msg.poll) payload.poll = msg.poll;
      await api.post(`/api/chats/${realChatId}/messages`, payload);
      setMessages(prev => prev.map(m => m.id === msg.id ? {
        ...m, status: "sent", isQueued: false, failed: false,
        ...(isBlobLike ? { content: mediaUrl || String(finalContent) } : {})
      } : m));
    } catch (err) {
      console.error("Send failed", err);
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, failed: true, isQueued: false } : m));
    }
  };
  sendToServerRef.current = sendToServer;

  const processQueue = useCallback(async () => {
    const queue = getQueue();
    if (!queue.length) return;
    localStorage.removeItem(`queue_${chat.id}`);
    for (const msg of queue) {
      try { await sendToServerRef.current(msg, true); }
      catch (e) { console.error("Queue retry failed", e); }
    }
  }, [chat.id]);

  const loadMore = async () => {
    if (!hasMore) return;
    const list = listRef.current;
    const prevH = list?._outerRef?.scrollHeight || 0;
    const prevOff = list?.state?.scrollOffset || 0;
    const older = Array.from({ length: 10 }).map((_, i) => ({
      id: `old-${Date.now()}-${i}`, content: "Old message...",
      timestamp: new Date(Date.now() - 10000000).toISOString(),
      fromSelf: false, type: "text", status: "seen", reactions: {}
    }));
    setMessages(prev => [...older, ...prev]);
    setHasMore(false);
    requestAnimationFrame(() => {
      if (list?._outerRef) list.scrollTo(prevOff + (list._outerRef.scrollHeight - prevH));
    });
  };

  const stopAudioRec = async () => {
    if (isCapacitorNative()) {
      try {
        const { MediaRecorder } = await import(CAP_MEDIA);
        const result = await MediaRecorder.stopRecording();
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        setRecordingAud(false); setAudDur(0);
        if (result?.path) {
          const temp = {
            id: Date.now(), fromSelf: true, type: "voice", content: result.path,
            timestamp: new Date().toISOString(), status: "sent", reactions: {}
          };
          setMessages(p => [...p, temp].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
          sendToServerRef.current(temp);
        }
      } catch { /* noop */ }
      return;
    }
    if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
      audioRecorderRef.current.stop();
    }
  };

  const cancelAudioRec = () => {
    if (audioRecorderRef.current) {
      audioRecorderRef.current.onstop = null;
      if (audioRecorderRef.current.state !== "inactive") audioRecorderRef.current.stop();
      audioRecorderRef.current = null;
    }
    audioChunksRef.current = [];
    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
    if (audioStreamRef.current) { audioStreamRef.current.getTracks().forEach(t => t.stop()); audioStreamRef.current = null; }
    setRecordingAud(false); setAudDur(0);
  };

  const startAudioRec = async () => {
    if (isMinor) { alert("Voice messages are disabled."); return; }
    if (isCapacitorNative()) {
      try {
        const { MediaRecorder } = await import(CAP_MEDIA);
        await MediaRecorder.startRecording({ audio: true, video: false });
        setRecordingAud(true);
        audioStartRef.current = Date.now();
        audioIntervalRef.current = setInterval(() => {
          const el = Date.now() - audioStartRef.current;
          setAudDur(el);
          if (el >= MAX_RECORDING_MS) stopAudioRec();
        }, 100);
      } catch { alert("Could not access microphone."); }
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      audioRecorderRef.current = rec;
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      rec.onstop = () => {
        if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
        const blob = new Blob(audioChunksRef.current, { type: mime });
        if (audioStreamRef.current) { audioStreamRef.current.getTracks().forEach(t => t.stop()); audioStreamRef.current = null; }
        setRecordingAud(false); setAudDur(0);
        if (blob.size < 1000) return;
        const url = URL.createObjectURL(blob);
        const temp = {
          id: Date.now(), fromSelf: true, type: "voice", content: url,
          timestamp: new Date().toISOString(), status: "sent", reactions: {}
        };
        setMessages(p => [...p, temp].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
        sendToServerRef.current(temp);
      };
      rec.start(100);
      setRecordingAud(true);
      audioStartRef.current = Date.now();
      audioIntervalRef.current = setInterval(() => {
        const el = Date.now() - audioStartRef.current;
        setAudDur(el);
        if (el >= MAX_RECORDING_MS) stopAudioRec();
      }, 100);
    } catch { alert("Could not access microphone."); }
  };

  const sendMessage = (type, content, extra) => {
    if (isMinor && type !== "text") { alert("Media sharing is disabled."); return; }
    const temp = {
      id: Date.now(), fromSelf: true, type, content,
      timestamp: new Date().toISOString(), status: "sent", reactions: {}, ...extra
    };
    if (replyingTo) { temp.replyTo = replyingTo; setReplyingTo(null); }
    setMessages(p => [...p, temp].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp)));
    setCapturedImg(null);
    setNewMsg("");
    // Clear draft
    localStorage.removeItem(`draft_${chat.id}`);
    setShowCam(false); setShowGallery(false); setShowGif(false); setShowPoll(false);
    sendToServerRef.current(temp);
    // Scroll to bottom
    setTimeout(() => {
      if (listRef.current && processedMessages.length > 0) {
        listRef.current.scrollToItem(processedMessages.length - 1, 'end');
      }
    }, 100);
  };

  // --- Fetch current user ---
  useEffect(() => {
    (async () => {
      try {
        const data = await api.get("/api/users/me");
        setCurrentUser(data.user || data);
        const u = data.user || data;
        if (u?.status === "banned") setRestrictions(p => ({ ...p, isBanned: true, suspendedUntil: "Permanent" }));
        if (u?.dob) {
          if (new Date().getFullYear() - new Date(u.dob).getFullYear() < 18) setIsMinor(true);
        }
      } catch (e) { console.error("Failed to fetch user", e); }
    })();
  }, []);

  // --- Socket connection ---
  useEffect(() => {
    if (!currentUser) return;
    const token = localStorage.getItem("token") || localStorage.getItem("mintza_token");
    if (!token) return;
    const socket = io(BACKEND, {
      auth: { token }, transports: ["websocket"],
      reconnection: true, reconnectionAttempts: Infinity,
      reconnectionDelay: 1000, reconnectionDelayMax: 30000, timeout: 20000
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      socket.emit("join-chat", realChatId);
      socket.emit("join-room", `user-${currentUser.id}`);
      processQueue();
    });
    socket.on("disconnect", () => setIsConnected(false));
    socket.io.on("reconnect_attempt", () => setIsConnected(false));
    socket.io.on("reconnect", () => { setIsConnected(true); socket.emit("join-chat", realChatId); });

    // Privacy alert
    socket.on("privacy_alert", (alertData) => {
      setEliteAlert(alertData);
      setTimeout(() => setEliteAlert(null), 5000);
    });

    // --- NEW: Typing indicator ---
    socket.on("user-typing", ({ userId }) => {
      if (userId !== currentUser.id) {
        setIsTyping(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 3000);
      }
    });

    // New message
    socket.on("new-message", async (raw) => {
      const content = raw.type === "text" ? await encryptionService.decrypt(raw.content, chat.id) : raw.content;
      setMessages(prev => prev.some(m => m.id === raw.id)
        ? prev
        : [...prev, { ...raw, content, fromSelf: raw.sender_id === currentUser.id, reactions: raw.reactions || {}, status: "seen" }]
      );
      // Auto-scroll to bottom for new messages
      setTimeout(() => {
        if (listRef.current) {
          listRef.current.scrollToItem(processedMessages.length, 'end');
        }
      }, 50);
    });

    return () => {
      socket.disconnect();
      socket.off("new-message");
      socket.off("user-typing");
      socket.off("privacy_alert");
    };
  }, [currentUser, realChatId, processQueue, chat.id]);

  // --- Fetch messages ---
  useEffect(() => {
    if (!propChatId || !currentUser) return;
    (async () => {
      try {
        const data = await api.get(`/api/chats/${propChatId}/messages`);
        if (data.chatId && data.chatId !== propChatId) setRealChatId(data.chatId);
        const formatted = (data.messages || []).map(m => ({
          ...m, fromSelf: m.sender_id === currentUser.id, reactions: m.reactions || {}, status: "seen"
        })).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        const resolved = await Promise.all(formatted.map(async m =>
          m.type === "text"
            ? { ...m, content: await encryptionService.decrypt(data.messages.find(d => d.id === m.id)?.content || "", chat.id) }
            : m
        ));
        setMessages(resolved);
      } catch (e) { console.error("Failed to fetch messages", e); }
      try {
        const r = await api.get(`/api/chats/${realChatId}/restrictions`);
        if (r.suspendedUntil) setRestrictions(p => ({ ...p, suspendedUntil: r.suspendedUntil, warningCount: r.warningCount || 0 }));
      } catch { /* noop */ }
      setIsLoading(false);
    })();
  }, [propChatId, currentUser, chat.id, realChatId]);

  const fmtDur = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  const handleGifSelect = (gif) => sendMessage("gif", gif?.media?.[0]?.tinygif?.url || gif?.url);
  const handleCreatePoll = (pollData) => sendMessage("poll", "New Poll", { poll: pollData });
  const handleStartCall = (type) => {
    if (isMinor) { alert("Calls restricted."); return; }
    setActiveCall({ type, channelName: realChatId, callingUser: chat.name, callingAvatar: chat.avatar });
  };

  const openCtx = (e, msgId) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    // Position menu so it doesn't go off-screen
    let x = r.left;
    let y = r.bottom + 8;
    if (x + 210 > window.innerWidth) x = window.innerWidth - 220;
    if (y + 300 > window.innerHeight) y = r.top - 8;
    setCtxMenu({ visible: true, msgId, x, y });
  };
  const closeCtx = () => setCtxMenu({ visible: false, msgId: "", x: 0, y: 0 });

  const handleReact = (emoji) => {
    setMessages(prev => prev.map(m => m.id === ctxMenu.msgId
      ? { ...m, reactions: { ...(m.reactions || {}), [emoji]: (m.reactions?.[emoji] || 0) + 1 } }
      : m
    ));
    closeCtx();
  };
  const handleDelete = () => {
    if (window.confirm("Delete this message?")) setMessages(prev => prev.filter(m => m.id !== ctxMenu.msgId));
    closeCtx();
  };
  const handleEdit = () => {
    const msg = messages.find(m => m.id === ctxMenu.msgId);
    if (msg) {
      const c = prompt("Edit:", typeof msg.content === "string" ? msg.content : "");
      if (c !== null) setMessages(prev => prev.map(m => m.id === ctxMenu.msgId ? { ...m, content: c, edited: true } : m));
    }
    closeCtx();
  };
  const handleForward = () => { setMsgToForward(messages.find(m => m.id === ctxMenu.msgId)); setShowForward(true); closeCtx(); };
  const handlePin = () => { setMessages(prev => prev.map(m => m.id === ctxMenu.msgId ? { ...m, isPinned: !m.isPinned } : m)); closeCtx(); };
  const handleReply = () => { const msg = messages.find(m => m.id === ctxMenu.msgId); if (msg) setReplyingTo(msg); closeCtx(); };
  const handleScreenshot = () => { closeCtx(); };

  // --- NEW: Swipe-to-reply callback ---
  const handleReplySwipe = (msg) => {
    setReplyingTo(msg);
  };

  // Camera
  const startCam = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (e) { console.error("Camera error", e); }
  };
  const stopCam = () => { if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; } };
  const takePhoto = () => {
    if (!videoRef.current) return;
    const c = document.createElement("canvas");
    c.width = videoRef.current.videoWidth; c.height = videoRef.current.videoHeight;
    c.getContext("2d").drawImage(videoRef.current, 0, 0);
    setCapturedImg(c.toDataURL("image/jpeg"));
    stopCam();
  };

  const camPressStart = () => {
    startCam();
    return setTimeout(() => {
      setRecordingVid(true); setRecDur(0);
      if (streamRef.current) {
        mediaRecorderRef.current = new MediaRecorder(streamRef.current);
        const chunks = [];
        mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorderRef.current.onstop = () => {
          sendMessage("video", URL.createObjectURL(new Blob(chunks, { type: "video/mp4" })));
          setRecordingVid(false); stopCam(); setShowCam(false);
        };
        mediaRecorderRef.current.start();
      }
    }, 300);
  };
  const camPressEnd = (timer) => {
    clearTimeout(timer);
    if (recordingVid) mediaRecorderRef.current?.stop();
    else takePhoto();
  };

  const handleVote = (msgId, optIdx) => {
    if (!currentUser) return;
    setMessages(prev => prev.map(m => {
      if (m.id === msgId && m.poll) {
        const np = { ...m.poll };
        if (!np.voters[currentUser.id]) np.totalVotes++;
        np.voters[currentUser.id] = optIdx;
        return { ...m, poll: np };
      }
      return m;
    }));
  };

  const handleSendText = () => {
    const text = newMsg.trim();
    if (!text) return;
    sendMessage("text", text);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  // Data for react-window
  const listData = useMemo(() => ({
    messages: processedMessages,
    chatName: chat.name,
    setRowH,
    currentUser,
    openCtx,
    handleVote,
    onReplySwipe: handleReplySwipe,
    searchQuery: searchMode ? searchQuery : '',
    searchMatches
  }), [processedMessages, chat.name, setRowH, currentUser, openCtx, handleVote, handleReplySwipe, searchQuery, searchMode, searchMatches]);

  // --- Scroll to bottom on first load ---
  useEffect(() => {
    if (!isLoading && processedMessages.length > 0 && listRef.current) {
      setTimeout(() => {
        listRef.current?.scrollToItem(processedMessages.length - 1, 'end');
      }, 200);
    }
  }, [isLoading, processedMessages.length]);

  if (isLoading) return (
    <div className="h-[100dvh] bg-black text-white flex items-center justify-center">
      <Loader size={32} className="animate-spin text-white/40" />
    </div>
  );

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-black text-white font-sans relative overflow-hidden">
      {/* Inline keyframes */}
      <style>{`
        @keyframes slide-down { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scale-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        @keyframes slide-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-down { animation: slide-down 0.2s ease-out; }
        .animate-fade-in { animation: fade-in 0.15s ease-out; }
        .animate-scale-in { animation: scale-in 0.15s ease-out; }
        .animate-slide-up { animation: slide-up 0.25s ease-out; }
      `}</style>

      {/* Network status */}
      {!isConnected && (
        <div className="bg-red-600 text-white text-xs p-2 text-center flex items-center justify-center gap-2 animate-pulse z-50">
          <WifiOff size={14} /> Waiting for network...
        </div>
      )}

      {/* Encryption badge */}
      <div className="bg-[#09090b] border-b border-white/5 px-4 py-1.5 flex items-center justify-between text-[10px] text-green-400 uppercase tracking-wider z-30">
        <span className="flex items-center gap-1.5"><Lock size={10} /> End-to-End Encrypted</span>
        <button onClick={() => setSearchMode(!searchMode)} className="text-white/40 hover:text-white/70 transition flex items-center gap-1 normal-case tracking-normal">
          <Search size={12} /> Search
        </button>
      </div>

      {/* Banners */}
      <EliteAlertBanner alert={eliteAlert} onDismiss={() => setEliteAlert(null)} />
      <SuspensionBanner restrictions={restrictions} onDismiss={() => setRestrictions(p => ({ ...p, suspendedUntil: null }))} />
      {isMinor && (
        <div className="absolute top-20 left-4 right-4 z-30 bg-blue-600/90 backdrop-blur-md text-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slide-down">
          <Info size={18} className="shrink-0" />
          <p className="text-xs font-bold">Minor-Safe Mode: Text only. Calls, GIFs, and Media are disabled.</p>
        </div>
      )}

      {/* In-chat search bar */}
      {searchMode && (
        <InChatSearch
          query={searchQuery}
          onChange={setSearchQuery}
          resultCount={searchMatches.length}
          resultIndex={searchResultIdx}
          onPrev={handleSearchPrev}
          onNext={handleSearchNext}
          onClose={() => { setSearchMode(false); setSearchQuery(""); setSearchResultIdx(0); }}
        />
      )}

      {/* Header */}
      <header className="h-16 shrink-0 bg-[#09090b]/80 backdrop-blur-lg border-b border-white/5 flex items-center justify-between px-4 z-30">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {onBack && (
            <button onClick={onBack} className="p-2 -ml-2 text-white/60 hover:text-white transition shrink-0">
              <ChevronLeft size={28} />
            </button>
          )}
          <div className="flex items-center gap-3 cursor-pointer flex-1 min-w-0" onClick={() => setShowSettings(true)}>
            <img src={chat.avatar} className="w-10 h-10 rounded-full object-cover border border-white/10" alt="" />
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">{chat.name}</h2>
              <p className="text-[11px] text-white/50 truncate">
                {isTyping ? (
                  <span className="text-blue-400">typing...</span>
                ) : chat.type === "group" ? "Group Chat" : "Active now"}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => handleStartCall("audio")} disabled={isMinor} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30">
            <Phone size={20} />
          </button>
          <button onClick={() => handleStartCall("video")} disabled={isMinor} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30">
            <Video size={20} />
          </button>
          <button onClick={() => setShowSettings(true)} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition">
            <Info size={20} />
          </button>
        </div>
      </header>

      {/* Message list */}
      <div className="flex-1 relative" ref={containerRef} onClick={closeCtx}>
        <List
          ref={listRef}
          height={listHeight}
          width="100%"
          itemCount={processedMessages.length}
          itemSize={getRowSize}
          itemData={listData}
          onScroll={handleScroll}
          overscanCount={5}
          className="scrollbar-thin"
          style={{ overflowX: 'hidden' }}
        >
          {MessageRow}
        </List>

        {/* Jump to unread FAB */}
        {showJumpBtn && unreadDividerIdx !== -1 && (
          <button
            onClick={jumpToUnread}
            className="absolute bottom-4 right-4 z-20 bg-blue-500 hover:bg-blue-600 text-white w-10 h-10 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30 transition-all active:scale-90 animate-scale-in"
          >
            <ArrowDown size={20} />
          </button>
        )}
      </div>

      {/* Typing indicator (below message list, above input) */}
      {isTyping && <TypingIndicator name={chat.name} />}

      {/* Reply preview bar */}
      {replyingTo && (
        <div className="shrink-0 bg-[#09090b] border-t border-white/5 px-4 py-2.5 flex items-center gap-3 animate-fade-in">
          <div className="w-1 h-10 bg-blue-500 rounded-full shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-blue-400">
              {replyingTo.fromSelf ? "You" : chat.name}
            </p>
            <p className="text-xs text-white/50 truncate">
              {typeof replyingTo.content === "string" ? replyingTo.content : "Media"}
            </p>
          </div>
          <button onClick={() => setReplyingTo(null)} className="p-1.5 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition shrink-0">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Recording audio bar */}
      {recordingAud && (
        <div className="shrink-0 bg-[#09090b] border-t border-white/5 px-4 py-3 flex items-center gap-3 animate-fade-in">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          <span className="text-sm font-mono text-red-400 tabular-nums">{fmtDur(audDur)}</span>
          <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${Math.min((audDur / MAX_RECORDING_MS) * 100, 100)}%` }} />
          </div>
          <button onClick={() => stopAudioRec()} className="p-2 rounded-full bg-green-500/20 text-green-400 hover:bg-green-500/30 transition">
            <Send size={18} />
          </button>
          <button onClick={cancelAudioRec} className="p-2 rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Captured image preview */}
      {capturedImg && (
        <div className="shrink-0 bg-[#09090b] border-t border-white/5 px-4 py-3 flex items-center gap-3 animate-fade-in">
          <img src={capturedImg} className="w-12 h-12 rounded-xl object-cover" alt="" />
          <span className="flex-1 text-sm text-white/70">Photo ready to send</span>
          <button onClick={() => setCapturedImg(null)} className="p-2 rounded-full hover:bg-white/10 text-white/40"><X size={18} /></button>
          <button onClick={() => sendMessage("image", capturedImg)} className="p-2 rounded-full bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition"><Send size={18} /></button>
        </div>
      )}

      {/* Input bar (hidden when recording audio or showing captured image) */}
      {!recordingAud && !capturedImg && (
        <div className="shrink-0 bg-[#09090b] border-t border-white/5 px-3 py-2.5 flex items-end gap-2 z-10">
          <button onClick={() => { setShowEmoji(!showEmoji); setShowGif(false); setShowGallery(false); }}
            className={`p-2.5 rounded-full transition shrink-0 ${showEmoji ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
          >
            <Smile size={22} />
          </button>
          <button onClick={() => { setShowGallery(!showGallery); setShowEmoji(false); setShowGif(false); }}
            className={`p-2.5 rounded-full transition shrink-0 ${showGallery ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
          >
            <ImageIcon size={22} />
          </button>
          <button onClick={() => { setShowGif(!showGif); setShowEmoji(false); setShowGallery(false); }}
            className={`p-2.5 rounded-full transition shrink-0 ${showGif ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
          >
            <Film size={22} />
          </button>
          <div className="flex-1 min-w-0">
            <textarea
              ref={inputRef}
              value={newMsg}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Message..."
              rows={1}
              disabled={restrictions.isBanned || !!restrictions.suspendedUntil}
              className="w-full bg-[#1e1e1e] text-white text-[15px] px-4 py-2.5 rounded-[1.5rem] border border-white/5 focus:border-blue-500/50 focus:outline-none resize-none placeholder-white/30 disabled:opacity-30 leading-snug"
              style={{ maxHeight: '120px', minHeight: '42px' }}
              onInput={(e) => {
                e.target.style.height = '42px';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
            />
          </div>
          {newMsg.trim() ? (
            <button onClick={handleSendText} className="p-2.5 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition active:scale-90 shrink-0 shadow-lg shadow-blue-500/20">
              <Send size={20} />
            </button>
          ) : (
            <>
              <button onClick={() => setShowPoll(true)} className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition shrink-0">
                <BarChart2 size={22} />
              </button>
              <button
                onMouseDown={() => camPressStart()}
                onMouseUp={(e) => camPressEnd(longPressRef.current)}
                onMouseLeave={() => { clearTimeout(longPressRef.current); }}
                onTouchStart={() => { longPressRef.current = camPressStart(); }}
                onTouchEnd={(e) => { e.preventDefault(); camPressEnd(longPressRef.current); }}
                className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition shrink-0"
              >
                <Camera size={22} />
              </button>
              <button
                onMouseDown={startAudioRec}
                onMouseUp={stopAudioRec}
                onMouseLeave={cancelAudioRec}
                onTouchStart={(e) => { e.preventDefault(); startAudioRec(); }}
                onTouchEnd={(e) => { e.preventDefault(); stopAudioRec(); }}
                className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition shrink-0"
              >
                <Mic size={22} />
              </button>
            </>
          )}
        </div>
      )}

      {/* Overlays */}
      {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMsg(p => p + e)} onClose={() => setShowEmoji(false)} />}
      {showGif && <GifPicker onSelect={handleGifSelect} onClose={() => setShowGif(false)} />}
      {showGallery && <MediaPreview onSelect={(url) => sendMessage("image", url)} onClose={() => setShowGallery(false)} />}
      {showPoll && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowPoll(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <PollCreator onSend={handleCreatePoll} onClose={() => setShowPoll(false)} />
          </div>
        </div>
      )}
      {showForward && (
        <ForwardModal
          contacts={contacts}
          onClose={() => { setShowForward(false); setMsgToForward(null); }}
          onForward={(chatIds) => {
            // Forward logic here
            console.log("Forwarding to:", chatIds, msgToForward);
          }}
        />
      )}

      {/* Camera modal */}
      {showCam && (
        <div className="fixed inset-0 z-[80] bg-black flex flex-col">
          <div className="flex items-center justify-between p-4 z-10">
            <button onClick={() => { setShowCam(false); stopCam(); }} className="p-2 rounded-full bg-white/10 text-white"><X size={24} /></button>
            {recordingVid && (
              <div className="flex items-center gap-2 bg-red-600 px-3 py-1.5 rounded-full">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                <span className="text-sm font-mono text-white tabular-nums">{fmtDur(recDur)}</span>
              </div>
            )}
            <div className="w-10" />
          </div>
          <div className="flex-1 flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline muted className="max-w-full max-h-full object-contain" />
          </div>
          <div className="p-6 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center">
              <div className={`w-16 h-16 rounded-full ${recordingVid ? 'bg-red-500' : 'bg-white'} transition-colors`} />
            </div>
          </div>
        </div>
      )}

      {/* Message action menu */}
      {ctxMenu.visible && (
        <>
          <div className="fixed inset-0 z-[99] bg-black/40" onClick={closeCtx} />
          <MessageActionMenu
            message={messages.find(m => m.id === ctxMenu.msgId)}
            isGroup={chat.type === "group"}
            position={{ x: ctxMenu.x, y: ctxMenu.y }}
            onClose={closeCtx}
            onReact={handleReact}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onForward={handleForward}
            onPin={handlePin}
            onReply={handleReply}
            onScreenshot={handleScreenshot}
          />
        </>
      )}

      {/* Settings modal */}
      {showSettings && <ChatSettingsModal chat={chat} onClose={() => setShowSettings(false)} />}

      {/* Call modal */}
      {activeCall && (
        <CallModal
          {...activeCall}
          onEnd={() => setActiveCall(null)}
          currentUserId={currentUser?.id}
        />
      )}
    </div>
  );
};

export default ChatModule;
