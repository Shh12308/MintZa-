import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Smile, Image as ImageIcon,
  Info, MessageSquare, Film, Check,
  Ban, Trash2, BarChart2, BarChart3, Plus, CircleDot,
  Search, Share, Pin, Edit2, Reply,
  ChevronLeft, CheckCircle2, Camera as CameraIcon,
  Play, Pause, Loader2, WifiOff, ArrowDown, XCircle,
  ChevronUp, ChevronDown, MoreHorizontal, CheckCheck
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

/* ── Defensive fallbacks for missing dependencies ── */
let io;
try { const m = require("socket.io-client"); io = m.io || m.default?.io || m.default; } catch { io = null; }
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

const getCurrentUserId = () => {
  try {
    const token = localStorage.getItem("mintza_token") || localStorage.getItem("mintza_token");
    if (!token) return null;
    const decoded = JSON.parse(atob(token.split('.')[1]));
    return decoded.id || decoded.userId || decoded.sub;
  } catch {
    return null;
  }
};

const getCurrentUsername = () => {
  try {
    const token = localStorage.getItem("mintza_token") || localStorage.getItem("mintza_token");
    if (!token) return null;
    const decoded = JSON.parse(atob(token.split('.')[1]));
    return decoded.username || null;
  } catch {
    return null;
  }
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
   THEME TOKENS
   ───────────────────────────────────────────── */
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
  const emojis = [
    "😀", "😂", "😍", "🥰", "😎", "🤔", "👍", "👎", "🔥", "❤️",
    "🎉", "✨", "💯", "👀", "🙏", "💪", "😭", "😡", "🤯", "🥳",
    "😴", "🤒", "🤢", "👻", "💩", "🫡", "🤝", "💕", "🥺", "😏",
  ];
  return (
    <div
      className="absolute bottom-16 left-3 z-50 p-3 rounded-2xl shadow-2xl animate-scale-in grid grid-cols-6 gap-1 w-[280px]"
      style={{ background: `${T.bgMid}ee`, backdropFilter: "blur(20px)", border: `1px solid ${T.border}` }}
    >
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-[26px] p-1.5 rounded-lg hover:bg-white/10 transition active:scale-90">
          {e}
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
  const msg = data.messages[index];

  useEffect(() => {
    if (!rowRef.current || !msg) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) data.setRowH(index, e.contentRect.height);
    });
    ro.observe(rowRef.current);
    return () => ro.disconnect();
  }, [msg?.content, msg?.type, msg?._type, index, data.setRowH]);

  const onRowCtx = useCallback((e) => {
    e.preventDefault();
    if (!msg?._type) data.openCtx(e, msg.id);
  }, [msg?.id, msg?._type, data.openCtx]);

  if (msg?._type === "date-separator") {
    return <div ref={rowRef} style={style}><DateSeparator label={msg._label} /></div>;
  }

  if (msg?._type === "unread-divider") {
    return <div ref={rowRef} style={style}><UnreadBanner count={msg._count} /></div>;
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
      <div ref={rowRef} style={style} onContextMenu={onRowCtx} className="flex justify-end px-4 py-[2px]">
        <MessageBubble {...bubbleProps} />
      </div>
    );
  }

  if (isFirst && isGroup) {
    return (
      <div ref={rowRef} style={style} onContextMenu={onRowCtx} className="px-4 py-[2px]">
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
    <div ref={rowRef} style={style} onContextMenu={onRowCtx}>
      <div style={{ paddingLeft: isGroup ? 52 : 16, paddingRight: 16, paddingTop: 2, paddingBottom: 2 }}>
        <MessageBubble {...bubbleProps} />
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════
   MAIN CHAT MODULE
   ═══════════════════════════════════════════════ */
const ChatModule = ({
  chatId: propChatId,
  chatName: propChatName,
  chatAvatar: propChatAvatar,
  chatType: propChatType,
  otherUserId,
  onBack,
}) => {
  const listRef = useRef(null);
  const containerRef = useRef(null);
  const socketRef = useRef(null);
  const rowH = useRef({});
  const inputRef = useRef(null);
  const typeTimeoutRef = useRef(null);
  const unreadRef = useRef(-1);
  const messagesEndRef = useRef(null);

  const [ctxMenu, setCtxMenu] = useState({ v: false, id: "", x: 0, y: 0 });
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [listHeight, setListHeight] = useState(400);
  const [hasMore, setHasMore] = useState(true);
  const [newMsg, setNewMsg] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [realChatId, setRealChatId] = useState(propChatId);
  const [toastMsg, setToastMsg] = useState(null);
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIdx, setSearchIdx] = useState(0);
  const [showJump, setShowJump] = useState(false);

  // Auto-hide toast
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
      avatar: propChatAvatar || `https://ui-avatars.com/api/?name=${propChatName || "Chat"}`,
      type: propChatType || "private",
    }),
    [realChatId, propChatName, propChatAvatar, propChatType]
  );

  // Get current user info
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const data = await api.get("/api/me");
        setCurrentUser(data);
      } catch (err) {
        console.error("Failed to fetch current user:", err);
        // Fallback to token data
        const userId = getCurrentUserId();
        const username = getCurrentUsername();
        setCurrentUser({ id: userId, username });
      }
    };
    fetchCurrentUser();
  }, []);

  // Initialize or find chat room
  useEffect(() => {
    const initChat = async () => {
      if (!currentUser?.id) return;
      
      try {
        // If we have a chatId, use it
        if (propChatId) {
          setRealChatId(propChatId);
          return;
        }
        
        // If we have otherUserId, find or create chat
        if (otherUserId) {
          const data = await api.post("/api/chats/find-or-create", {
            participantIds: [currentUser.id, otherUserId],
            type: "private"
          });
          
          if (data.chat?.id) {
            setRealChatId(data.chat.id);
          }
        }
      } catch (err) {
        console.error("Failed to initialize chat:", err);
        showToast("Failed to load chat");
      }
    };
    
    if (currentUser?.id) {
      initChat();
    }
  }, [currentUser?.id, propChatId, otherUserId]);

  // Initialize Socket.io connection
  useEffect(() => {
    if (!realChatId || !io) return;

    const token = localStorage.getItem("mintza_token") || localStorage.getItem("token");
    if (!token) {
      console.error("No auth token found");
      return;
    }

    // Create socket connection
    const socket = io(BACKEND, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      setIsConnected(true);
      
      // Join the chat room
      socket.emit("join-chat", realChatId);
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
      setIsConnected(false);
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err);
      setIsConnected(false);
    });

    socket.on("error", (data) => {
      console.error("Socket error:", data);
      showToast(data.message || "Connection error");
    });

    // Listen for new messages
    socket.on("new-message", (message) => {
      console.log("Received message:", message);
      
      // Don't add our own messages again
      if (message.sender_id === currentUser?.id) return;
      
      const processedMsg = {
        id: message.id,
        content: message.content,
        timestamp: message.timestamp || message.created_at,
        fromSelf: false,
        type: message.type || "text",
        status: "delivered",
        reactions: message.reactions || {},
        media_url: message.media_url || null,
        replyTo: message.replyTo || null,
        poll: message.poll || null,
        sender: message.sender || null,
      };
      
      setMessages(prev => {
        // Check for duplicates
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, processedMsg].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      });
      
      // Update last read
      localStorage.setItem(`lastRead_${realChatId}`, new Date().toISOString());
    });

    // Listen for typing indicators
    socket.on("user-typing", (data) => {
      if (data.userId !== currentUser?.id) {
        setTypingUsers(prev => new Set([...prev, data.userId]));
      }
    });

    socket.on("user-stopped-typing", (data) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        next.delete(data.userId);
        return next;
      });
    });

    // Listen for message status updates
    socket.on("message-status", (data) => {
      setMessages(prev => prev.map(m => 
        m.id === data.messageId ? { ...m, status: data.status } : m
      ));
    });

    // Listen for message reactions
    socket.on("message-reaction", (data) => {
      setMessages(prev => prev.map(m => {
        if (m.id === data.messageId) {
          const reactions = { ...m.reactions };
          if (data.added) {
            reactions[data.emoji] = (reactions[data.emoji] || 0) + 1;
          } else {
            reactions[data.emoji] = Math.max(0, (reactions[data.emoji] || 0) - 1);
            if (reactions[data.emoji] === 0) delete reactions[data.emoji];
          }
          return { ...m, reactions };
        }
        return m;
      }));
    });

    // Cleanup on unmount
    return () => {
      socket.emit("leave-chat", realChatId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [realChatId, currentUser?.id]);

  // Load initial messages
  useEffect(() => {
    if (!realChatId) return;

    const loadMessages = async () => {
      try {
        setIsLoading(true);
        const data = await api.get(`/api/chats/${realChatId}/messages?limit=50`);
        
        const rawMessages = Array.isArray(data.data) 
          ? data.data 
          : Array.isArray(data.messages) 
            ? data.messages 
            : [];
        
        const processed = rawMessages.map(m => ({
          id: m.id,
          content: m.content,
          timestamp: m.timestamp || m.created_at,
          fromSelf: m.sender_id === currentUser?.id || m.fromSelf,
          type: m.type || "text",
          status: m.status || "sent",
          reactions: m.reactions || {},
          media_url: m.media_url || null,
          replyTo: m.replyTo || null,
          poll: m.poll || null,
          sender: m.sender || null,
        }));
        
        setMessages(processed);
        setHasMore(rawMessages.length >= 50);
        
        // Mark as read
        await api.post(`/api/chats/${realChatId}/read`);
        localStorage.setItem(`lastRead_${realChatId}`, new Date().toISOString());
      } catch (err) {
        console.error("Failed to load messages:", err);
        showToast("Failed to load messages");
      } finally {
        setIsLoading(false);
      }
    };
    
    if (currentUser?.id) {
      loadMessages();
    }
  }, [realChatId, currentUser?.id]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > 0 && listRef.current) {
      listRef.current.scrollToItem(messages.length - 1, "end");
    }
  }, [messages.length]);

  // Processed messages with date separators
  const processedMessages = useMemo(() => {
    if (!messages.length) return [];
    
    const lastRead = localStorage.getItem(`lastRead_${chat.id}`);
    const lrt = lastRead ? new Date(lastRead).getTime() : Infinity;
    
    let withDiv = [...messages];
    let divAdded = false;
    
    // Add unread divider
    for (let i = 0; i < messages.length; i++) {
      if (new Date(messages[i].timestamp).getTime() > lrt && !messages[i].fromSelf && !divAdded) {
        const unreadCount = messages.length - i;
        withDiv.splice(i, 0, {
          _type: "unread-divider",
          _count: unreadCount,
          id: `div-${i}`,
          timestamp: messages[i]?.timestamp,
        });
        divAdded = true;
        break;
      }
    }
    
    const result = [];
    let lastDate = "";
    
    for (let i = 0; i < withDiv.length; i++) {
      const m = withDiv[i];
      
      if (m._type) {
        result.push(m);
        continue;
      }
      
      const md = new Date(m.timestamp).toLocaleDateString();
      
      if (md !== lastDate) {
        const td = new Date().toLocaleDateString();
        const yd = new Date(Date.now() - 864e5).toLocaleDateString();
        let label = md === td ? "Today" : md === yd ? "Yesterday" : 
          new Date(m.timestamp).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
        
        result.push({
          _type: "date-separator",
          _label: label,
          id: `date-${i}`,
          timestamp: m.timestamp,
        });
        lastDate = md;
      }
      
      // Group messages from same sender
      const prevMsg = result.filter(r => !r._type).pop();
      const sameSender = prevMsg?.fromSelf === m.fromSelf;
      const timeDiff = prevMsg ? new Date(m.timestamp).getTime() - new Date(prevMsg.timestamp).getTime() : Infinity;
      const isFirstInGroup = !sameSender || timeDiff > 300000; // 5 minutes
      
      result.push({ ...m, _isFirstInGroup: isFirstInGroup });
    }
    
    return result;
  }, [messages, chat.id]);

  const showToast = (msg) => setToastMsg(msg);

  const emitTyping = useCallback(() => {
    if (socketRef.current?.connected && realChatId) {
      socketRef.current.emit("typing-start", { chatId: realChatId });
    }
  }, [realChatId]);

  const stopTyping = useCallback(() => {
    if (socketRef.current?.connected && realChatId) {
      socketRef.current.emit("typing-stop", { chatId: realChatId });
    }
  }, [realChatId]);

  const handleInputChange = (e) => {
    setNewMsg(e.target.value);
    emitTyping();
    
    if (typeTimeoutRef.current) clearTimeout(typeTimeoutRef.current);
    typeTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  };

  const setRowH = useCallback((i, h) => {
    if (rowH.current[i] !== h) {
      rowH.current = { ...rowH.current, [i]: h };
      listRef.current?.resetAfterIndex(i);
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

  // Measure container
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((e) => {
      if (e[0].contentRect.height > 0)
        setListHeight(Math.floor(e[0].contentRect.height));
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Load more messages
  const loadMore = async () => {
    if (!hasMore || !realChatId) return;
    
    const oldestMsg = messages.find(m => !m._type);
    const beforeTimestamp = oldestMsg?.timestamp || new Date().toISOString();
    
    try {
      const data = await api.get(
        `/api/chats/${realChatId}/messages?before=${encodeURIComponent(beforeTimestamp)}&limit=50`
      );
      
      const olderMessages = Array.isArray(data.data) ? data.data : 
        Array.isArray(data.messages) ? data.messages : [];
      
      if (olderMessages.length === 0) {
        setHasMore(false);
        return;
      }
      
      const processed = olderMessages.map(m => ({
        id: m.id,
        content: m.content,
        timestamp: m.timestamp || m.created_at,
        fromSelf: m.sender_id === currentUser?.id || m.fromSelf,
        type: m.type || "text",
        status: m.status || "sent",
        reactions: m.reactions || {},
        media_url: m.media_url || null,
        replyTo: m.replyTo || null,
        poll: m.poll || null,
        sender: m.sender || null,
      }));
      
      const existingIds = new Set(messages.map(m => m.id));
      const newMessages = processed.filter(m => !existingIds.has(m.id));
      
      if (newMessages.length < 50) setHasMore(false);
      
      setMessages(prev => [...newMessages, ...prev]);
    } catch (err) {
      console.error("Failed to load older messages:", err);
    }
  };

  // Send message
  const sendMessage = async (content, type = "text", extra = {}) => {
    if (!content?.trim() && type === "text") return;
    if (!realChatId || !currentUser?.id) return;
    
    const tempId = `temp-${Date.now()}-${Math.random()}`;
    
    // Optimistic update
    const tempMsg = {
      id: tempId,
      content: content,
      timestamp: new Date().toISOString(),
      fromSelf: true,
      type: type,
      status: "sending",
      reactions: {},
      ...extra,
    };
    
    setMessages(prev => [...prev, tempMsg]);
    setNewMsg("");
    setReplyingTo(null);
    stopTyping();
    
    try {
      // Send via API
      const payload = {
        content: content,
        type: type,
        media_url: extra.media_url || null,
        replyTo: replyingTo ? {
          messageId: replyingTo.id,
          content: replyingTo.content,
          fromSelf: replyingTo.fromSelf,
        } : null,
        poll: extra.poll || null,
      };
      
      const data = await api.post(`/api/chats/${realChatId}/messages`, payload);
      
      // Update with server response
      setMessages(prev => prev.map(m => 
        m.id === tempId ? {
          ...m,
          id: data.id || data.message?.id || tempId,
          status: "sent",
          timestamp: data.timestamp || data.message?.timestamp || m.timestamp,
        } : m
      ));
      
      // Emit via socket for real-time delivery
      if (socketRef.current?.connected) {
        socketRef.current.emit("send-message", {
          chatId: realChatId,
          ...payload,
          tempId: tempId,
        });
      }
      
    } catch (err) {
      console.error("Failed to send message:", err);
      setMessages(prev => prev.map(m => 
        m.id === tempId ? { ...m, status: "failed" } : m
      ));
      showToast("Failed to send message");
    }
  };

  const handleSend = () => {
    sendMessage(newMsg.trim(), "text");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const openCtx = useCallback((e, msgId) => {
    setCtxMenu({ v: true, id: msgId, x: e.clientX, y: e.clientY });
  }, []);

  const handleVote = useCallback((msgId, optIdx) => {
    // Poll voting logic here
    console.log("Vote:", msgId, optIdx);
  }, []);

  // Handle image upload
  const handleImageUpload = async (file) => {
    try {
      const data = await api.upload("/api/upload", file, file.name);
      sendMessage(data.url, "image", { media_url: data.url });
    } catch (err) {
      console.error("Upload failed:", err);
      showToast("Failed to upload image");
    }
  };

  // Virtual list data
  const listData = useMemo(() => ({
    messages: processedMessages,
    setRowH,
    openCtx,
    isGroup: chat.type === "group",
    chatName: chat.name,
    chatAvatar: chat.avatar,
    currentUser,
    handleVote,
  }), [processedMessages, setRowH, openCtx, chat, currentUser, handleVote]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: T.bgDarkest }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0" style={{ background: T.bgDark, borderColor: T.border }}>
        <button onClick={onBack} className="p-1 rounded-lg hover:bg-white/5 transition">
          <ChevronLeft size={22} style={{ color: T.textPrimary }} />
        </button>
        
        <img src={chat.avatar} className="w-9 h-9 rounded-full object-cover" alt="" />
        
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold truncate" style={{ color: T.textPrimary }}>{chat.name}</h2>
          <div className="flex items-center gap-1.5">
            {isConnected ? (
              <div className="w-2 h-2 rounded-full" style={{ background: T.green }} />
            ) : (
              <WifiOff size={10} style={{ color: T.red }} />
            )}
            <span className="text-[11px]" style={{ color: T.textMuted }}>
              {typingUsers.size > 0 ? "typing..." : isConnected ? "Online" : "Reconnecting..."}
            </span>
          </div>
        </div>
        
        <button className="p-2 rounded-lg hover:bg-white/5 transition">
          <Phone size={18} style={{ color: T.textSecondary }} />
        </button>
        <button className="p-2 rounded-lg hover:bg-white/5 transition">
          <Video size={18} style={{ color: T.textSecondary }} />
        </button>
      </div>

      {/* Typing indicator */}
      {typingUsers.size > 0 && <TypingIndicator name={chat.name} />}

      {/* Messages */}
      <div ref={containerRef} className="flex-1 relative overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="animate-spin" size={32} style={{ color: T.textMuted }} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-8 text-center">
            <MessageSquare size={48} style={{ color: T.textDim, marginBottom: 16 }} />
            <p className="text-sm" style={{ color: T.textMuted }}>No messages yet</p>
            <p className="text-xs mt-1" style={{ color: T.textDim }}>Send a message to start the conversation</p>
          </div>
        ) : VariableSizeList ? (
          <VariableSizeList
            ref={listRef}
            height={listHeight}
            width="100%"
            itemCount={processedMessages.length}
            itemSize={getRowSize}
            itemData={listData}
            onItemsRendered={({ visibleStopIndex }) => {
              if (visibleStopIndex >= processedMessages.length - 5) {
                // Near bottom - mark as read
                localStorage.setItem(`lastRead_${chat.id}`, new Date().toISOString());
              }
            }}
            onScroll={({ scrollOffset, scrollDirection }) => {
              if (scrollDirection === "backward" && scrollOffset < 100) {
                loadMore();
              }
            }}
            overscanCount={5}
          >
            {ChatRow}
          </VariableSizeList>
        ) : (
          <div className="overflow-y-auto h-full p-4 space-y-2">
            {processedMessages.map((msg, i) => (
              msg._type === "date-separator" ? <DateSeparator key={msg.id} label={msg._label} /> :
              msg._type === "unread-divider" ? <UnreadBanner key={msg.id} count={msg._count} /> :
              <MessageBubble key={msg.id} msg={msg} chatName={chat.name} currentUser={currentUser} isGroup={chat.type === "group"} />
            ))}
          </div>
        )}
      </div>

      {/* Reply preview */}
      {replyingTo && (
        <div className="flex items-center gap-2 px-4 py-2 border-t" style={{ background: T.bgMid, borderColor: T.border }}>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold" style={{ color: T.accentMid }}>
              Replying to {replyingTo.fromSelf ? "yourself" : chat.name}
            </p>
            <p className="text-xs truncate" style={{ color: T.textMuted }}>
              {typeof replyingTo.content === "string" ? replyingTo.content : "Message"}
            </p>
          </div>
          <button onClick={() => setReplyingTo(null)} className="p-1">
            <X size={16} style={{ color: T.textMuted }} />
          </button>
        </div>
      )}

      {/* Input area */}
      <div className="px-3 py-3 border-t shrink-0" style={{ background: T.bgDark, borderColor: T.border }}>
        <div className="flex items-end gap-2">
          <button 
            onClick={() => {
              const input = document.createElement("input");
              input.type = "file";
              input.accept = "image/*";
              input.onchange = (e) => {
                if (e.target.files[0]) handleImageUpload(e.target.files[0]);
              };
              input.click();
            }}
            className="p-2 rounded-lg hover:bg-white/5 transition shrink-0"
          >
            <ImageIcon size={20} style={{ color: T.textSecondary }} />
          </button>
          
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={newMsg}
              onChange={handleInputChange}
              onKeyDown={handleKeyPress}
              placeholder="Type a message..."
              rows={1}
              className="w-full rounded-xl px-4 py-2.5 text-sm outline-none transition resize-none"
              style={{
                background: T.bgInput,
                color: T.textPrimary,
                border: `1px solid ${T.border}`,
                maxHeight: 120,
              }}
              onFocus={(e) => (e.target.style.borderColor = T.borderFocus)}
              onBlur={(e) => (e.target.style.borderColor = T.border)}
            />
          </div>
          
          <button
            onClick={() => setShowEmoji(!showEmoji)}
            className="p-2 rounded-lg hover:bg-white/5 transition shrink-0"
          >
            <Smile size={20} style={{ color: T.textSecondary }} />
          </button>
          
          <button
            onClick={handleSend}
            disabled={!newMsg.trim()}
            className="p-2.5 rounded-xl transition shrink-0"
            style={{
              background: newMsg.trim() ? `linear-gradient(135deg, ${T.accentFrom}, ${T.accentTo})` : T.bgCard,
              color: newMsg.trim() ? "white" : T.textDim,
              opacity: newMsg.trim() ? 1 : 0.5,
            }}
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      {/* Emoji picker */}
      {showEmoji && (
        <SimpleEmojiPicker
          onSelect={(emoji) => {
            setNewMsg(prev => prev + emoji);
            inputRef.current?.focus();
          }}
          onClose={() => setShowEmoji(false)}
        />
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl text-sm font-medium animate-fade-in" 
          style={{ background: T.bgCard, color: T.textPrimary, border: `1px solid ${T.border}` }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
};

export default ChatModule;
