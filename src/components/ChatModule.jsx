import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import SnapModal from "./CameraModal";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import {
  X,
  Phone,
  Video,
  Send,
  Mic,
  Smile,
  Image as ImageIcon,
  Info,
  Film,
  Ban,
  Trash2,
  BarChart3,
  Plus,
  CircleDot,
  Search,
  Share,
  Pin,
  Edit2,
  Eye,
  Reply,
  ChevronLeft,
  CheckCircle2,
  Camera as ScreenshotIcon,
  AlertTriangle,
  Loader,
  WifiOff,
  ArrowDown,
  XCircle,
  ChevronUp,
  ChevronDown,
  StopCircle,
} from "lucide-react";
import { VariableSizeList as List } from "react-window";

import CallModal from "./CallModal";
import MessageBubble from "./MessageBubble";
import MediaPreview from "./MediaPreview";
import PhotoEditor from "./PhotoEditor";
import GifPicker from "./GifPicker";
import { BACKEND } from "../utils/api";

const DEBUG = new URLSearchParams(window.location.search).has("debug");

/* =========================================================
   API
   ========================================================= */

const getAuthHeaders = () => {
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("mintza_token");

  return token ? { Authorization: `Bearer ${token}` } : {};
};

const api = {
  async get(url) {
    const res = await fetch(`${BACKEND}${url}`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.error || `Request failed (${res.status})`);
    }

    return res.json();
  },

  async post(url, body) {
    const res = await fetch(`${BACKEND}${url}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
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

/* =========================================================
   E2E ENCRYPTION
   ========================================================= */

const idb = {
  _db: null,

  async _open() {
    if (this._db) return this._db;

    this._db = await new Promise((resolve, reject) => {
      const rq = indexedDB.open("mintza-e2e", 1);

      rq.onupgradeneeded = () => {
        if (!rq.result.objectStoreNames.contains("kv")) {
          rq.result.createObjectStore("kv");
        }
      };

      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });

    return this._db;
  },

  async get(k) {
    try {
      const db = await this._open();

      return await new Promise((resolve) => {
        const rq = db
          .transaction("kv")
          .objectStore("kv")
          .get(k);

        rq.onsuccess = () => resolve(rq.result ?? null);
        rq.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  },

  async set(k, v) {
    try {
      const db = await this._open();

      return await new Promise((resolve) => {
        const tx = db.transaction("kv", "readwrite");

        tx.objectStore("kv").put(v, k);

        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  },
};

class CryptoService {
  constructor() {
    this.chatKeys = new Map();
    this.myPair = null;
  }

  async getMyPair() {
    if (this.myPair) return this.myPair;
    if (!window.crypto?.subtle) return null;

    const saved = await idb.get("identity");

    if (saved) {
      try {
        const priv = await crypto.subtle.importKey(
          "jwk",
          saved.priv,
          {
            name: "ECDH",
            namedCurve: "P-256",
          },
          true,
          ["deriveKey"]
        );

        const pub = await crypto.subtle.importKey(
          "jwk",
          saved.pub,
          {
            name: "ECDH",
            namedCurve: "P-256",
          },
          true,
          []
        );

        this.myPair = {
          privateKey: priv,
          publicKey: pub,
          pubJwk: saved.pub,
        };

        return this.myPair;
      } catch {
        await idb.set("identity", null);
      }
    }

    const pair = await crypto.subtle.generateKey(
      {
        name: "ECDH",
        namedCurve: "P-256",
      },
      true,
      ["deriveKey"]
    );

    const priv = await crypto.subtle.exportKey(
      "jwk",
      pair.privateKey
    );

    const pub = await crypto.subtle.exportKey(
      "jwk",
      pair.publicKey
    );

    await idb.set("identity", {
      priv,
      pub,
    });

    this.myPair = {
      privateKey: pair.privateKey,
      publicKey: pair.publicKey,
      pubJwk: pub,
    };

    return this.myPair;
  }

  async publishIdentity(apiClient) {
    const published = await idb.get("published");

    if (published) return;

    const p = await this.getMyPair();

    if (!p) return;

    try {
      await apiClient.post("/api/users/me/keys", {
        publicKey: p.pubJwk,
      });

      await idb.set("published", true);
    } catch {
      // Don't prevent chat loading if key publishing fails.
    }
  }

  async getChatKey(chatId, peerPubJwk) {
    if (!peerPubJwk || !window.crypto?.subtle) return null;

    const cacheKey = String(chatId);

    if (this.chatKeys.has(cacheKey)) {
      return this.chatKeys.get(cacheKey);
    }

    try {
      const me = await this.getMyPair();

      if (!me) return null;

      const peer = await crypto.subtle.importKey(
        "jwk",
        peerPubJwk,
        {
          name: "ECDH",
          namedCurve: "P-256",
        },
        true,
        []
      );

      const key = await crypto.subtle.deriveKey(
        {
          name: "ECDH",
          public: peer,
        },
        me.privateKey,
        {
          name: "AES-GCM",
          length: 256,
        },
        false,
        ["encrypt", "decrypt"]
      );

      this.chatKeys.set(cacheKey, key);

      return key;
    } catch {
      return null;
    }
  }

    async encrypt(text, key) {
    if (!key || !text) return text;
    try {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        new TextEncoder().encode(text)
      );

      // FAST BASE64 CONVERSION (Prevents UI freezing)
      const ivB64 = btoa(String.fromCharCode(...iv));
      const ctB64 = btoa(String.fromCharCode(...new Uint8Array(ct)));

      return JSON.stringify({ iv: ivB64, data: ctB64 });
    } catch {
      return text;
    }
  }

  async decrypt(enc, key) {
    if (!enc || !key) return enc;
    if (typeof enc !== "string" || /^(https?:|blob:|file:|data:)/.test(enc)) {
      return enc; // Don't try to decrypt URLs
    }
    try {
      const p = JSON.parse(enc);
      if (!p?.iv || !p?.data) return enc;

      // FAST BASE64 DECODING
      const iv = Uint8Array.from(atob(p.iv), (c) => c.charCodeAt(0));
      const data = Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0));

      const pt = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        key,
        data
      );

      return new TextDecoder().decode(pt);
    } catch {
      return enc; // If decryption fails, return original (likely unencrypted)
    }
  }

  async encryptBlob(blob, key) {
    if (!key) return blob;

    const iv = crypto.getRandomValues(new Uint8Array(12));

    const ct = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv,
      },
      key,
      await blob.arrayBuffer()
    );

    return new Blob([iv, ct], {
      type: "application/octet-stream",
    });
  }

  async decryptBlob(blob, key) {
    const buf = new Uint8Array(await blob.arrayBuffer());

    const pt = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: buf.slice(0, 12),
      },
      key,
      buf.slice(12)
    );

    return new Blob([pt]);
  }
}

const encryptionService = new CryptoService();

const isEncUrl = (u) =>
  typeof u === "string" && /\.enc($|\?)/.test(u);

function useSecureMedia(url, key) {
  const [src, setSrc] = useState(
    url && !isEncUrl(url) ? url : null
  );

  useEffect(() => {
    let dead = false;
    let objectUrl = null;

    (async () => {
      if (!url) {
        setSrc(null);
        return;
      }

      if (!isEncUrl(url)) {
        setSrc(url);
        return;
      }

      if (!key) {
        setSrc(null);
        return;
      }

      try {
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Encrypted media request failed");
        }

        const raw = await response.blob();
        const pt = await encryptionService.decryptBlob(
          raw,
          key
        );

        if (!dead) {
          objectUrl = URL.createObjectURL(pt);
          setSrc(objectUrl);
        }
      } catch {
        if (!dead) setSrc(null);
      }
    })();

    return () => {
      dead = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [url, key]);

  return src;
}

/* =========================================================
   AUDIO / CAPACITOR
   ========================================================= */

const audioCtx = {
  _ctx: null,

  get() {
    if (!this._ctx) {
      const Ctx =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!Ctx) return null;

      this._ctx = new Ctx();
    }

    if (this._ctx.state === "suspended") {
      this._ctx.resume().catch(() => {});
    }

    return this._ctx;
  },
};

const isCapacitorNative = () =>
  !!window.Capacitor?.isNativePlatform?.();

const CAP_FS = "@capacitor/filesystem";
const CAP_MEDIA = "@capacitor-community/media";

async function nativeFileToBlob(fp, mime) {
  const { Filesystem } = await import(CAP_FS);

  const r = await Filesystem.readFile({
    path: fp,
  });

  const raw = atob(r.data);

  const a = new Uint8Array(raw.length);

  for (let i = 0; i < raw.length; i++) {
    a[i] = raw.charCodeAt(i);
  }

  return new Blob([a], {
    type: mime,
  });
}

/* =========================================================
   OFFLINE CHAT MEDIA STORAGE
   ========================================================= */

const CHAT_OFFLINE_MEDIA_DB = "mintza-chat-offline-media";
const CHAT_OFFLINE_MEDIA_STORE = "media";
let chatOfflineMediaDbPromise = null;

function openChatOfflineMediaDB() {
  if (chatOfflineMediaDbPromise) {
    return chatOfflineMediaDbPromise;
  }

  chatOfflineMediaDbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is unavailable"));
      return;
    }

    const request = window.indexedDB.open(
      CHAT_OFFLINE_MEDIA_DB,
      1
    );

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(CHAT_OFFLINE_MEDIA_STORE)) {
        db.createObjectStore(CHAT_OFFLINE_MEDIA_STORE, {
          keyPath: "key",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(
      request.error || new Error("Unable to open offline media storage")
    );
    request.onblocked = () => reject(
      new Error("Offline media storage upgrade is blocked")
    );
  }).catch((error) => {
    chatOfflineMediaDbPromise = null;
    throw error;
  });

  return chatOfflineMediaDbPromise;
}

async function putChatOfflineMedia(key, blob) {
  if (!(blob instanceof Blob)) {
    throw new Error("Offline media must be a Blob");
  }

  const db = await openChatOfflineMediaDB();
  const transaction = db.transaction(
    CHAT_OFFLINE_MEDIA_STORE,
    "readwrite"
  );

  transaction.objectStore(CHAT_OFFLINE_MEDIA_STORE).put({
    key,
    blob,
  });

  await new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(
      transaction.error || new Error("Unable to save offline media")
    );
    transaction.onabort = () => reject(
      transaction.error || new Error("Offline media save was aborted")
    );
  });
}

async function getChatOfflineMedia(key) {
  const db = await openChatOfflineMediaDB();
  const transaction = db.transaction(
    CHAT_OFFLINE_MEDIA_STORE,
    "readonly"
  );
  const request = transaction
    .objectStore(CHAT_OFFLINE_MEDIA_STORE)
    .get(key);

  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(
      request.result?.blob || null
    );
    request.onerror = () => reject(
      request.error || new Error("Unable to read offline media")
    );
  });
}

async function deleteChatOfflineMedia(key) {
  const db = await openChatOfflineMediaDB();
  const transaction = db.transaction(
    CHAT_OFFLINE_MEDIA_STORE,
    "readwrite"
  );

  transaction.objectStore(CHAT_OFFLINE_MEDIA_STORE).delete(key);

  await new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(
      transaction.error || new Error("Unable to delete offline media")
    );
    transaction.onabort = () => reject(
      transaction.error || new Error("Offline media deletion was aborted")
    );
  });
}

/* =========================================================
   THEME
   ========================================================= */

const T = {
  bgDarkest: "#111214",
  bgDark: "#1E1F22",
  bgMid: "#2B2D31",
  bgCard: "#2F3136",
  bgCardHover: "#363840",
  bgInput: "#383A40",

  accentFrom: "#00D6A0",
  accentTo: "#00B98B",
  accentMid: "#00C99A",
  accentGlow: "rgba(0,214,160,0.16)",

  textPrimary: "#F2F3F5",
  textSecondary: "#B5BAC1",
  textMuted: "#6D6F78",
  textDim: "#4E5058",

  border: "rgba(255,255,255,0.06)",
  borderFocus: "rgba(0,214,160,0.55)",

  green: "#23A559",
  red: "#F23F43",
  yellow: "#F0B232",
};

/* =========================================================
   SUB COMPONENTS
   ========================================================= */

const DateSeparator = ({ label }) => (
  <div className="flex items-center justify-center w-full py-3 px-4">
    <div className="flex items-center gap-3 w-full max-w-[320px]">
      <div
        className="flex-1 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${T.border})`,
        }}
      />

      <span
        className="text-[11px] font-semibold tracking-wide uppercase shrink-0"
        style={{ color: T.textMuted }}
      >
        {label}
      </span>

      <div
        className="flex-1 h-px"
        style={{
          background: `linear-gradient(90deg, ${T.border}, transparent)`,
        }}
      />
    </div>
  </div>
);

const UnreadBanner = ({ count }) => (
  <div className="flex items-center justify-center w-full py-2 px-4">
    <div
      className="flex items-center gap-2 px-4 py-1.5 rounded-full text-[12px] font-bold text-white"
      style={{
        background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
        boxShadow: `0 4px 16px ${T.accentGlow}`,
      }}
    >
      <ArrowDown size={13} />

      {count} New Message{count !== 1 ? "s" : ""}
    </div>
  </div>
);

const EliteAlertBanner = ({ alert, onDismiss }) => {
  if (!alert) return null;

  return (
    <div
      className="absolute top-3 left-3 right-3 z-40 flex items-center gap-3 p-3.5 rounded-xl text-white animate-fade-in"
      style={{
        background: `linear-gradient(135deg, ${T.red}, #E0245E)`,
      }}
    >
      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
        <ScreenshotIcon size={16} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-bold">
          Security Alert
        </p>

        <p className="text-[11px] opacity-80 truncate">
          {alert.message || "Someone took a screenshot."}
        </p>
      </div>

      <button
        onClick={onDismiss}
        className="p-1 rounded-full hover:bg-white/20 transition shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
};

const SuspensionBanner = ({ restrictions, onDismiss }) => {
  if (
    !restrictions.suspendedUntil &&
    !restrictions.isBanned
  ) {
    return null;
  }

  const isPerm =
    restrictions.isBanned ||
    restrictions.suspendedUntil === "Permanent";

  const dur = isPerm
    ? "Permanent"
    : restrictions.warningCount >= 5
      ? "10 Weeks"
      : "2 Weeks";

  return (
    <div
      className="absolute bottom-14 left-3 right-3 z-40 p-3.5 rounded-xl border animate-fade-in"
      style={{
        background: T.bgDark,
        borderColor: `${T.red}40`,
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: `${T.red}20`,
            color: T.red,
          }}
        >
          <Ban size={16} />
        </div>

        <div className="flex-1 min-w-0">
          <p
            className="text-[13px] font-bold"
            style={{ color: T.red }}
          >
            {isPerm
              ? "Account Banned"
              : "Messaging Suspended"}
          </p>

          <p
            className="text-[11px] mt-0.5"
            style={{ color: T.textMuted }}
          >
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
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          className="w-[5px] h-[5px] rounded-full animate-bounce"
          style={{
            background: T.accentMid,
            animationDelay: `${d}ms`,
            animationDuration: "1.1s",
          }}
        />
      ))}
    </div>

    <span
      className="text-[12px] italic"
      style={{ color: T.textMuted }}
    >
      <span style={{ color: T.textSecondary }}>
        {name}
      </span>{" "}
      is typing
      <span className="animate-pulse">...</span>
    </span>
  </div>
);

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = [
    "😀",
    "😂",
    "😍",
    "🥰",
    "😎",
    "🤔",
    "👍",
    "👎",
    "🔥",
    "❤️",
    "🎉",
    "✨",
    "💯",
    "👀",
    "🙏",
    "💪",
    "😭",
    "😡",
    "🤯",
    "🥳",
    "😴",
    "🤒",
    "🤢",
    "👻",
    "💩",
    "🫡",
    "🤝",
    "💕",
    "🥺",
    "😏",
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
    {
      icon: ImageIcon,
      label: "Photo",
      color: "#4F46E5",
    },
    {
      icon: ScreenshotIcon,
      label: "Camera",
      color: "#7C3AED",
    },
    {
      icon: Film,
      label: "GIF",
      color: "#EC4899",
    },
    {
      icon: BarChart3,
      label: "Poll",
      color: "#F59E0B",
    },
  ];

  return (
    <div
      className="absolute bottom-14 left-2 z-50 p-2 rounded-xl shadow-2xl animate-scale-in"
      style={{
        background: T.bgMid,
        border: `1px solid ${T.border}`,
      }}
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
            style={{
              background: `${item.color}20`,
              color: item.color,
            }}
          >
            <item.icon size={16} />
          </div>

          <span
            className="text-[13px] font-medium"
            style={{ color: T.textPrimary }}
          >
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
      question: q.trim(),
      options: v,
      duration: dur,
      voters: {},
      totalVotes: 0,
    });

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
    >
      <div
        className="p-5 rounded-2xl max-w-md w-full mx-auto shadow-2xl animate-scale-in"
        style={{
          background: T.bgMid,
          border: `1px solid ${T.border}`,
        }}
      >
        <h3
          className="text-lg font-bold mb-5 flex items-center gap-2"
          style={{ color: T.textPrimary }}
        >
          <BarChart3
            size={18}
            style={{ color: T.accentMid }}
          />
          Create Poll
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
        />

        <div className="space-y-2 mb-4">
          {opts.map((opt, i) => (
            <div
              key={i}
              className="flex items-center gap-2"
            >
              <CircleDot
                size={12}
                style={{ color: T.textDim }}
              />

              <input
                value={opt}
                onChange={(e) => {
                  const next = [...opts];
                  next[i] = e.target.value;
                  setOpts(next);
                }}
                placeholder={`Option ${i + 1}`}
                maxLength={150}
                className="flex-1 rounded-lg p-2.5 text-sm border outline-none transition"
                style={{
                  background: T.bgInput,
                  borderColor: T.border,
                  color: T.textPrimary,
                }}
              />

              {opts.length > 2 && (
                <button
                  onClick={() =>
                    setOpts(
                      opts.filter(
                        (_, idx) => idx !== i
                      )
                    )
                  }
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
          onClick={() =>
            opts.length < 10 &&
            setOpts([...opts, ""])
          }
          className="text-sm flex items-center gap-1.5 mb-5 transition"
          style={{ color: T.accentMid }}
        >
          <Plus size={15} />
          Add Option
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
                      borderColor: "transparent",
                      color: "white",
                    }
                  : {
                      borderColor: T.border,
                      color: T.textMuted,
                    }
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
            style={{
              background: T.bgCard,
              color: T.textMuted,
            }}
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
    </div>
  );
};

const ForwardModal = ({
  onClose,
  contacts,
  onForward,
}) => {
  const [sel, setSel] = useState([]);
  const [search, setSearch] = useState("");

  const filtered = contacts.filter((c) =>
    String(c.name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.7)" }}
    >
      <div
        className="w-full max-w-md max-h-[80vh] rounded-2xl flex flex-col shadow-2xl animate-scale-in"
        style={{
          background: T.bgDark,
          border: `1px solid ${T.border}`,
        }}
      >
        <div
          className="flex items-center justify-between p-4 border-b shrink-0"
          style={{ borderColor: T.border }}
        >
          <h2
            className="text-lg font-bold"
            style={{ color: T.textPrimary }}
          >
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
              placeholder="Search..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="w-full rounded-lg py-2.5 pl-9 pr-3 text-sm outline-none transition"
              style={{
                background: T.bgInput,
                color: T.textPrimary,
                border: `1px solid ${T.border}`,
              }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filtered.map((c) => {
            const selected = sel.includes(c.id);

            return (
              <div
                key={c.id}
                onClick={() =>
                  setSel((p) =>
                    p.includes(c.id)
                      ? p.filter(
                          (x) => x !== c.id
                        )
                      : [...p, c.id]
                  )
                }
                className="flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all"
                style={{
                  background: selected
                    ? T.accentGlow
                    : "transparent",
                  border: selected
                    ? `1px solid ${T.accentMid}40`
                    : "1px solid transparent",
                }}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={c.avatar}
                    className="w-10 h-10 rounded-full object-cover"
                    alt=""
                  />

                  <span
                    className="text-sm font-medium"
                    style={{ color: T.textPrimary }}
                  >
                    {c.name}
                  </span>
                </div>

                {selected ? (
                  <CheckCircle2
                    size={20}
                    style={{ color: T.accentMid }}
                  />
                ) : (
                  <div
                    className="w-5 h-5 rounded-full"
                    style={{
                      border: `1.5px solid ${T.textDim}`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div
          className="p-4 border-t shrink-0"
          style={{ borderColor: T.border }}
        >
          <button
            onClick={() => {
              if (!sel.length) return;

              onForward(sel);
              onClose();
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
            Send to {sel.length} chat
            {sel.length !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </div>
  );
};

const MediaThumb = ({ url, type, chatKey }) => {
  const src = useSecureMedia(url, chatKey);

  if (!src) {
    return (
      <div
        className="aspect-square rounded-lg"
        style={{ background: T.bgCard }}
      />
    );
  }

  if (type === "video") {
    return (
      <video
        src={src}
        className="w-full h-full object-cover"
        muted
        playsInline
      />
    );
  }

  return (
    <img
      src={src}
      className="w-full h-full object-cover"
      alt=""
      loading="lazy"
    />
  );
};

const ChatSettingsModal = ({
  chat,
  otherUser,
  messages,
  chatKey,
  muted,
  blocked,
  onToggleMute,
  onToggleBlock,
  onClearChat,
  onClose,
  onViewProfile,
}) => {
  const [confirmBlock, setConfirmBlock] =
    useState(false);

  const media = useMemo(
    () =>
      messages
        .filter(
          (m) =>
            !m._type &&
            ["image", "gif", "video"].includes(
              m.type
            ) &&
            (m.media_url ||
              (m.content &&
                /^https?:/.test(m.content)))
        )
        .map((m) => ({
          type: m.type,
          url: m.media_url || m.content,
        }))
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
        <div
          className="h-32 flex flex-col items-center justify-center pt-4 shrink-0"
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
              src={chat.avatar}
              className="w-full h-full rounded-full object-cover border-4"
              style={{ borderColor: T.bgDark }}
              alt=""
            />
          </div>
        </div>

        <div
          className="py-3 text-center border-b shrink-0"
          style={{ borderColor: T.border }}
        >
          <h2
            className="text-xl font-bold"
            style={{ color: T.textPrimary }}
          >
            {chat.name || "Chat"}
          </h2>

          <p
            className="text-[11px] mt-1"
            style={{ color: T.textMuted }}
          >
            {chat.type === "group"
              ? `${chat.participants.length + 1} members`
              : otherUser?.username
                ? `@${otherUser.username}`
                : "Private chat"}
          </p>
        </div>

        <div className="overflow-y-auto flex-1">
          <p
            className="text-[11px] font-bold uppercase tracking-wide px-4 pt-4 pb-2"
            style={{ color: T.textMuted }}
          >
            Media ({media.length})
          </p>

          {media.length === 0 ? (
            <p
              className="text-[12px] px-4 pb-2"
              style={{ color: T.textDim }}
            >
              No photos or videos shared yet
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1 px-3 pb-2">
              {media.map((m, i) => (
                <div
                  key={`${m.url}-${i}`}
                  onClick={() =>
                    window.open(m.url, "_blank")
                  }
                  className="aspect-square rounded-lg overflow-hidden cursor-pointer"
                  style={{ background: T.bgCard }}
                >
                  <MediaThumb
                    url={m.url}
                    type={m.type}
                    chatKey={chatKey}
                  />
                </div>
              ))}
            </div>
          )}

          {links.length > 0 && (
            <>
              <p
                className="text-[11px] font-bold uppercase tracking-wide px-4 pt-3 pb-2"
                style={{ color: T.textMuted }}
              >
                Links
              </p>

              {links.map((m, i) => {
                const match = m.content.match(
                  /https?:\/\/[^\s]+/
                );

                if (!match) return null;

                const url = match[0];

                return (
                  <button
                    key={`${url}-${i}`}
                    onClick={() =>
                      window.open(url, "_blank")
                    }
                    className="w-full text-left px-4 py-2 text-[12px] truncate transition hover:bg-white/5"
                    style={{ color: T.accentMid }}
                  >
                    {url}
                  </button>
                );
              })}
            </>
          )}

          <div className="px-4 pt-4 pb-2 space-y-1">
            <button
              onClick={onToggleMute}
              className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl transition hover:bg-white/5"
            >
              <span
                className="text-sm"
                style={{ color: T.textPrimary }}
              >
                Mute notifications
              </span>

              <div
                className="w-10 h-[22px] rounded-full p-0.5 transition"
                style={{
                  background: muted
                    ? T.accentMid
                    : T.bgInput,
                }}
              >
                <div
                  className="w-[18px] h-[18px] rounded-full bg-white transition-transform"
                  style={{
                    transform: muted
                      ? "translateX(18px)"
                      : "none",
                  }}
                />
              </div>
            </button>
          </div>

          <div className="px-4 py-3 space-y-2">
            {onViewProfile && (
              <button
                onClick={onViewProfile}
                className="w-full py-2.5 rounded-xl text-sm font-bold text-white transition hover:brightness-110"
                style={{
                  background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                }}
              >
                View Profile
              </button>
            )}

            <button
              onClick={onClearChat}
              className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
              style={{
                background: T.bgCard,
                color: T.textMuted,
              }}
            >
              Clear chat (this device)
            </button>

            {blocked ? (
              <button
                onClick={onToggleBlock}
                className="w-full py-2.5 rounded-xl text-sm font-bold transition hover:brightness-110"
                style={{
                  background: `${T.green}20`,
                  color: T.green,
                }}
              >
                Unblock {chat.name}
              </button>
            ) : confirmBlock ? (
              <div
                className="rounded-xl p-3"
                style={{
                  background: `${T.red}15`,
                  border: `1px solid ${T.red}30`,
                }}
              >
                <p
                  className="text-[12px] mb-2"
                  style={{ color: T.red }}
                >
                  Block {chat.name}? They won't be able
                  to message you.
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setConfirmBlock(false)
                    }
                    className="flex-1 py-2 rounded-lg text-[12px]"
                    style={{
                      background: T.bgCard,
                      color: T.textMuted,
                    }}
                  >
                    Cancel
                  </button>

                  <button
                    onClick={() => {
                      setConfirmBlock(false);
                      onToggleBlock();
                    }}
                    className="flex-1 py-2 rounded-lg text-[12px] font-bold text-white"
                    style={{
                      background: T.red,
                    }}
                  >
                    Block
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setConfirmBlock(true)}
                className="w-full py-2.5 rounded-xl text-sm font-bold transition hover:brightness-110"
                style={{
                  background: `${T.red}15`,
                  color: T.red,
                }}
              >
                Block {chat.name}
              </button>
            )}
          </div>
        </div>

        <div className="p-4 pt-2 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-sm font-medium transition hover:brightness-110"
            style={{
              background: T.bgCard,
              color: T.textMuted,
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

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
    style={{
      background: T.bgDarkest,
      borderColor: T.border,
    }}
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
          <ChevronUp
            size={16}
            style={{ color: T.textSecondary }}
          />
        </button>

        <button
          onClick={onNext}
          disabled={resultCount === 0}
          className="p-1 rounded hover:bg-white/5 disabled:opacity-20 transition"
        >
          <ChevronDown
            size={16}
            style={{ color: T.textSecondary }}
          />
        </button>
      </div>
    )}

    <button
      onClick={onClose}
      className="p-1 rounded hover:bg-white/5 transition shrink-0"
    >
      <XCircle
        size={16}
        style={{ color: T.textMuted }}
      />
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
  const [showReadBy, setShowReadBy] = useState(false);

  if (!message) return null;

  const own = message.fromSelf;

  const actions = [
    ...(own
      ? [
          {
            icon: Edit2,
            label: "Edit",
            color: T.accentMid,
            action: onEdit,
          },
        ]
      : []),

    ...(own && isGroup
      ? [
          {
            icon: Eye,
            label: "Read by",
            color: T.accentMid,
            action: () => setShowReadBy(true),
            keepOpen: true,
          },
        ]
      : []),

    {
      icon: Reply,
      label: "Reply",
      color: "#3B82F6",
      action: onReply,
    },

    ...(isGroup
      ? [
          {
            icon: Pin,
            label: message.isPinned
              ? "Unpin"
              : "Pin",
            color: T.yellow,
            action: onPin,
          },
        ]
      : []),

    {
      icon: Share,
      label: "Forward",
      color: T.green,
      action: onForward,
    },

    ...(own
      ? [
          {
            icon: Trash2,
            label: "Delete",
            color: T.red,
            action: onDelete,
          },
        ]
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
        {["❤️", "😂", "😮", "🔥", "😢", "😡"].map(
          (em) => (
            <button
              key={em}
              onClick={() => onReact(em)}
              className="text-xl p-1 rounded hover:bg-white/5 transition active:scale-90"
            >
              {em}
            </button>
          )
        )}
      </div>

      {!showReadBy && actions.map((a, i) => (
        <button
          key={i}
          onClick={(event) => {
            event.stopPropagation();
            if (!a.keepOpen) onClose();
            a.action();
          }}
          className="flex items-center gap-2.5 w-full px-3 py-2 text-left text-[13px] font-medium transition hover:bg-white/5"
          style={{ color: T.textPrimary }}
        >
          <a.icon
            size={15}
            style={{ color: a.color }}
          />

          {a.label}
        </button>
      ))}

      {showReadBy && (
        <div className="px-3 py-2 min-w-[220px] max-w-[280px]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-sm font-semibold" style={{ color: T.textPrimary }}>
              Read by
            </span>
            <button
              onClick={(event) => {
                event.stopPropagation();
                setShowReadBy(false);
              }}
              className="text-xs px-2 py-1 rounded hover:bg-white/10"
              style={{ color: T.textSecondary }}
            >
              Back
            </button>
          </div>

          {Array.isArray(message.read_by) && message.read_by.length > 0 ? (
            <div className="max-h-56 overflow-y-auto space-y-2">
              {message.read_by.map((reader, index) => {
                const readDate = reader.readAt
                  ? new Date(reader.readAt)
                  : null;
                const readTime = readDate && !Number.isNaN(readDate.getTime())
                  ? readDate.toLocaleString()
                  : "Time unavailable";

                return (
                  <div
                    key={`${reader.userId ?? reader.username ?? "reader"}-${index}`}
                    className="flex flex-col gap-0.5 py-1 border-b last:border-b-0"
                    style={{ borderColor: T.border }}
                  >
                    <span className="text-[13px] font-medium" style={{ color: T.textPrimary }}>
                      {reader.username || "Unknown user"}
                    </span>
                    <span className="text-[11px]" style={{ color: T.textSecondary }}>
                      {readTime}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs py-2" style={{ color: T.textSecondary }}>
              No one has read this message yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/* =========================================================
   VIRTUAL LIST
   ========================================================= */

const ListOuter = React.forwardRef(
  (props, ref) => (
    <div
      {...props}
      ref={ref}
      style={{
        ...props.style,
        overflowX: "hidden",
        overflowY: "auto",
        scrollbarWidth: "thin",
        scrollbarColor:
          "rgba(255,255,255,0.08) transparent",
      }}
    />
  )
);

const ListInner = React.forwardRef(
  (props, ref) => (
    <div
      {...props}
      ref={ref}
      style={{
        ...props.style,
        padding: "8px 0",
      }}
    />
  )
);

const ChatRow = ({ index, style, data }) => {
  const rowRef = useRef(null);
  const lpTimer = useRef(null);

  const msg = data.messages[index];

  useEffect(() => {
    if (!rowRef.current || !msg) return;

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const h = Math.ceil(
          e.contentRect.height
        );

        data.setRowH(index, h);
      }
    });

    ro.observe(rowRef.current);

    return () => {
      ro.disconnect();

      if (lpTimer.current) {
        clearTimeout(lpTimer.current);
        lpTimer.current = null;
      }
    };
  }, [
    msg?.content,
    msg?.type,
    msg?._type,
    msg?._isFirstInGroup,
    index,
    data.setRowH,
  ]);

  const onRowTouchStart = useCallback(
    (e) => {
      if (msg?._type) return;

      if (lpTimer.current) {
        clearTimeout(lpTimer.current);
      }

      lpTimer.current = setTimeout(() => {
        const touch = e.touches?.[0];

        if (!touch) return;

        data.openCtx(
          {
            clientX: touch.clientX,
            clientY: touch.clientY,
            preventDefault: () => {},
          },
          msg.id
        );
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

      if (!msg?._type) {
        data.openCtx(e, msg.id);
      }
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
    secureKey: data.chatKey,
    onLongPress: () => {},
    onVote: (msgId, optIdx) =>
      data.handleVote(msgId, optIdx),
    onOpenSnap: (snap) => data.setSelectedSnap?.(snap),
  };

  const rowEvents = {
    onTouchStart: onRowTouchStart,
    onTouchEnd: onRowTouchEnd,
    onTouchCancel: onRowTouchEnd,
    onTouchMove: onRowTouchMove,
    onContextMenu: onRowCtx,
  };

  if (isOwn) {
    return (
      <div
        ref={rowRef}
        style={style}
        {...rowEvents}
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
        {...rowEvents}
        className="px-4 py-[2px]"
      >
        <div className="flex items-end gap-2.5">
          <div
            className="w-9 h-9 rounded-full overflow-hidden shrink-0"
            style={{
              background: T.bgCard,
              marginBottom: 20,
            }}
          >
            <img
              src={data.chatAvatar}
              className="w-full h-full object-cover"
              alt=""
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
      {...rowEvents}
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

const MAX_REC = 5 * 60 * 1000;

/* =========================================================
   CHAT MODULE
   ========================================================= */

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
    (location.state?.userId != null
      ? String(location.state.userId)
      : null);

  /* -------------------------------------------------------
     Refs
  ------------------------------------------------------- */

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

  const chatKeyRef = useRef(null);

  const blockedRef = useRef(false);
  const isEliteRef = useRef(false);

  const sentMsgIdsRef = useRef(new Set());

  /*
   * temp ID -> real server ID
   */
  const pendingOptRef = useRef(new Map());

  const statusRef = useRef(new Map());

  /*
   * Prevent two reconnect handlers from processing
   * the same offline queue at the same time.
   */
  const processingQueueRef = useRef(false);

  /*
   * Prevent duplicate audio starts caused by rapid
   * mouse/touch events.
   */
  const audioStartingRef = useRef(false);

  /*
   * Keep the latest socket chat ID available to handlers.
   */
  const socketChatIdRef = useRef(null);

  /* -------------------------------------------------------
     State
  ------------------------------------------------------- */

  const [ctxMenu, setCtxMenu] = useState({
    v: false,
    id: "",
    x: 0,
    y: 0,
  });

  const [replyingTo, setReplyingTo] =
    useState(null);

  const [activeCall, setActiveCall] =
    useState(null);

  const [currentUser, setCurrentUser] =
    useState(null);

  const [messages, setMessages] = useState([]);

  const [isLoading, setIsLoading] =
    useState(true);

  const [eliteAlert, setEliteAlert] =
    useState(null);

  const [isConnected, setIsConnected] =
    useState(false);

  const [listHeight, setListHeight] =
    useState(400);

  const [hasMore, setHasMore] =
    useState(true);

  const [newMsg, setNewMsg] =
    useState("");

  const [showEmoji, setShowEmoji] =
    useState(false);

  const [showGif, setShowGif] =
    useState(false);

const [selectedSnap, setSelectedSnap] = useState(null);

  const [showGallery, setShowGallery] =
    useState(false);

  const [showCam, setShowCam] =
    useState(false);

  const [showSettings, setShowSettings] =
    useState(false);

  const [showPoll, setShowPoll] =
    useState(false);

  const [showForward, setShowForward] =
    useState(false);

  const [showAttach, setShowAttach] =
    useState(false);

  const [contacts, setContacts] =
    useState([]);

  const [msgToForward, setMsgToForward] =
    useState(null);

  const [recVid, setRecVid] =
    useState(false);

  const [recDur, setRecDur] =
    useState(0);

  const [recAud, setRecAud] =
    useState(false);

  const [audDur, setAudDur] =
    useState(0);

  const [restrictions, setRestrictions] =
    useState({
      canSendMedia: true,
      suspendedUntil: null,
      warningCount: 0,
      isBanned: false,
    });

  const [snapModalOpen, setSnapModalOpen] = useState(false);


  const [isMinor, setIsMinor] =
    useState(false);

  const [isElite, setIsElite] =
    useState(false);

  const [realChatId, setRealChatId] =
    useState(propChatId);

  const [meId, setMeId] =
    useState(null);

  const [otherUser, setOtherUser] =
    useState(null);

  const [otherUsers, setOtherUsers] =
    useState([]);

  const [error, setError] =
    useState("");

  const [flash, setFlash] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);

  const [isTyping, setIsTyping] =
    useState(false);

  const [draftOk, setDraftOk] =
    useState(false);

  const [searchMode, setSearchMode] =
    useState(false);

  const [searchQuery, setSearchQuery] =
    useState("");

  const [searchIdx, setSearchIdx] =
    useState(0);

  const [unreadIdx, setUnreadIdx] =
    useState(-1);

  const [showJump, setShowJump] =
    useState(false);

  const [editingPhoto, setEditingPhoto] =
    useState(null);

  const [previewMedia, setPreviewMedia] =
    useState(null);

  const [chatKey, setChatKey] =
    useState(null);

  const [blocked, setBlocked] =
    useState(false);

  const [muted, setMuted] =
    useState(false);

  const [viewportHeight, setViewportHeight] =
    useState(null);

  /* -------------------------------------------------------
     Small helpers
  ------------------------------------------------------- */

  const flashError = useCallback((msg) => {
    setFlash(msg);

    window.setTimeout(() => {
      setFlash("");
    }, 3000);
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;

    const updateViewportHeight = () => {
      setViewportHeight(
        Math.round(viewport?.height || window.innerHeight)
      );
    };

    updateViewportHeight();
    window.addEventListener("resize", updateViewportHeight);
    viewport?.addEventListener("resize", updateViewportHeight);

    return () => {
      window.removeEventListener("resize", updateViewportHeight);
      viewport?.removeEventListener("resize", updateViewportHeight);
    };
  }, []);

  useEffect(() => {
    blockedRef.current = blocked;
  }, [blocked]);

  useEffect(() => {
    isEliteRef.current = isElite;
  }, [isElite]);

  useEffect(() => {
    if (meId != null) {
      meIdRef.current = meId;
      setCurrentUser({ id: meId });
    }
  }, [meId]);

  useEffect(() => {
    realChatIdRef.current = realChatId;
    socketChatIdRef.current = realChatId;
  }, [realChatId]);

  const chat = useMemo(
    () => ({
      id: realChatId,
      name:
        propChatName ||
        otherUser?.username ||
        "Chat",
      avatar:
        propChatAvatar ||
        otherUser?.profile_url ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          propChatName ||
            otherUser?.username ||
            "Chat"
        )}`,
      type: propChatType || "private",
      snapStreak: otherUser?.snapStreak ?? otherUser?.snap_streak ?? 0,
      snapStreakExpiresAt: otherUser?.snapStreakExpiresAt ?? null,
      participants: otherUsers,
    }),
    [
      realChatId,
      propChatName,
      propChatAvatar,
      propChatType,
      otherUser,
      otherUsers,
    ]
  );

  // Streak values are read from server-provided chat/user data when available.
  // Never calculate the authoritative streak from the local device clock.
  const snapStreak = Number(
    chat?.snapStreak ?? chat?.streak ?? chat?.snap_streak ?? otherUser?.snapStreak ?? otherUser?.snap_streak ?? 0
  ) || 0;
  const streakExpiresAt =
    chat?.snapStreakExpiresAt ?? chat?.streakExpiresAt ?? chat?.streak_expires_at ?? otherUser?.snapStreakExpiresAt ?? null;
  const streakExpiryMs = streakExpiresAt ? new Date(streakExpiresAt).getTime() : 0;
  const streakAtRisk = Boolean(
    snapStreak > 0 && streakExpiryMs > Date.now() && streakExpiryMs - Date.now() < 4 * 60 * 60 * 1000
  );

  /* -------------------------------------------------------
     Reset state when chat changes
  ------------------------------------------------------- */

  useEffect(() => {
    sentMsgIdsRef.current.clear();
    pendingOptRef.current.clear();
    statusRef.current.clear();

    rowH.current = {};

    prevCountRef.current = 0;

    atBottomRef.current = true;

    chatKeyRef.current = null;

    setChatKey(null);
    setMessages([]);
    setHasMore(true);
    setError("");

    if (listRef.current) {
      listRef.current.resetAfterIndex(0, true);
    }
  }, [realChatId]);

  /* -------------------------------------------------------
     Draft
  ------------------------------------------------------- */

  useEffect(() => {
    if (!chat.id) return;

    const saved = localStorage.getItem(
      `draft_${chat.id}`
    );

    setNewMsg(saved || "");
    setDraftOk(true);
  }, [chat.id]);

  useEffect(() => {
    if (!draftOk || !chat.id) return;

    if (newMsg.trim()) {
      localStorage.setItem(
        `draft_${chat.id}`,
        newMsg
      );
    } else {
      localStorage.removeItem(
        `draft_${chat.id}`
      );
    }
  }, [newMsg, chat.id, draftOk]);

  /* -------------------------------------------------------
     Block / mute
  ------------------------------------------------------- */

  useEffect(() => {
    if (!realChatId) return;

    setBlocked(
      localStorage.getItem(
        `blocked_${realChatId}`
      ) === "1"
    );

    setMuted(
      localStorage.getItem(
        `muted_${realChatId}`
      ) === "1"
    );
  }, [realChatId]);

  const toggleBlock = useCallback(async () => {
    const next = !blocked;

    setBlocked(next);

    if (next) {
      localStorage.setItem(
        `blocked_${realChatId}`,
        "1"
      );
    } else {
      localStorage.removeItem(
        `blocked_${realChatId}`
      );
    }

    try {
      await api.post(
        `/api/users/${
          otherUser?.id ?? "me"
        }/${next ? "block" : "unblock"}`,
        {
          chatId: realChatId,
        }
      );
    } catch {
      // Local block state remains even if server request fails.
    }
  }, [blocked, realChatId, otherUser?.id]);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;

      localStorage.setItem(
        `muted_${realChatId}`,
        next ? "1" : "0"
      );

      return next;
    });
  }, [realChatId]);

  const clearChatLocal = useCallback(() => {
    setMessages([]);
    setShowSettings(false);
    rowH.current = {};
    listRef.current?.resetAfterIndex(0, true);
  }, []);

  /* -------------------------------------------------------
     Crypto key
  ------------------------------------------------------- */

  const resolveChatKey = useCallback(
    async (cid) => {
      if (chatKeyRef.current) {
        return chatKeyRef.current;
      }

      try {
        const d = await api.get(
          `/api/chats/${cid}/keys`
        );

        if (d.publicKey) {
          const k =
            await encryptionService.getChatKey(
              String(cid),
              d.publicKey
            );

          if (k) {
            chatKeyRef.current = k;
            setChatKey(k);
          }

          return k;
        }
      } catch {
        // Encryption is allowed to fail without breaking the chat.
      }

      return null;
    },
    []
  );

  const normalizeServerMsg = useCallback(
    async (raw, key) => ({
      ...raw,

      fromSelf:
        Number(raw.sender_id) ===
        Number(meIdRef.current),

      is_read: !!raw.is_read,

      status: raw.is_read ? "seen" : "sent",

      reactions: raw.reactions || {},

      content:
        raw.type === "text"
          ? await encryptionService.decrypt(
              raw.content,
              key
            )
          : raw.content,
    }),
    []
  );

  /* -------------------------------------------------------
     Fetch messages
  ------------------------------------------------------- */

  const fetchMessages = useCallback(
    async (ident) => {
      const d = await api.get(
        `/api/chats/${ident}/messages`
      );

      const cid = d.chatId ?? ident;

      if (d.meId != null) {
        meIdRef.current = d.meId;
        setMeId(d.meId);
      }

      const fetchedOtherUsers = Array.isArray(d.otherUsers)
        ? d.otherUsers
        : d.otherUser
          ? [d.otherUser]
          : [];

      setOtherUsers(fetchedOtherUsers);
      setOtherUser(d.otherUser || fetchedOtherUsers[0] || null);

      if (
        String(cid) !==
        String(realChatIdRef.current)
      ) {
        realChatIdRef.current = cid;
        socketChatIdRef.current = cid;
        setRealChatId(cid);
      }

      const key =
        chatKeyRef.current ||
        (await resolveChatKey(String(cid)));

      const list = await Promise.all(
        (d.messages || []).map((m) =>
          normalizeServerMsg(m, key)
        )
      );

      list.sort(
        (a, b) =>
          new Date(a.timestamp) -
          new Date(b.timestamp)
      );

      setMessages((prev) => {
        const pending = prev.filter(
          (m) =>
            m.failed ||
            m.isQueued ||
            m.status === "queued" ||
            m.status === "sending"
        );

        const ids = new Set(
          list.map((m) => String(m.id))
        );

        for (const m of list) {
          sentMsgIdsRef.current.add(
            String(m.id)
          );
        }

        /*
         * Keep optimistic messages only when their
         * real server ID has not appeared yet.
         */
        const pendingUnique = pending.filter(
          (m) => {
            const tempId = String(m.id);

            if (ids.has(tempId)) {
              return false;
            }

            const realId =
              pendingOptRef.current.get(
                tempId
              );

            return !(
              realId &&
              ids.has(String(realId))
            );
          }
        );

        return [...list, ...pendingUnique];
      });

      return d;
    },
    [normalizeServerMsg, resolveChatKey]
  );

  const refetchOnVisible = useCallback(() => {
    if (
      document.visibilityState !== "visible" ||
      !realChatIdRef.current
    ) {
      return;
    }

    fetchMessages(
      realChatIdRef.current
    ).catch(() => {});
  }, [fetchMessages]);

  useEffect(() => {
    document.addEventListener(
      "visibilitychange",
      refetchOnVisible
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        refetchOnVisible
      );
    };
  }, [refetchOnVisible]);

  /* -------------------------------------------------------
     Initial load
  ------------------------------------------------------- */

  useEffect(() => {
    if (!identifier) {
      setError(
        "No conversation id — open a profile and tap Message."
      );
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
        await encryptionService.publishIdentity(
          api
        );

        if (cancelled) return;

        await fetchMessages(identifier);

        if (!cancelled) {
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Load failed"
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    identifier,
    reloadKey,
    fetchMessages,
    navigate,
  ]);

  /* -------------------------------------------------------
     Current user restrictions
  ------------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const d = await api.get(
          "/api/users/me"
        );

        if (cancelled) return;

        const u = d.user || d;

        if (u?.status === "banned") {
          setRestrictions((p) => ({
            ...p,
            isBanned: true,
            suspendedUntil: "Permanent",
          }));
        }

        if (u?.dob) {
          const dob = new Date(u.dob);
          const now = new Date();

          let age =
            now.getFullYear() -
            dob.getFullYear();

          const beforeBirthday =
            now.getMonth() < dob.getMonth() ||
            (now.getMonth() ===
              dob.getMonth() &&
              now.getDate() <
                dob.getDate());

          if (beforeBirthday) age--;

          if (age < 18) {
            setIsMinor(true);
          }
        }

        if (u?.is_elite) {
          setIsElite(true);
        }
      } catch {
        // Ignore profile/restriction lookup failure.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /* -------------------------------------------------------
     Process messages
  ------------------------------------------------------- */

  const {
    processedMessages,
    unreadDividerIdx: calcDiv,
  } = useMemo(() => {
    if (!messages.length) {
      return {
        processedMessages: [],
        unreadDividerIdx: -1,
      };
    }

    const lastRead =
      localStorage.getItem(
        `lastRead_${chat.id}`
      );

    const lrt = lastRead
      ? new Date(lastRead).getTime()
      : Infinity;

    /*
     * Count actual unread incoming messages,
     * rather than messages after the first unread one.
     */
    const unreadMessages = messages.filter(
      (m) =>
        !m._type &&
        !m.fromSelf &&
        new Date(m.timestamp).getTime() >
          lrt
    );

    let withDiv = [...messages];

    let firstUnreadIndex = -1;

    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];

      if (
        !m._type &&
        !m.fromSelf &&
        new Date(m.timestamp).getTime() >
          lrt
      ) {
        firstUnreadIndex = i;
        break;
      }
    }

    if (firstUnreadIndex !== -1) {
      withDiv.splice(firstUnreadIndex, 0, {
        _type: "unread-divider",
        _count: unreadMessages.length,
        id: `div-${String(
          messages[firstUnreadIndex]?.id ??
            firstUnreadIndex
        )}`,
        timestamp:
          messages[firstUnreadIndex]?.timestamp,
      });
    }

    const result = [];

    let lastDate = "";
    let lastSender = null;
    let lastTime = 0;

    for (let i = 0; i < withDiv.length; i++) {
      const m = withDiv[i];

      if (m._type) {
        result.push(m);
        lastSender = null;
        lastTime = 0;
        continue;
      }

      const date = new Date(
        m.timestamp
      ).toLocaleDateString();

      if (date !== lastDate) {
        const today =
          new Date().toLocaleDateString();

        const yesterday = new Date(
          Date.now() - 864e5
        ).toLocaleDateString();

        let label;

        if (date === today) {
          label = "Today";
        } else if (date === yesterday) {
          label = "Yesterday";
        } else {
          label = new Date(
            m.timestamp
          ).toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          });
        }

        result.push({
          _type: "date-separator",
          _label: label,
          id: `date-${String(
            m.id ?? i
          )}`,
          timestamp: m.timestamp,
        });

        lastDate = date;
        lastSender = null;
        lastTime = 0;
      }

      const mt = new Date(
        m.timestamp
      ).getTime();

      const same =
        lastSender === m.fromSelf &&
        mt - lastTime < 3e5;

      const first = !same;

      result.push({
        ...m,
        _isFirstInGroup: first,
        _isLastInGroup: false,
      });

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

    for (
      let i = result.length - 1;
      i >= 0;
      i--
    ) {
      if (!result[i]._type) {
        result[i] = {
          ...result[i],
          _isLastInGroup: true,
        };
        break;
      }
    }

    let dividerIndex = -1;

    if (firstUnreadIndex !== -1) {
      dividerIndex = result.findIndex(
        (m) => m._type === "unread-divider"
      );
    }

    return {
      processedMessages: result,
      unreadDividerIdx: dividerIndex,
    };
  }, [messages, chat.id]);

  useEffect(() => {
    setUnreadIdx(calcDiv);
    unreadRef.current = calcDiv;
  }, [calcDiv]);

  /* -------------------------------------------------------
     Search
  ------------------------------------------------------- */

  const searchMatches = useMemo(() => {
    if (
      !searchQuery?.trim() ||
      !searchMode
    ) {
      return [];
    }

    const q =
      searchQuery.trim().toLowerCase();

    const matches = [];

    processedMessages.forEach(
      (msg, i) => {
        if (
          !msg._type &&
          msg.type === "text" &&
          typeof msg.content === "string" &&
          msg.content
            .toLowerCase()
            .includes(q)
        ) {
          matches.push(i);
        }
      }
    );

    return matches;
  }, [
    searchQuery,
    searchMode,
    processedMessages,
  ]);

  useEffect(() => {
    if (!searchMatches.length) {
      setSearchIdx(0);
      return;
    }

    setSearchIdx((current) =>
      Math.min(
        current,
        searchMatches.length - 1
      )
    );
  }, [searchMatches.length]);

  useEffect(() => {
    if (
      searchMatches.length &&
      listRef.current
    ) {
      listRef.current.scrollToItem(
        searchMatches[searchIdx],
        "center"
      );
    }
  }, [searchIdx, searchMatches]);

  /* -------------------------------------------------------
     Typing
  ------------------------------------------------------- */

  const stopTyping = useCallback(() => {
    if (typeTimeoutRef.current) {
      clearTimeout(typeTimeoutRef.current);
      typeTimeoutRef.current = null;
    }

    if (
      socketRef.current?.connected &&
      realChatIdRef.current
    ) {
      socketRef.current.emit(
        "stop-typing",
        {
          chatId: realChatIdRef.current,
        }
      );
    }
  }, []);

  const emitTyping = useCallback(() => {
    if (
      !socketRef.current?.connected ||
      !realChatIdRef.current
    ) {
      return;
    }

    socketRef.current.emit("typing", {
      chatId: realChatIdRef.current,
    });

    if (typeTimeoutRef.current) {
      clearTimeout(typeTimeoutRef.current);
    }

    typeTimeoutRef.current =
      setTimeout(() => {
        stopTyping();
      }, 2500);
  }, [stopTyping]);

  const handleInputChange = useCallback(
    (e) => {
      setNewMsg(e.target.value);
      emitTyping();
    },
    [emitTyping]
  );

  useEffect(() => {
    return () => {
      if (typeTimeoutRef.current) {
        clearTimeout(
          typeTimeoutRef.current
        );
      }
    };
  }, []);

  /* -------------------------------------------------------
     Row sizes
  ------------------------------------------------------- */

  const setRowH = useCallback((i, h) => {
    if (!Number.isFinite(h) || h <= 0) {
      return;
    }

    const rounded = Math.ceil(h);
    const previous = rowH.current[i];

    if (
      !previous ||
      Math.abs(previous - rounded) > 1
    ) {
      rowH.current = {
        ...rowH.current,
        [i]: rounded,
      };

      listRef.current?.resetAfterIndex(
        i,
        false
      );
    }
  }, []);

  const getRowSize = useCallback(
    (i) => {
      const m = processedMessages[i];

      if (!m) return 60;

      if (m._type === "unread-divider") {
        return 44;
      }

      if (m._type === "date-separator") {
        return 52;
      }

      const measured = rowH.current[i];

      if (measured) {
        return measured;
      }

      if (
        m.type === "image" ||
        m.type === "gif"
      ) {
        return 240;
      }

      if (m.type === "video") {
        return 280;
      }

      if (
        m.type === "voice" ||
        m.type === "audio"
      ) {
        return 72;
      }

      if (m.type === "poll") {
        return 180;
      }

      if (
        m.type === "text" &&
        typeof m.content === "string"
      ) {
        const softLines = Math.ceil(
          m.content.length / 32
        );

        const hardLines =
          m.content.split("\n").length;

        const lines = Math.max(
          1,
          softLines,
          hardLines
        );

        return (
          lines * 22 +
          (m._isFirstInGroup ? 20 : 0) +
          24
        );
      }

      return 60;
    },
    [processedMessages]
  );

  /* -------------------------------------------------------
     List container size
  ------------------------------------------------------- */

  useEffect(() => {
    if (!containerRef.current) return;

    const update = () => {
      const h =
        containerRef.current?.getBoundingClientRect()
          .height || 0;

      if (h > 0) {
        setListHeight(Math.floor(h));
      }
    };

    const ro = new ResizeObserver(update);

    ro.observe(containerRef.current);

    update();

    return () => {
      ro.disconnect();
    };
  }, []);

  /* -------------------------------------------------------
     Jump to unread
  ------------------------------------------------------- */

  const jumpToUnread = useCallback(() => {
    const di = unreadRef.current;

    if (
      di === -1 ||
      !listRef.current
    ) {
      return;
    }

    listRef.current.scrollToItem(
      di,
      "start"
    );

    if (messages.length) {
      const newestIncoming = [
        ...messages,
      ]
        .reverse()
        .find((m) => !m.fromSelf);

      if (newestIncoming) {
        localStorage.setItem(
          `lastRead_${chat.id}`,
          newestIncoming.timestamp
        );
      }

      unreadRef.current = -1;
      setUnreadIdx(-1);
      setShowJump(false);
    }
  }, [messages, chat.id]);

  /* -------------------------------------------------------
     Scroll
  ------------------------------------------------------- */

  const handleScroll = useCallback(
    ({
      scrollOffset,
      scrollDirection,
      scrollUpdateWasRequested,
    }) => {
      const el =
        listRef.current?._outerRef;

      if (el) {
        atBottomRef.current =
          el.scrollHeight -
            el.scrollTop -
            el.clientHeight <
          80;
      }

      if (
        scrollDirection === "backward" &&
        scrollOffset < 50 &&
        hasMore
      ) {
        loadMoreRef.current?.();
      }

      const di = unreadRef.current;

      if (
        di !== -1 &&
        !scrollUpdateWasRequested
      ) {
        let offset = 0;

        const count = Math.min(
          di,
          processedMessages.length
        );

        for (let i = 0; i < count; i++) {
          offset += getRowSize(i);
        }

        setShowJump(
          offset >
            scrollOffset + listHeight
        );
      } else if (di === -1) {
        setShowJump(false);
      }
    },
    [
      hasMore,
      processedMessages.length,
      getRowSize,
      listHeight,
    ]
  );

  /* =======================================================
     OFFLINE QUEUE
  ======================================================= */

  const getQueue = useCallback((chatId = chat.id) => {
    if (!chatId) return [];

    try {
      const raw = localStorage.getItem(
        `queue_${chatId}`
      );

      const parsed = raw
        ? JSON.parse(raw)
        : [];

      return Array.isArray(parsed)
        ? parsed
        : [];
    } catch {
      return [];
    }
  }, [chat.id]);

  const saveQueue = useCallback(
    (queue, chatId = chat.id) => {
      if (!chatId) return;

      try {
        if (!queue.length) {
          localStorage.removeItem(
            `queue_${chatId}`
          );
        } else {
          localStorage.setItem(
            `queue_${chatId}`,
            JSON.stringify(queue)
          );
        }
      } catch {
        // Ignore storage errors.
      }
    },
    [chat.id]
  );

  /* =======================================================
     SEND TO SERVER
  ======================================================= */

  const sendToServer = useCallback(
    async (msg, retry = false) => {
      if (!msg) return false;

      // Keep every send tied to the chat where it originated.
      const targetChatId =
        msg.chatId || realChatIdRef.current;

      if (!targetChatId) return false;

      if (blockedRef.current) {
        setMessages((p) =>
          p.map((m) =>
            String(m.id) ===
            String(msg.id)
              ? {
                  ...m,
                  failed: true,
                  isQueued: false,
                }
              : m
          )
        );

        flashError(
          "Unblock this user to send messages"
        );

        return;
      }

      const blobLike =
        msg.content instanceof Blob ||
        (typeof msg.content === "string" &&
          (msg.content.startsWith("blob:") ||
            msg.content.startsWith("file://")));

      /*
       * IMPORTANT:
       *
       * If disconnected, queue the message BEFORE
       * trying to upload local Blob/blob URLs.
       *
       * Local blob URLs aren't safely persistent across
       * page reloads, so this prevents attempting an
       * upload while offline.
       *
       * Text and already-uploaded remote media are safe
       * to queue in localStorage.
       */
      if (!navigator.onLine && !retry) {
        const queue = getQueue(targetChatId);

        const exists = queue.some(
          (m) =>
            String(m.id) ===
            String(msg.id)
        );

        let offlineMediaKey = msg.offlineMediaKey || null;

        if (blobLike) {
          try {
            let offlineBlob;

            if (
              typeof msg.content === "string" &&
              msg.content.startsWith("file://")
            ) {
              offlineBlob = await nativeFileToBlob(
                msg.content,
                msg.type === "voice"
                  ? "audio/aac"
                  : msg.type === "video"
                    ? "video/mp4"
                    : "image/jpeg"
              );
            } else if (msg.content instanceof Blob) {
              offlineBlob = msg.content;
            } else {
              const response = await fetch(msg.content);

              if (!response.ok) {
                throw new Error("Unable to read local media");
              }

              offlineBlob = await response.blob();
            }

            offlineMediaKey =
              `chat:${targetChatId}:message:${msg.id}`;

            await putChatOfflineMedia(
              offlineMediaKey,
              offlineBlob
            );
          } catch (error) {
            console.error(
              "Unable to preserve offline chat media:",
              error
            );

            setMessages((p) =>
              p.map((m) =>
                String(m.id) === String(msg.id)
                  ? {
                      ...m,
                      failed: true,
                      isQueued: false,
                      status: "failed",
                    }
                  : m
              )
            );

            flashError(
              "Unable to save this attachment for offline sending"
            );

            return false;
          }
        }

        if (!exists) {
          /*
           * Keep binary media in IndexedDB.
           * localStorage stores only its reference.
           */
          const serializable = {
            ...msg,
            chatId: targetChatId,
            offlineMediaKey,
            content: blobLike
              ? ""
              : typeof msg.content === "string"
                ? msg.content
                : "",
          };

          queue.push(serializable);
          saveQueue(queue, targetChatId);
        }

        if (
          !getQueue(targetChatId).some(
            (m) => String(m.id) === String(msg.id)
          )
        ) {
          if (offlineMediaKey) {
            try {
              await deleteChatOfflineMedia(offlineMediaKey);
            } catch {}
          }

          flashError("Unable to save the offline message queue");
          return false;
        }

        setMessages((p) =>
          p.map((m) =>
            String(m.id) ===
            String(msg.id)
              ? {
                  ...m,
                  isQueued: true,
                  status: "queued",
                }
              : m
          )
        );

        return;
      }

      let mediaUrl = msg.media_url;

      let content =
        typeof msg.content === "string"
          ? msg.content
          : "";

      /*
       * Upload local media.
       */
      if (blobLike) {
        try {
          let file;

          if (
            typeof msg.content === "string" &&
            msg.content.startsWith("file://")
          ) {
            file = await nativeFileToBlob(
              msg.content,
              msg.type === "voice"
                ? "audio/aac"
                : msg.type === "video"
                  ? "video/mp4"
                  : "image/jpeg"
            );
          } else if (
            msg.content instanceof Blob
          ) {
            file = msg.content;
          } else {
            const r = await fetch(
              msg.content
            );

            if (!r.ok) {
              throw new Error(
                "Unable to read local media"
              );
            }

            file = await r.blob();
          }

          const key = chatKeyRef.current;

          const encryptedFile = key
            ? await encryptionService.encryptBlob(
                file,
                key
              )
            : file;

          const ext = key
            ? "enc"
            : msg.type === "voice"
              ? "webm"
              : msg.type === "video"
                ? "mp4"
                : "jpg";

          const upload = await api.upload(
            "/api/upload",
            encryptedFile,
            `${msg.type}-${Date.now()}.${ext}`
          );

          mediaUrl =
            upload.url ||
            upload.media_url ||
            upload.fileUrl ||
            upload.secure_url;

          if (!mediaUrl) {
            throw new Error(
              "Upload succeeded but no media URL was returned"
            );
          }

          content = mediaUrl;
        } catch {
          setMessages((p) =>
            p.map((m) =>
              String(m.id) ===
              String(msg.id)
                ? {
                    ...m,
                    failed: true,
                    isQueued: false,
                    status: "failed",
                  }
                : m
            )
          );

          flashError(
            "Media upload failed"
          );

          return;
        }
      }

      statusRef.current.set(
        String(msg.id),
        "sending"
      );

      setMessages((p) =>
        p.map((m) =>
          String(m.id) ===
          String(msg.id)
            ? {
                ...m,
                status: "sending",
                failed: false,
                isQueued: false,
              }
            : m
        )
      );

      try {
        const key = chatKeyRef.current;

        const payload = {
          content:
            msg.type === "text"
              ? await encryptionService.encrypt(
                  String(content),
                  key
                )
              : content,

          type: msg.type,

          media_url: mediaUrl,

          // Stable ID prevents duplicate messages when a request is retried.
          client_message_id: String(msg.id),
        };

        if (msg.replyTo) {
          payload.replyTo = {
            content:
              typeof msg.replyTo.content ===
              "string"
                ? msg.replyTo.content
                : "",
            fromSelf:
              !!msg.replyTo.fromSelf,
          };
        }

        if (msg.poll) {
          payload.poll = msg.poll;
        }

        // Never post into a different chat after an upload or chat switch.
        if (
          String(realChatIdRef.current ?? "") !==
          String(targetChatId)
        ) {
          throw new Error(
            "Chat changed while sending"
          );
        }

        const res = await api.post(
          `/api/chats/${targetChatId}/messages`,
          payload
        );

        const real = res?.message ?? res;

        if (
          real?.id !== undefined &&
          real?.id !== null
        ) {
          const realIdStr = String(
            real.id
          );

          const tempIdStr = String(
            msg.id
          );

          /*
           * Mark the real ID immediately so a socket
           * event arriving after this cannot duplicate it.
           */
          sentMsgIdsRef.current.add(
            realIdStr
          );

          pendingOptRef.current.set(
            tempIdStr,
            realIdStr
          );

          const knownStatus =
            statusRef.current.get(
              tempIdStr
            ) ||
            (real.is_read
              ? "seen"
              : "delivered");

          const normalized = {
            ...real,

            fromSelf: true,

            is_read: !!real.is_read,

            status: knownStatus,

            reactions:
              real.reactions || {},

            content:
              msg.type === "text"
                ? String(content)
                : real.content,

            media_url:
              real.media_url ||
              mediaUrl,
          };

          setMessages((p) => {
            const filtered = p.filter(
              (m) =>
                String(m.id) !==
                  tempIdStr &&
                String(m.id) !==
                  realIdStr
            );

            return [
              ...filtered,
              normalized,
            ];
          });

          statusRef.current.set(
            realIdStr,
            knownStatus
          );

          statusRef.current.delete(
            tempIdStr
          );

          /*
           * Remove the successful message from
           * the offline queue if it somehow existed there.
           */
          const queue = getQueue(targetChatId);

          if (queue.length) {
            saveQueue(
              queue.filter(
                (m) =>
                  String(m.id) !==
                  tempIdStr
              ),
              targetChatId
            );
          }

          if (msg.offlineMediaKey) {
            try {
              await deleteChatOfflineMedia(
                msg.offlineMediaKey
              );
            } catch (cleanupError) {
              console.warn(
                "Could not clean up sent offline media:",
                cleanupError
              );
            }
          }
        } else {
          throw new Error(
            "Server did not confirm a saved message"
          );
        }

        // The server confirmed the message was saved.
        return true;
      } catch (error) {
        if (error?.message === "Chat changed while sending") {
          const queue = getQueue(targetChatId);
          const exists = queue.some(
            (m) => String(m.id) === String(msg.id)
          );

          if (!exists) {
            queue.push({
              ...msg,
              chatId: targetChatId,
              content: blobLike
                ? (mediaUrl || "")
                : typeof msg.content === "string"
                  ? msg.content
                  : mediaUrl || "",
              media_url: mediaUrl || msg.media_url || null,
            });
            saveQueue(queue, targetChatId);
          }

          setMessages((p) =>
            p.map((m) =>
              String(m.id) === String(msg.id)
                ? {
                    ...m,
                    isQueued: true,
                    failed: false,
                    status: "queued",
                  }
                : m
            )
          );

          return false;
        }

        const status = Number(
          error?.response?.status ??
          error?.status ??
          0
        );

        const retryable =
          !navigator.onLine ||
          status === 0 ||
          status >= 500;

        if (retryable) {
          const queue = getQueue(targetChatId);

          const exists = queue.some(
            (m) =>
              String(m.id) ===
              String(msg.id)
          );

          if (!exists) {
            const serializable = {
              ...msg,
              chatId: targetChatId,
              content: blobLike
                ? (mediaUrl || "")
                : typeof msg.content === "string"
                  ? msg.content
                  : mediaUrl || "",
              media_url: mediaUrl,
            };

            queue.push(serializable);
            saveQueue(queue, targetChatId);
          }

          setMessages((p) =>
            p.map((m) =>
              String(m.id) ===
              String(msg.id)
                ? {
                    ...m,
                    isQueued: true,
                    failed: false,
                    status: "queued",
                  }
                : m
            )
          );

          return false;
        }

        setMessages((p) =>
          p.map((m) =>
            String(m.id) ===
            String(msg.id)
              ? {
                  ...m,
                  failed: true,
                  isQueued: false,
                  status: "failed",
                }
              : m
          )
        );

        flashError("Message failed to send");
        return false;
      }
    },
    [
      flashError,
      getQueue,
      saveQueue,
    ]
  );

  sendRef.current = sendToServer;

  /* =======================================================
     PROCESS QUEUE
  ======================================================= */

  const processQueue = useCallback(
    async () => {
      if (
        processingQueueRef.current ||
        !realChatIdRef.current ||
        String(realChatIdRef.current) !== String(chat.id) ||
        !navigator.onLine
      ) {
        return;
      }

      processingQueueRef.current = true;

      try {
        const queue = getQueue(chat.id);

        if (!queue.length) {
          return;
        }

        // Keep queued records until each send is confirmed.
        for (const msg of queue) {
          let succeeded = false;

          try {
            const retryMessage = {
              ...msg,
              chatId: chat.id,
            };

            if (msg.offlineMediaKey) {
              const storedBlob = await getChatOfflineMedia(
                msg.offlineMediaKey
              );

              if (!(storedBlob instanceof Blob)) {
                flashError(
                  "A queued attachment is missing from offline storage"
                );
                succeeded = false;
              } else {
                retryMessage.content = storedBlob;
                succeeded = !!(
                  await sendToServer(retryMessage, true)
                );
              }
            } else {
              succeeded = !!(
                await sendToServer(retryMessage, true)
              );
            }
          } catch {
            succeeded = false;
          }

          // Preserve this and all later messages if one fails.
          if (!succeeded) {
            break;
          }
        }
      } finally {
        processingQueueRef.current = false;
      }
    },
    [getQueue, sendToServer, chat.id]
  );

  /* =======================================================
     LOAD MORE
  ======================================================= */

  const loadMore = useCallback(
    async () => {
      if (
        !hasMore ||
        loadingMoreRef.current
      ) {
        return;
      }

      const oldest = messages.find(
        (m) => !m._type
      );

      if (
        !oldest ||
        !realChatIdRef.current
      ) {
        return;
      }

      loadingMoreRef.current = true;

      const list = listRef.current;

      const outer = list?._outerRef;

      const previousHeight =
        outer?.scrollHeight || 0;

      const previousOffset =
        outer?.scrollTop || 0;

      try {
        const d = await api.get(
          `/api/chats/${realChatIdRef.current}/messages?before=${encodeURIComponent(
            oldest.timestamp
          )}`
        );

        const older = await Promise.all(
          (d.messages || []).map(
            (m) =>
              normalizeServerMsg(
                m,
                chatKeyRef.current
              )
          )
        );

        if (!older.length) {
          setHasMore(false);
          return;
        }

        setMessages((p) => {
          const existing = new Set(
            p
              .filter((m) => !m._type)
              .map((m) => String(m.id))
          );

          const uniqueOlder =
            older.filter(
              (m) =>
                !existing.has(
                  String(m.id)
                )
            );

          for (const m of uniqueOlder) {
            sentMsgIdsRef.current.add(
              String(m.id)
            );
          }

          return [
            ...uniqueOlder,
            ...p,
          ];
        });

        /*
         * The list needs to recalculate because indices
         * have shifted.
         */
        requestAnimationFrame(() => {
          listRef.current?.resetAfterIndex(
            0,
            true
          );

          requestAnimationFrame(() => {
            const newOuter =
              listRef.current?._outerRef;

            if (!newOuter) return;

            const heightDelta =
              newOuter.scrollHeight -
              previousHeight;

            newOuter.scrollTop =
              previousOffset +
              heightDelta;
          });
        });
      } catch {
        /*
         * Don't permanently disable pagination because of
         * one transient network error.
         */
        if (navigator.onLine) {
          setHasMore(false);
        }
      } finally {
        loadingMoreRef.current = false;
      }
    },
    [
      hasMore,
      messages,
      normalizeServerMsg,
    ]
  );

  loadMoreRef.current = loadMore;

  /* =======================================================
     SOCKET
  ======================================================= */

  useEffect(() => {
    if (!currentUser) return;

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem(
        "mintza_token"
      );

    if (!token) return;

    const s = io(BACKEND, {
      auth: { token },

      transports: ["websocket"],

      reconnection: true,

      reconnectionAttempts: Infinity,

      reconnectionDelay: 1000,

      reconnectionDelayMax: 30000,

      timeout: 20000,
    });

    socketRef.current = s;

    const joinCurrentChat = () => {
      const cid =
        realChatIdRef.current;

      if (!cid) return;

      socketChatIdRef.current = cid;

      s.emit("join-chat", cid);

      if (currentUser?.id != null) {
        s.emit(
          "join-room",
          `user-${currentUser.id}`
        );
      }
    };

    const onConnect = async () => {
      setIsConnected(true);

      joinCurrentChat();

      /*
       * Give the socket a moment to finish joining before
       * sending queued messages.
       */
      await new Promise((resolve) =>
        setTimeout(resolve, 50)
      );

      await processQueue();
    };

    const onDisconnect = () => {
      setIsConnected(false);
    };

    const onReconnectAttempt = () => {
      setIsConnected(false);
    };

    const onReconnect = async () => {
      setIsConnected(true);

      joinCurrentChat();

      await processQueue();
    };

    const onPrivacyAlert = (a) => {
      if (!isEliteRef.current) {
        return;
      }

      setEliteAlert(a);

      window.setTimeout(() => {
        setEliteAlert(null);
      }, 5000);
    };

    const onUserTyping = ({
      userId,
      chatId,
    }) => {
      if (
        String(chatId ?? "") !==
          String(
            realChatIdRef.current ?? ""
          ) &&
        chatId != null
      ) {
        return;
      }

      if (
        String(userId) ===
        String(currentUser.id)
      ) {
        return;
      }

      setIsTyping(true);

      if (typeTimeoutRef.current) {
        clearTimeout(
          typeTimeoutRef.current
        );
      }

      typeTimeoutRef.current =
        setTimeout(() => {
          setIsTyping(false);
          typeTimeoutRef.current = null;
        }, 3000);
    };

    const onStopTyping = ({
      userId,
      chatId,
    } = {}) => {
      if (
        userId != null &&
        String(userId) ===
          String(currentUser.id)
      ) {
        return;
      }

      if (
        chatId != null &&
        String(chatId) !==
          String(
            realChatIdRef.current
          )
      ) {
        return;
      }

      setIsTyping(false);

      if (typeTimeoutRef.current) {
        clearTimeout(
          typeTimeoutRef.current
        );

        typeTimeoutRef.current = null;
      }
    };

    const onNewMessage = async (raw) => {
      if (
        !raw ||
        raw.id === undefined ||
        raw.id === null
      ) {
        return;
      }

      const rawIdStr = String(raw.id);

      if (
        String(raw.chat_id) !==
        String(realChatIdRef.current)
      ) {
        return;
      }

      /*
       * Socket event already handled.
       */
      if (
        sentMsgIdsRef.current.has(
          rawIdStr
        )
      ) {
        return;
      }

      /*
       * Reserve the ID before async decryption so two
       * identical events can't race each other.
       */
      sentMsgIdsRef.current.add(
        rawIdStr
      );

      const isOwn =
        Number(raw.sender_id) ===
        Number(meIdRef.current);

      const content =
        raw.type === "text"
          ? await encryptionService.decrypt(
              raw.content,
              chatKeyRef.current
            )
          : raw.content;

      const next = {
        ...raw,

        content,

        fromSelf: isOwn,

        is_read: !!raw.is_read,

        status: isOwn
          ? raw.is_read
            ? "seen"
            : "delivered"
          : "seen",

        reactions:
          raw.reactions || {},
      };

      setMessages((p) => {
        /*
         * Check both the real ID and a possible optimistic
         * mapping.
         */
        if (
          p.some(
            (m) =>
              String(m.id) === rawIdStr
          )
        ) {
          return p;
        }

        return [...p, next];
      });

      statusRef.current.set(
        rawIdStr,
        next.status
      );
    };

    const onMessagesRead = ({
      chatId: cid,
      messageIds,
    }) => {
      if (
        String(cid) !==
        String(realChatIdRef.current)
      ) {
        return;
      }

      const ids =
        Array.isArray(messageIds)
          ? new Set(
              messageIds.map(String)
            )
          : null;

      setMessages((p) =>
        p.map((m) => {
          if (!m.fromSelf) {
            return m;
          }

          const shouldMark =
            !ids ||
            ids.has(String(m.id));

          if (!shouldMark) {
            return m;
          }

          statusRef.current.set(
            String(m.id),
            "seen"
          );

          return {
            ...m,
            is_read: true,
            status: "seen",
          };
        })
      );
    };

    const onMessageReadByUpdated = ({
      chatId: cid,
      messageIds,
      reader,
    }) => {
      if (
        String(cid) !==
        String(realChatIdRef.current)
      ) {
        return;
      }

      if (
        reader?.userId == null ||
        typeof reader.username !== "string" ||
        !reader.username ||
        !reader.readAt ||
        !Array.isArray(messageIds)
      ) {
        return;
      }

      const ids = new Set(
        messageIds.map(String)
      );

      setMessages((p) =>
        p.map((m) => {
          if (!ids.has(String(m.id))) {
            return m;
          }

          const currentReadBy = Array.isArray(m.read_by)
            ? m.read_by
            : [];

          const readerId = String(reader.userId);

          const nextReadBy = [
            ...currentReadBy.filter(
              (entry) =>
                String(entry.userId) !== readerId
            ),
            reader,
          ].sort(
            (a, b) =>
              new Date(a.readAt).getTime() -
              new Date(b.readAt).getTime()
          );

          return {
            ...m,
            read_by: nextReadBy,
          };
        })
      );
    };

    const onMessageDelivered = ({
      messageId,
      chatId,
    }) => {
      if (
        String(chatId) !==
        String(realChatIdRef.current)
      ) {
        return;
      }

      const idStr = String(messageId);

      setMessages((p) =>
        p.map((m) => {
          if (
            String(m.id) !== idStr
          ) {
            return m;
          }

          if (m.status === "seen") {
            return m;
          }

          statusRef.current.set(
            idStr,
            "delivered"
          );

          return {
            ...m,
            status: "delivered",
          };
        })
      );
    };

    s.on("connect", onConnect);
    s.on("disconnect", onDisconnect);

    s.io.on(
      "reconnect_attempt",
      onReconnectAttempt
    );

    s.io.on("reconnect", onReconnect);

    s.on(
      "privacy_alert",
      onPrivacyAlert
    );

    s.on(
      "user-typing",
      onUserTyping
    );

    s.on(
      "stop-typing",
      onStopTyping
    );

    s.on(
      "new-message",
      onNewMessage
    );

    s.on(
      "messages-read",
      onMessagesRead
    );

    s.on(
      "message-read-by-updated",
      onMessageReadByUpdated
    );

    s.on(
      "message-delivered",
      onMessageDelivered
    );

    return () => {
      if (typeTimeoutRef.current) {
        clearTimeout(
          typeTimeoutRef.current
        );

        typeTimeoutRef.current = null;
      }

      s.off("connect", onConnect);
      s.off(
        "disconnect",
        onDisconnect
      );

      s.io.off(
        "reconnect_attempt",
        onReconnectAttempt
      );

      s.io.off(
        "reconnect",
        onReconnect
      );

      s.off(
        "privacy_alert",
        onPrivacyAlert
      );

      s.off(
        "user-typing",
        onUserTyping
      );

      s.off(
        "stop-typing",
        onStopTyping
      );

      s.off(
        "new-message",
        onNewMessage
      );

      s.off(
        "messages-read",
        onMessagesRead
      );

      s.off(
        "message-read-by-updated",
        onMessageReadByUpdated
      );

      s.off(
        "message-delivered",
        onMessageDelivered
      );

      if (socketRef.current === s) {
        socketRef.current = null;
      }

      s.disconnect();
    };
  }, [
    currentUser,
    processQueue,
  ]);

  /* =======================================================
     AUDIO RECORDING
  ======================================================= */

  const clearAudioTimer = useCallback(() => {
    if (audioIntRef.current) {
      clearInterval(
        audioIntRef.current
      );

      audioIntRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(
    async () => {
      /*
       * Native Capacitor recorder
       */
      if (isCapacitorNative()) {
        try {
          const { MediaRecorder } =
            await import(CAP_MEDIA);

          const r =
            await MediaRecorder.stopRecording();

          clearAudioTimer();

          setRecAud(false);
          setAudDur(0);

          if (r?.path) {
            const t = {
              id:
                Date.now() +
                Math.random(),

              fromSelf: true,

              type: "voice",

              content: r.path,

              timestamp:
                new Date().toISOString(),

              status: "sending",

              reactions: {},
            };

            setMessages((p) => [
              ...p,
              t,
            ]);

            sendRef.current?.(t);
          }
        } catch {
          clearAudioTimer();
          setRecAud(false);
          setAudDur(0);
        }

        audioStartingRef.current =
          false;

        return;
      }

      const recorder =
        audioRecRef.current;

      if (
        !recorder ||
        recorder.state === "inactive"
      ) {
        audioStartingRef.current =
          false;

        return;
      }

      recorder.stop();
    },
    [clearAudioTimer]
  );

  const cancelAudio = useCallback(() => {
    const recorder =
      audioRecRef.current;

    if (recorder) {
      recorder.onstop = null;

      try {
        if (
          recorder.state !==
          "inactive"
        ) {
          recorder.stop();
        }
      } catch {}

      audioRecRef.current = null;
    }

    audioChunksRef.current = [];

    clearAudioTimer();

    if (audioStreamRef.current) {
      audioStreamRef.current
        .getTracks()
        .forEach((track) =>
          track.stop()
        );

      audioStreamRef.current = null;
    }

    setRecAud(false);
    setAudDur(0);

    audioStartingRef.current =
      false;
  }, [clearAudioTimer]);

  const startAudio = useCallback(
    async (event) => {
      /*
       * The previous version had BOTH:
       *
       * onMouseDown={startAudio}
       * onTouchStart={startAudio}
       *
       * which can fire twice on touch-capable
       * browsers.
       *
       * The UI below now uses pointer events, but this
       * guard also protects us from accidental double calls.
       */
      if (event?.preventDefault) {
        event.preventDefault();
      }

      if (
        audioStartingRef.current ||
        recAud ||
        recVid
      ) {
        return;
      }

      if (isMinor) {
        flashError(
          "Voice recording isn't available for this account"
        );
        return;
      }

      audioStartingRef.current = true;

      try {
        /*
         * Native Capacitor
         */
        if (isCapacitorNative()) {
          const { MediaRecorder } =
            await import(CAP_MEDIA);

          await MediaRecorder.startRecording(
            {
              audio: true,
              video: false,
            }
          );

          setRecAud(true);

          audioStartRef.current =
            Date.now();

          clearAudioTimer();

          audioIntRef.current =
            setInterval(() => {
              const elapsed =
                Date.now() -
                audioStartRef.current;

              setAudDur(
                Math.min(
                  elapsed,
                  MAX_REC
                )
              );

              if (elapsed >= MAX_REC) {
                stopAudio();
              }
            }, 100);

          return;
        }

        /*
         * Browser
         */
        if (
          !navigator.mediaDevices
            ?.getUserMedia
        ) {
          throw new Error(
            "Microphone unavailable"
          );
        }

        const stream =
          await navigator.mediaDevices.getUserMedia(
            {
              audio: true,
            }
          );

        /*
         * The user could have cancelled another recording
         * while getUserMedia was resolving.
         */
        if (audioRecRef.current) {
          stream
            .getTracks()
            .forEach((track) =>
              track.stop()
            );

          return;
        }

        audioStreamRef.current =
          stream;

        let mime =
          "audio/webm";

        if (
          typeof MediaRecorder !==
            "undefined" &&
          MediaRecorder.isTypeSupported(
            "audio/webm;codecs=opus"
          )
        ) {
          mime =
            "audio/webm;codecs=opus";
        }

        const recorder =
          new MediaRecorder(
            stream,
            { mimeType: mime }
          );

        audioRecRef.current =
          recorder;

        audioChunksRef.current = [];

        recorder.ondataavailable = (
          e
        ) => {
          if (e.data?.size > 0) {
            audioChunksRef.current.push(
              e.data
            );
          }
        };

        recorder.onstop = () => {
          clearAudioTimer();

          const chunks =
            audioChunksRef.current;

          audioChunksRef.current = [];

          if (audioStreamRef.current) {
            audioStreamRef.current
              .getTracks()
              .forEach((track) =>
                track.stop()
              );

            audioStreamRef.current =
              null;
          }

          audioRecRef.current =
            null;

          setRecAud(false);
          setAudDur(0);

          audioStartingRef.current =
            false;

          if (!chunks.length) {
            return;
          }

          const blob = new Blob(
            chunks,
            { type: mime }
          );

          if (blob.size < 1000) {
            return;
          }

          const url =
            URL.createObjectURL(blob);

          const t = {
            id:
              Date.now() +
              Math.random(),

            fromSelf: true,

            type: "voice",

            content: url,

            timestamp:
              new Date().toISOString(),

            status: "sending",

            reactions: {},
          };

          setMessages((p) => [
            ...p,
            t,
          ]);

          sendRef.current?.(t);
        };

        recorder.onerror = () => {
          clearAudioTimer();

          if (audioStreamRef.current) {
            audioStreamRef.current
              .getTracks()
              .forEach((track) =>
                track.stop()
              );

            audioStreamRef.current =
              null;
          }

          audioRecRef.current =
            null;

          setRecAud(false);
          setAudDur(0);

          audioStartingRef.current =
            false;

          flashError(
            "Microphone recording failed"
          );
        };

        recorder.start(100);

        setRecAud(true);

        audioStartRef.current =
          Date.now();

        clearAudioTimer();

        audioIntRef.current =
          setInterval(() => {
            const elapsed =
              Date.now() -
              audioStartRef.current;

            setAudDur(
              Math.min(
                elapsed,
                MAX_REC
              )
            );

            if (elapsed >= MAX_REC) {
              stopAudio();
            }
          }, 100);
      } catch (err) {
        clearAudioTimer();

        if (audioStreamRef.current) {
          audioStreamRef.current
            .getTracks()
            .forEach((track) =>
              track.stop()
            );

          audioStreamRef.current =
            null;
        }

        audioRecRef.current = null;

        setRecAud(false);
        setAudDur(0);

        flashError(
          err?.message ||
            "Unable to access microphone"
        );
      } finally {
        /*
         * If recording successfully started, leave this false
         * only after the recorder has been created. The ref
         * protects against a second start during getUserMedia.
         */
        if (!audioRecRef.current && !recAud) {
          audioStartingRef.current =
            false;
        }
      }
    },
    [
      recAud,
      recVid,
      isMinor,
      flashError,
      clearAudioTimer,
      stopAudio,
    ]
  );

  /* -------------------------------------------------------
     Clean up audio on unmount
  ------------------------------------------------------- */

  useEffect(() => {
    return () => {
      clearAudioTimer();

      if (audioRecRef.current) {
        try {
          audioRecRef.current.onstop =
            null;

          if (
            audioRecRef.current.state !==
            "inactive"
          ) {
            audioRecRef.current.stop();
          }
        } catch {}
      }

      if (audioStreamRef.current) {
        audioStreamRef.current
          .getTracks()
          .forEach((track) =>
            track.stop()
          );
      }

      audioRecRef.current = null;
      audioStreamRef.current = null;
      audioChunksRef.current = [];

      audioStartingRef.current =
        false;
    };
  }, [clearAudioTimer]);

  /* =======================================================
     SEND MESSAGE
  ======================================================= */

  const sendMessage = useCallback(
    (type, content, extra = {}) => {
      if (!realChatIdRef.current) {
        flashError(
          "Conversation is not ready yet"
        );
        return;
      }

      if (
        isMinor &&
        type !== "text"
      ) {
        flashError(
          "Media messaging isn't available for this account"
        );
        return;
      }

      if (blockedRef.current) {
        flashError(
          "Unblock this user to send messages"
        );
        return;
      }

      if (
        restrictions.isBanned ||
        restrictions.suspendedUntil
      ) {
        flashError(
          "Messaging is currently restricted"
        );
        return;
      }

      const t = {
        id:
          Date.now() +
          Math.random(),

        fromSelf: true,

        type,

        content,

        timestamp:
          new Date().toISOString(),

        status: "sending",

        reactions: {},

        ...extra,
      };

      statusRef.current.set(
        String(t.id),
        "sending"
      );

      if (replyingTo) {
        t.replyTo = replyingTo;
        setReplyingTo(null);
      }

      setMessages((p) => [
        ...p,
        t,
      ]);

      setNewMsg("");

      localStorage.removeItem(
        `draft_${chat.id}`
      );

      setShowCam(false);
      setShowGallery(false);
      setShowGif(false);
      setShowPoll(false);
      setShowAttach(false);
      setShowEmoji(false);

      stopTyping();

      sendRef.current?.(t);
    },
    [
      isMinor,
      replyingTo,
      chat.id,
      flashError,
      restrictions,
      stopTyping,
    ]
  );

  // Send the media returned by CameraModal as a snap message.
  const handleSendSnap = useCallback(
    (snap) => {
      if (!snap) return;

      const content =
        typeof snap === "string"
          ? snap
          : snap.content ?? snap.url ?? snap.dataUrl ?? snap.src;

      if (!content) {
        flashError("Could not send this Snap: no media was provided.");
        return;
      }

      const mediaType =
        typeof snap === "object"
          ? snap.mediaType ?? snap.type ?? "image"
          : "image";

      sendMessage("snap", content, {
        isSnap: true,
        mediaType,
      });

      setSnapModalOpen(false);
    },
    [sendMessage, flashError]
  );

  /* =======================================================
     AUTO SCROLL
  ======================================================= */

  useEffect(() => {
    if (
      processedMessages.length >
        prevCountRef.current &&
      processedMessages.length > 0
    ) {
      const last =
        processedMessages[
          processedMessages.length - 1
        ];

      if (
        last?.fromSelf &&
        !last._type
      ) {
        window.setTimeout(() => {
          listRef.current?.scrollToItem(
            processedMessages.length -
              1,
            "end"
          );
        }, 50);
      } else if (atBottomRef.current) {
        window.setTimeout(() => {
          listRef.current?.scrollToItem(
            processedMessages.length -
              1,
            "end"
          );
        }, 50);
      }
    }

    prevCountRef.current =
      processedMessages.length;
  }, [processedMessages.length]);

  useEffect(() => {
    if (
      isLoading ||
      !processedMessages.length
    ) {
      return;
    }

    window.setTimeout(() => {
      listRef.current?.scrollToItem(
        processedMessages.length - 1,
        "end"
      );
    }, 150);
  }, [isLoading]);

  /* =======================================================
     CAMERA
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    if (showCam) {
      (async () => {
        try {
          if (
            !navigator.mediaDevices
              ?.getUserMedia
          ) {
            throw new Error(
              "Camera unavailable"
            );
          }

          const stream =
            await navigator.mediaDevices.getUserMedia(
              {
                video: {
                  facingMode: "user",
                },
                audio: false,
              }
            );

          if (cancelled) {
            stream
              .getTracks()
              .forEach((track) =>
                track.stop()
              );

            return;
          }

          streamRef.current =
            stream;

          if (videoRef.current) {
            videoRef.current.srcObject =
              stream;
          }
        } catch {
          if (!cancelled) {
            setShowCam(false);

            flashError(
              "Unable to access camera"
            );
          }
        }
      })();
    } else {
      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject =
          null;
      }

      setRecVid(false);
      setRecDur(0);
      setEditingPhoto(null);
    }

    return () => {
      cancelled = true;

      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        streamRef.current = null;
      }
    };
  }, [showCam, flashError]);

  /* =======================================================
     CONTACTS
  ======================================================= */

  useEffect(() => {
    let cancelled = false;

    (async () => {
      let list = [];

      try {
        const d = await api.get(
          "/api/chats"
        );

        list = (
          d.chats ||
          d ||
          []
        ).map((c) => ({
          id: c.id || c._id,

          name:
            c.name ||
            c.participants?.[0]
              ?.username ||
            "Chat",

          avatar:
            c.avatar ||
            c.participants?.[0]
              ?.avatar ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              c.name || "U"
            )}`,
        }));
      } catch {
        // Use fallback below.
      }

      if (
        !list.length &&
        realChatId
      ) {
        list = [
          {
            id: realChatId,
            name: chat.name,
            avatar: chat.avatar,
          },
        ];
      }

      if (!cancelled) {
        setContacts(list);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    otherUser,
    chat.name,
    chat.avatar,
    realChatId,
  ]);

  /* =======================================================
     FILE PICKER
  ======================================================= */

  const handlePickedFile = useCallback(
    (e) => {
      const file =
        e.target.files?.[0];

      e.target.value = "";

      if (!file) return;

      if (!file.type.startsWith("image/")) {
        flashError(
          "Only images are supported right now"
        );

        return;
      }

      const url =
        URL.createObjectURL(file);

      setPreviewMedia({
        type: "image",
        url,
        localObjectUrl: true,
      });
    },
    [flashError]
  );

  /* -------------------------------------------------------
     Clean preview object URLs
  ------------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (
        previewMedia?.localObjectUrl &&
        previewMedia.url
      ) {
        URL.revokeObjectURL(
          previewMedia.url
        );
      }
    };
  }, [previewMedia]);

  /* =======================================================
     POLL
  ======================================================= */

  const handleVote = useCallback(
    (msgId, optionIndex) => {
      setMessages((p) =>
        p.map((m) => {
          if (
            String(m.id) !==
              String(msgId) ||
            !m.poll
          ) {
            return m;
          }

          const userId =
            currentUser?.id;

          if (userId == null) {
            return m;
          }

          const voters = {
            ...(m.poll.voters || {}),
          };

          const previous =
            voters[userId];

          let total =
            Number(
              m.poll.totalVotes || 0
            );

          if (
            previous !== undefined
          ) {
            if (
              previous === optionIndex
            ) {
              delete voters[userId];

              total = Math.max(
                0,
                total - 1
              );
            } else {
              voters[userId] =
                optionIndex;
            }
          } else {
            voters[userId] =
              optionIndex;

            total += 1;
          }

          return {
            ...m,

            poll: {
              ...m.poll,
              voters,
              totalVotes: total,
            },
          };
        })
      );
    },
    [currentUser?.id]
  );

  /* =======================================================
     CONTEXT MENU
  ======================================================= */

  const openCtx = useCallback(
    (e, id) => {
      e.preventDefault?.();

      const popupWidth = 200;
      const popupHeight = 320;

      const x = Math.max(
        8,
        Math.min(
          e.clientX || 0,
          window.innerWidth -
            popupWidth -
            8
        )
      );

      const y = Math.max(
        8,
        Math.min(
          e.clientY || 0,
          window.innerHeight -
            popupHeight -
            8
        )
      );

      setCtxMenu({
        v: true,
        id,
        x,
        y,
      });
    },
    []
  );

  const itemData = useMemo(
    () => ({
      messages:
        processedMessages,

      chatName:
        chat.name,

      chatAvatar:
        chat.avatar,

      isGroup:
        chat.type === "group",

      currentUser,

      chatKey,

      searchQuery:
        searchMode
          ? searchQuery
          : "",

      searchMatches,

      setRowH,

      handleVote,

      setSelectedSnap,

      openCtx,
    }),
    [
      processedMessages,
      chat.name,
      chat.avatar,
      chat.type,
      currentUser,
      chatKey,
      searchMode,
      searchQuery,
      searchMatches,
      setRowH,
      handleVote,
      setSelectedSnap,
      openCtx,
    ]
  );

  /* -------------------------------------------------------
     Context menu outside click
  ------------------------------------------------------- */

  useEffect(() => {
    if (!ctxMenu.v) return;

    const close = () => {
      setCtxMenu({
        v: false,
        id: "",
        x: 0,
        y: 0,
      });
    };

    window.addEventListener(
      "click",
      close
    );

    window.addEventListener(
      "scroll",
      close,
      true
    );

    return () => {
      window.removeEventListener(
        "click",
        close
      );

      window.removeEventListener(
        "scroll",
        close,
        true
      );
    };
  }, [ctxMenu.v]);

  /* =======================================================
     CAMERA RECORDING
  ======================================================= */

  const toggleVideoRecording =
    useCallback(async () => {
      const stream =
        streamRef.current;

      if (!stream) return;

      if (recVid) {
        try {
          mediaRecRef.current?.stop();
        } catch {}

        return;
      }

      try {
        let mime =
          "video/webm";

        if (
          typeof MediaRecorder !==
            "undefined" &&
          MediaRecorder.isTypeSupported(
            "video/webm;codecs=vp9"
          )
        ) {
          mime =
            "video/webm;codecs=vp9";
        } else if (
          typeof MediaRecorder !==
            "undefined" &&
          MediaRecorder.isTypeSupported(
            "video/webm"
          )
        ) {
          mime =
            "video/webm";
        }

        const recorder =
          new MediaRecorder(
            stream,
            {
              mimeType: mime,
            }
          );

        mediaRecRef.current =
          recorder;

        const chunks = [];

        recorder.ondataavailable = (
          e
        ) => {
          if (e.data?.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = () => {
          clearAudioTimer();

          mediaRecRef.current =
            null;

          setRecVid(false);
          setRecDur(0);

          if (!chunks.length) {
            return;
          }

          const blob = new Blob(
            chunks,
            {
              type: mime,
            }
          );

          if (blob.size < 1000) {
            return;
          }

          const url =
            URL.createObjectURL(blob);

          sendMessage(
            "video",
            url
          );

          setShowCam(false);
        };

        recorder.onerror = () => {
          clearAudioTimer();

          mediaRecRef.current =
            null;

          setRecVid(false);
          setRecDur(0);

          flashError(
            "Video recording failed"
          );
        };

        recorder.start(100);

        setRecVid(true);

        audioStartRef.current =
          Date.now();

        clearAudioTimer();

        audioIntRef.current =
          setInterval(() => {
            const elapsed =
              Date.now() -
              audioStartRef.current;

            setRecDur(
              Math.min(
                elapsed,
                MAX_REC
              )
            );

            if (
              elapsed >= MAX_REC
            ) {
              try {
                mediaRecRef.current?.stop();
              } catch {}
            }
          }, 100);
      } catch {
        flashError(
          "Unable to start video recording"
        );
      }
    }, [
      recVid,
      sendMessage,
      clearAudioTimer,
      flashError,
    ]);

  /* -------------------------------------------------------
     Camera snapshot
  ------------------------------------------------------- */

  const takeSnapshot =
    useCallback(() => {
      const video =
        videoRef.current;

      if (!video?.srcObject) return;

      const canvas =
        document.createElement(
          "canvas"
        );

      canvas.width =
        video.videoWidth || 640;

      canvas.height =
        video.videoHeight || 480;

      const ctx =
        canvas.getContext("2d");

      if (!ctx) return;

      ctx.drawImage(
        video,
        0,
        0,
        canvas.width,
        canvas.height
      );

      setEditingPhoto(
        canvas.toDataURL(
          "image/jpeg",
          0.92
        )
      );
    }, []);

  /* =======================================================
     DEBUG
  ======================================================= */

  const debugBar = DEBUG ? (
    <div
      className="shrink-0 px-3 py-1 text-[10px] break-all"
      style={{
        color: T.yellow,
        background:
          "rgba(240,178,50,0.08)",
      }}
    >
      identifier={String(identifier)} ·
      chatId={String(realChatId)} ·
      meId={String(meId)} · key=
      {chatKey ? "✓" : "✗"} · connected=
      {String(isConnected)} · backend=
      {BACKEND} · msgs=
      {messages.length}
    </div>
  ) : null;

  /* =======================================================
     ERROR SCREEN
  ======================================================= */

  if (
    !isLoading &&
    error &&
    messages.length === 0
  ) {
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
        <AlertTriangle
          size={28}
          style={{ color: T.yellow }}
        />

        <p
          className="text-sm"
          style={{ maxWidth: 320 }}
        >
          {error}
        </p>

        <button
          onClick={() => {
            setError("");
            setReloadKey(
              (k) => k + 1
            );
          }}
          className="px-5 py-2 rounded-full text-sm font-bold text-white transition active:scale-95"
          style={{
            background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
          }}
        >
          Retry
        </button>

        {debugBar}
      </div>
    );
  }

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: viewportHeight ? `${viewportHeight}px` : "100dvh",
        width: "100%",
        overflow: "hidden",
        background: T.bgDarkest,
      }}
    >
      {debugBar}

      {/* HEADER */}
      <div
        className="shrink-0 flex items-center justify-between px-3 gap-2"
        style={{
          height: "calc(56px + env(safe-area-inset-top))",
          minHeight: "calc(56px + env(safe-area-inset-top))",
          background: T.bgDark,
          borderBottom: `1px solid ${T.border}`,
          paddingTop:
            "env(safe-area-inset-top)",
        }}
      >
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            onClick={() =>
              onBack
                ? onBack()
                : navigate(-1)
            }
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition hover:bg-white/5"
            style={{
              color: T.textSecondary,
            }}
          >
            <ChevronLeft size={20} />
          </button>

          <div className="relative shrink-0">
            <img
              src={chat.avatar}
              className="w-9 h-9 rounded-full object-cover"
              style={{
                border: `2px solid ${T.border}`,
              }}
              alt=""
              onError={(e) => {
                e.currentTarget.src =
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    chat.name
                  )}`;
              }}
            />

            <div
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
              style={{
                background: isConnected
                  ? T.green
                  : T.textDim,
                borderColor: T.bgDark,
              }}
            />
          </div>

          <div className="min-w-0">
            <h2
              className="text-[14px] font-bold truncate"
              style={{
                color: T.textPrimary,
              }}
            >
              {chat.name}
            </h2>

            {snapStreak > 0 && (
              <div
                className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                title={streakAtRisk ? "Your Snap streak may expire soon" : "Current Snap streak"}
                style={{
                  background: streakAtRisk ? "rgba(249,115,22,0.16)" : "rgba(0,214,160,0.12)",
                  color: streakAtRisk ? "#FDBA74" : "#00D6A0",
                  border: `1px solid ${streakAtRisk ? "rgba(249,115,22,0.28)" : "rgba(0,214,160,0.22)"}`,
                }}
              >
                🔥 {snapStreak} day{snapStreak === 1 ? "" : "s"}
                {streakAtRisk && <span className="ml-1">· At risk</span>}
              </div>
            )}

            <p
              className="text-[11px] truncate"
              style={{
                color: !isConnected
                  ? T.red
                  : isTyping
                    ? T.accentMid
                    : T.textMuted,
              }}
            >
              {!isConnected
                ? "Reconnecting..."
                : isTyping
                  ? "typing..."
                  : blocked
                    ? "Blocked"
                    : chat.type ===
                        "group"
                      ? `${
                          chat
                            .participants
                            .length + 1
                        } members`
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
                  chatName:
                    chat.name,
                  chatAvatar:
                    chat.avatar,
                }),
            },
            {
              Icon: Video,
              action: () =>
                setActiveCall({
                  type: "video",
                  chatId: chat.id,
                  chatName:
                    chat.name,
                  chatAvatar:
                    chat.avatar,
                }),
            },
            {
              Icon: Search,
              action: () =>
                setSearchMode(true),
            },
            {
              Icon: Info,
              action: () =>
                setShowSettings(true),
            },
          ].map(
            ({ Icon, action }, i) => (
              <button
                key={i}
                onClick={action}
                className="w-9 h-9 rounded-lg flex items-center justify-center transition hover:bg-white/5"
                style={{
                  color: T.textMuted,
                }}
              >
                <Icon size={18} />
              </button>
            )
          )}
        </div>
      </div>

      <div
        className="shrink-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${T.accentMid}40, transparent)`,
        }}
      />

      {searchMode && (
        <InChatSearch
          query={searchQuery}
          onChange={setSearchQuery}
          resultCount={
            searchMatches.length
          }
          resultIndex={searchIdx}
          onPrev={() =>
            setSearchIdx((i) =>
              Math.max(0, i - 1)
            )
          }
          onNext={() =>
            setSearchIdx((i) =>
              Math.min(
                searchMatches.length - 1,
                i + 1
              )
            )
          }
          onClose={() => {
            setSearchMode(false);
            setSearchQuery("");
            setSearchIdx(0);
          }}
        />
      )}

      {isTyping && (
        <TypingIndicator
          name={chat.name}
        />
      )}

      {/* MESSAGE AREA */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <EliteAlertBanner
          alert={eliteAlert}
          onDismiss={() =>
            setEliteAlert(null)
          }
        />

        <SuspensionBanner
          restrictions={restrictions}
          onDismiss={() =>
            setRestrictions((r) => ({
              ...r,
              suspendedUntil: null,
            }))
          }
        />

        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader
              className="animate-spin"
              size={28}
              style={{
                color: T.textDim,
              }}
            />
          </div>
        ) : !processedMessages.length ? (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <img
              src={chat.avatar}
              className="w-16 h-16 rounded-full object-cover"
              alt=""
            />

            <p
              className="text-sm"
              style={{
                color: T.textDim,
              }}
            >
              {chat.name} · Say hi 👋
            </p>

            {chatKey && (
              <p
                className="text-[11px] flex items-center gap-1"
                style={{
                  color: T.green,
                }}
              >
                🔒 End-to-end encrypted
              </p>
            )}
          </div>
        ) : (
          <List
            ref={listRef}
            height={listHeight}
            width="100%"
            itemCount={
              processedMessages.length
            }
            itemSize={getRowSize}
            onScroll={handleScroll}
            overscanCount={10}
            itemData={itemData}
            itemKey={(index, data) => {
              const item =
                data.messages[index];

              return String(
                item?.id ?? index
              );
            }}
            outerElementType={
              ListOuter
            }
            innerElementType={
              ListInner
            }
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
            }}
          >
            <ArrowDown size={13} />
            Jump to unread
          </button>
        )}

        <div
          className="absolute top-0 left-0 right-0 h-6 pointer-events-none z-10"
          style={{
            background: `linear-gradient(180deg, ${T.bgDarkest}, transparent)`,
          }}
        />
      </div>

      {/* COMPOSER */}
      <div
        className="shrink-0 relative"
        style={{
          background: T.bgMid,
          borderTop: `1px solid ${T.border}`,
          padding: "10px 12px",
          paddingBottom:
            "max(10px, env(safe-area-inset-bottom))",
        }}
      >
        {flash && (
          <div
            className="flex items-center gap-2 mb-2 rounded-lg px-3 py-2"
            style={{
              background: `${T.red}15`,
              border: `1px solid ${T.red}30`,
            }}
          >
            <AlertTriangle
              size={13}
              style={{ color: T.red }}
            />

            <span
              className="text-[12px]"
              style={{ color: T.red }}
            >
              {flash}
            </span>
          </div>
        )}

        {blocked ? (
          <div
            className="flex items-center justify-between rounded-xl p-3"
            style={{
              background: `${T.red}10`,
              border: `1px solid ${T.red}30`,
            }}
          >
            <span
              className="text-[12px]"
              style={{ color: T.red }}
            >
              You blocked {chat.name}
            </span>

            <button
              onClick={toggleBlock}
              className="px-3 py-1.5 rounded-lg text-[12px] font-bold"
              style={{
                background: T.green,
                color: "white",
              }}
            >
              Unblock
            </button>
          </div>
        ) : (
          <>
            {replyingTo && (
              <div
                className="flex items-center gap-2 mb-2 rounded-lg p-2.5 border-l-2"
                style={{
                  background:
                    T.accentGlow,
                  borderLeftColor:
                    T.accentMid,
                }}
              >
                <Reply
                  size={13}
                  style={{
                    color: T.accentMid,
                  }}
                  className="shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <p
                    className="text-[11px] font-bold"
                    style={{
                      color: T.accentMid,
                    }}
                  >
                    {replyingTo.fromSelf
                      ? "You"
                      : chat.name}
                  </p>

                  <p
                    className="text-[11px] truncate"
                    style={{
                      color: T.textMuted,
                    }}
                  >
                    {typeof replyingTo.content ===
                    "string"
                      ? replyingTo.content
                      : "Media"}
                  </p>
                </div>

                <button
                  onClick={() =>
                    setReplyingTo(null)
                  }
                  className="p-1 rounded hover:bg-white/5 transition"
                  style={{
                    color: T.textDim,
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {recAud && (
              <div
                className="flex items-center justify-between mb-2 rounded-xl p-2.5 border"
                style={{
                  background: `${T.red}10`,
                  borderColor: `${T.red}30`,
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full animate-pulse"
                    style={{
                      background: T.red,
                    }}
                  />

                  <span
                    className="text-[13px] font-bold tabular-nums"
                    style={{
                      color: T.red,
                    }}
                  >
                    {Math.floor(
                      audDur / 60000
                    )}
                    :
                    {String(
                      Math.floor(
                        (audDur % 60000) /
                          1000
                      )
                    ).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={
                      cancelAudio
                    }
                    className="p-1.5 rounded-lg hover:bg-white/10 transition"
                  >
                    <X
                      size={15}
                      style={{
                        color:
                          T.textSecondary,
                      }}
                    />
                  </button>

                  <button
                    onClick={stopAudio}
                    className="p-1.5 rounded-lg transition"
                    style={{
                      background: T.red,
                    }}
                  >
                    <Send
                      size={15}
                      className="text-white"
                    />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-end gap-2">
              <div className="relative">
                <button
                  onClick={() => {
                    setShowAttach(
                      (v) => !v
                    );
                    setShowEmoji(false);
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition hover:bg-white/5 shrink-0"
                  style={{
                    color: showAttach
                      ? T.accentMid
                      : T.textMuted,
                  }}
                >
                  <Plus size={22} />
                </button>

                {showAttach && (
                  <AttachmentMenu
  onSelect={(type) => {
    if (type === "photo") {
      setShowGallery(true);
    } else if (type === "camera") {
      setShowAttach(false);
      setSnapModalOpen(true);
    } else if (type === "gif") {
      setShowGif(true);
    } else if (type === "poll") {
      setShowPoll(true);
    }
  }}
  onClose={() =>
    setShowAttach(false)
  }
/>
                )}
              </div>

              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={newMsg}
                  onChange={
                    handleInputChange
                  }
                  onKeyDown={(e) => {
                    if (
                      e.key ===
                        "Enter" &&
                      !e.shiftKey
                    ) {
                      e.preventDefault();

                      if (
                        newMsg.trim()
                      ) {
                        sendMessage(
                          "text",
                          newMsg.trim()
                        );
                      }
                    }
                  }}
                  placeholder={`Message @${chat.name}`}
                  rows={1}
                  className="w-full text-[14px] rounded-xl px-4 py-2.5 pr-[76px] resize-none outline-none transition"
                  style={{
                    background:
                      T.bgInput,
                    color:
                      T.textPrimary,
                    border: `1px solid ${T.border}`,
                    maxHeight: 120,
                    minHeight: 40,
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor =
                      T.borderFocus;

                    e.currentTarget.style.boxShadow =
                      `0 0 0 3px ${T.accentGlow}`;
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor =
                      T.border;

                    e.currentTarget.style.boxShadow =
                      "none";

                    if (!newMsg.trim()) {
                      stopTyping();
                    }
                  }}
                  onInput={(e) => {
                    e.currentTarget.style.height =
                      "auto";

                    e.currentTarget.style.height =
                      `${Math.min(
                        e.currentTarget
                          .scrollHeight,
                        120
                      )}px`;
                  }}
                />

                <button
  type="button"
  onClick={() => setSnapModalOpen(true)}
  aria-label="Send a Snap"
  title="Send a Snap"
  className="absolute right-10 bottom-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D6A0]"
  style={{ color: T.accentMid }}
>
  <ScreenshotIcon size={17} />
</button>

                <button
                  onClick={() => {
                    setShowEmoji(
                      (v) => !v
                    );

                    setShowAttach(false);
                  }}
                  className="absolute right-2.5 bottom-2 p-1 rounded transition hover:bg-white/5"
                  style={{
                    color: showEmoji
                      ? T.accentMid
                      : T.textDim,
                  }}
                >
                  <Smile size={18} />
                </button>
              </div>

              {newMsg.trim() ||
              previewMedia ? (
                <button
                  onClick={() => {
                    if (previewMedia) {
                      sendMessage(
                        previewMedia.type ===
                          "gif"
                          ? "gif"
                          : "image",
                        previewMedia.url
                      );

                      setPreviewMedia(
                        null
                      );
                    } else if (
                      newMsg.trim()
                    ) {
                      sendMessage(
                        "text",
                        newMsg.trim()
                      );
                    }
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 transition active:scale-95"
                  style={{
                    background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                    boxShadow: `0 2px 12px ${T.accentGlow}`,
                  }}
                >
                  <Send size={18} />
                </button>
              ) : (
                /*
                 * FIX:
                 *
                 * Do NOT use onMouseDown + onTouchStart.
                 * Pointer events give us one unified input path
                 * for mouse, touch and pen.
                 */
                <button
                  type="button"
                  onPointerDown={
                    startAudio
                  }
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition hover:bg-white/5"
                  style={{
                    color: T.textMuted,
                    touchAction:
                      "none",
                  }}
                  aria-label="Record voice message"
                >
                  <Mic size={20} />
                </button>
              )}
            </div>

            {!isConnected && (
              <div
                className="flex items-center justify-center gap-1.5 mt-1.5"
                style={{
                  color: T.yellow,
                }}
              >
                <WifiOff size={11} />

                <span className="text-[11px]">
                  Waiting to reconnect...
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* FILE INPUT */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handlePickedFile}
      />

      {/* EMOJI */}
      {showEmoji && (
        <SimpleEmojiPicker
          onSelect={(em) =>
            setNewMsg(
              (p) => p + em
            )
          }
          onClose={() =>
            setShowEmoji(false)
          }
        />
      )}

      {/* GIF */}
      {showGif && (
        <GifPicker
          onSelect={(url) => {
            setPreviewMedia({
              type: "gif",
              url,
              localObjectUrl: false,
            });

            setShowGif(false);
          }}
          onClose={() =>
            setShowGif(false)
          }
        />
      )}

      {/* GALLERY */}
      {showGallery && (
        <div
          className="fixed inset-0 z-50 flex flex-col"
          style={{
            background: T.bgDarkest,
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{
              borderBottom: `1px solid ${T.border}`,
            }}
          >
            <button
              onClick={() =>
                setShowGallery(false)
              }
              className="p-2 rounded-lg hover:bg-white/5 transition"
              style={{
                color:
                  T.textSecondary,
              }}
            >
              <ChevronLeft
                size={20}
              />
            </button>

            <span
              className="text-sm font-bold"
              style={{
                color:
                  T.textPrimary,
              }}
            >
              Select Photo
            </span>

            <div className="w-8" />
          </div>

          <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3">
            <button
              onClick={() =>
                fileRef.current?.click()
              }
              className="px-6 py-3 rounded-xl text-white text-sm font-bold transition active:scale-95"
              style={{
                background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
              }}
            >
              Choose from device
            </button>

            <p
              className="text-sm"
              style={{
                color: T.textDim,
              }}
            >
              Pick a photo to preview
              and send
            </p>
          </div>

          {previewMedia && (
            <div
              className="shrink-0 p-3 flex items-center gap-3"
              style={{
                borderTop: `1px solid ${T.border}`,
                background: T.bgMid,
              }}
            >
              <div
                className="w-12 h-12 rounded-lg overflow-hidden shrink-0"
                style={{
                  background:
                    T.bgCard,
                }}
              >
                <MediaPreview
                  media={
                    previewMedia
                  }
                />
              </div>

              <div className="flex-1 min-w-0">
                <p
                  className="text-sm font-medium truncate"
                  style={{
                    color:
                      T.textPrimary,
                  }}
                >
                  Selected{" "}
                  {previewMedia.type}
                </p>

                <p
                  className="text-[11px] truncate"
                  style={{
                    color:
                      T.textMuted,
                  }}
                >
                  {previewMedia.url}
                </p>
              </div>

              <button
                onClick={() => {
                  sendMessage(
                    previewMedia.type ===
                      "gif"
                      ? "gif"
                      : "image",
                    previewMedia.url
                  );

                  setPreviewMedia(
                    null
                  );

                  setShowGallery(
                    false
                  );
                }}
                className="px-5 py-2.5 rounded-xl text-white text-sm font-bold transition active:scale-95 shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})`,
                }}
              >
                Send
              </button>
            </div>
          )}
        </div>
      )}

      {/* POLL */}
      {showPoll && (
        <PollCreator
          onSend={(poll) =>
            sendMessage(
              "poll",
              "",
              { poll }
            )
          }
          onClose={() =>
            setShowPoll(false)
          }
        />
      )}

      {/* FORWARD */}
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
              typeof msgToForward.content ===
              "string"
                ? msgToForward.content
                : "";

            for (const id of ids) {
              try {
                await api.post(
                  `/api/chats/${id}/messages`,
                  {
                    content,
                    type:
                      msgToForward.type ===
                      "text"
                        ? "text"
                        : "image",
                    media_url:
                      msgToForward.media_url ||
                      (/^https?:\/\//.test(
                        content
                      )
                        ? content
                        : undefined),
                  }
                );
              } catch {
                // Continue forwarding to the remaining chats.
              }
            }
          }}
        />
      )}

      {/* SETTINGS */}
      {showSettings && (
        <ChatSettingsModal
          chat={chat}
          otherUser={otherUser}
          messages={messages}
          chatKey={chatKey}
          muted={muted}
          blocked={blocked}
          onToggleMute={
            toggleMute
          }
          onToggleBlock={
            toggleBlock
          }
          onClearChat={
            clearChatLocal
          }
          onClose={() =>
            setShowSettings(false)
          }
          onViewProfile={
            otherUser?.username
              ? () => {
                  setShowSettings(
                    false
                  );

                  navigate(
                    `/viewprofile/${otherUser.username}`
                  );
                }
              : undefined
          }
        />
      )}

{selectedSnap && (
  <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
    <button
      onClick={() => setSelectedSnap(null)}
      className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-white/10 text-white"
    >
      ×
    </button>

    {selectedSnap.content && (
      selectedSnap.mediaType === "video" ? (
        <video
          src={selectedSnap.content}
          autoPlay
          controls
          playsInline
          className="max-h-screen max-w-full object-contain"
        />
      ) : (
        <img
          src={selectedSnap.content}
          alt="Snap"
          className="max-h-screen max-w-full object-contain"
        />
      )
    )}
  </div>
)}

      <SnapModal
  isOpen={snapModalOpen}
  onClose={() => setSnapModalOpen(false)}
  chatId={realChatId}
  streak={snapStreak}
  onCapture={handleSendSnap}
  onOpenGallery={() => fileRef.current?.click()}
  onOpenGif={() => setShowGif(true)}
  onVoiceCall={() =>
    setActiveCall({
      type: "audio",
      chatId: chat.id,
      chatName: chat.name,
      chatAvatar: chat.avatar,
    })
  }
  onVideoCall={() =>
    setActiveCall({
      type: "video",
      chatId: chat.id,
      chatName: chat.name,
      chatAvatar: chat.avatar,
    })
  }
/>

      {/* CALL */}
      {activeCall && (
        <CallModal
          type={activeCall.type}
          channelName={
            activeCall.chatId
          }
          callingUser={
            activeCall.chatName
          }
          onClose={() =>
            setActiveCall(null)
          }
        />
      )}

      {/* MESSAGE CONTEXT MENU */}
      {ctxMenu.v && (
        <MessageActionPopup
          message={messages.find(
            (m) =>
              String(m.id) ===
              String(ctxMenu.id)
          )}
          isGroup={
            chat.type === "group"
          }
          position={{
            x: ctxMenu.x,
            y: ctxMenu.y,
          }}
          onClose={() =>
            setCtxMenu({
              v: false,
              id: "",
              x: 0,
              y: 0,
            })
          }
          onReact={(em) => {
            setMessages((p) =>
              p.map((m) => {
                if (
                  String(m.id) !==
                  String(ctxMenu.id)
                ) {
                  return m;
                }

                const reactions = {
                  ...(m.reactions || {}),
                };

                reactions[em] =
                  (reactions[em] ||
                    0) + 1;

                return {
                  ...m,
                  reactions,
                };
              })
            );
          }}
          onDelete={() => {
            setMessages((p) =>
              p.filter(
                (m) =>
                  String(m.id) !==
                  String(ctxMenu.id)
              )
            );
          }}
          onEdit={() => {
            const m =
              messages.find(
                (m) =>
                  String(m.id) ===
                  String(ctxMenu.id)
              );

            if (
              m?.type === "text"
            ) {
              setNewMsg(
                typeof m.content ===
                  "string"
                  ? m.content
                  : ""
              );

              setCtxMenu({
                v: false,
                id: "",
                x: 0,
                y: 0,
              });

              requestAnimationFrame(
                () =>
                  inputRef.current?.focus()
              );
            }
          }}
          onForward={() => {
            setMsgToForward(
              messages.find(
                (m) =>
                  String(m.id) ===
                  String(ctxMenu.id)
              )
            );

            setShowForward(true);
          }}
          onPin={() => {
            setMessages((p) =>
              p.map((m) =>
                String(m.id) !==
                String(ctxMenu.id)
                  ? m
                  : {
                      ...m,
                      isPinned:
                        !m.isPinned,
                    }
              )
            );
          }}
          onReply={() => {
            const m =
              messages.find(
                (m) =>
                  String(m.id) ===
                  String(ctxMenu.id)
              );

            if (m) {
              setReplyingTo(m);
            }
          }}
        />
      )}

 
      {/* PHOTO EDITOR */}
      {editingPhoto && (
        <PhotoEditor
          src={editingPhoto}
          onDone={(blob) => {
            setEditingPhoto(
              null
            );

            setShowCam(false);

            const url =
              URL.createObjectURL(
                blob
              );

            sendMessage(
              "image",
              url
            );
          }}
          onCancel={() =>
            setEditingPhoto(null)
          }
        />
      )}
    </div>
  );
};

export default ChatModule;
