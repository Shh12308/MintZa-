import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import axios from "axios";
import {
  ArrowLeft, SendHorizonal, Loader2, ImagePlus, Check, CheckCheck,
} from "lucide-react";
import { BACKEND } from "../utils/api";

// ⚠️ Point this at your existing upload endpoint (the same one
// UploadShorts / UploadVideo use). It must accept multipart FormData
// and return the file URL — adjust the response field in handleFile if needed.
const UPLOAD_URL = `${BACKEND}/api/upload`;

const DEBUG = new URLSearchParams(window.location.search).has("debug");

// ---------- helpers ----------

function dayLabel(ts) {
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  if (sameDay(d, today)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function linkify(text) {
  if (!text) return null;
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a key={i} href={p} target="_blank" rel="noopener noreferrer"
        className="underline break-all">{p}</a>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

export default function ChatModule() {
  const routeParams = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const identifier =
    routeParams.id ||
    routeParams.chatId ||
    routeParams.identifier ||
    location.state?.chatId ||
    (location.state?.userId != null ? String(location.state.userId) : null);

  const [chatId, setChatId] = useState(null);
  const [meId, setMeId] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const fileRef = useRef(null);
  const chatIdRef = useRef(null);
  const meIdRef = useRef(null);
  const seenIds = useRef(new Set());
  const atBottomRef = useRef(true);

  const authHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("mintza_token")}`,
  });

  // ---------- Load ----------
  const loadChat = useCallback(async (ident) => {
    if (!ident) {
      setError("No conversation id — open a profile and tap Message.");
      setLoading(false);
      return;
    }
    if (!localStorage.getItem("mintza_token")) { navigate("/auth"); return; }

    try {
      const res = await axios.get(
        `${BACKEND}/api/chats/${ident}/messages`,
        { headers: authHeader() }
      );
      setChatId(res.data.chatId);
      chatIdRef.current = res.data.chatId;
      setMeId(res.data.meId);
      meIdRef.current = res.data.meId;
      setOtherUser(res.data.otherUser);
      seenIds.current = new Set(res.data.messages.map((m) => m.id));
      setMessages(res.data.messages);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || `Load failed (${err.response?.status || "network"})`);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => { loadChat(identifier); }, [identifier, loadChat]);

  // ---------- Refetch on app resume (PWA + native) ----------
  useEffect(() => {
    const onVis = async () => {
      if (document.visibilityState !== "visible" || !chatIdRef.current) return;
      try {
        const res = await axios.get(
          `${BACKEND}/api/chats/${chatIdRef.current}/messages`,
          { headers: authHeader() }
        );
        seenIds.current = new Set(res.data.messages.map((m) => m.id));
        setMessages(res.data.messages);
      } catch { /* keep what we have */ }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // ---------- Socket ----------
  useEffect(() => {
    const token = localStorage.getItem("mintza_token");
    if (!token) return;
    const socket = io(BACKEND, { auth: { token } });

    socket.on("new-message", (msg) => {
      if (String(msg.chat_id) !== String(chatIdRef.current)) return;
      if (seenIds.current.has(msg.id)) return;
      seenIds.current.add(msg.id);
      setMessages((prev) => [...prev, msg]);
    });

    // live "Seen"
    socket.on("messages-read", ({ chatId: cid }) => {
      if (String(cid) !== String(chatIdRef.current)) return;
      setMessages((prev) =>
        prev.map((m) =>
          Number(m.sender_id) === Number(meIdRef.current) ? { ...m, is_read: true } : m
        )
      );
    });

    return () => socket.disconnect();
  }, []);

  // ---------- Scrolling ----------
  useEffect(() => {
    // jump only if user is already at the bottom, or the new message is theirs
    const last = messages[messages.length - 1];
    if (atBottomRef.current || Number(last?.sender_id) === Number(meId)) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length]); // eslint-disable-line

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  // ---------- Send text ----------
  const handleSend = async (e) => {
    e?.preventDefault();
    const content = input.trim();
    if (!content || sending || !chatId) return;

    setSending(true);
    try {
      const res = await axios.post(
        `${BACKEND}/api/chats/${chatId}/messages`,
        { content, type: "text" },
        { headers: authHeader() }
      );
      const msg = res.data.message;
      if (!seenIds.current.has(msg.id)) {
        seenIds.current.add(msg.id);
        setMessages((prev) => [...prev, msg]);
      }
      setInput("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send");
      setTimeout(() => setError(""), 3000);
    } finally {
      setSending(false);
    }
  };

  // ---------- Send image ----------
  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file || !chatId) return;
    if (!file.type.startsWith("image/")) {
      setError("Only images are supported right now");
      setTimeout(() => setError(""), 3000);
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await axios.post(UPLOAD_URL, fd, {
        headers: { ...authHeader(), "Content-Type": "multipart/form-data" },
      });
      // adjust this line to match what your upload endpoint returns
      const mediaUrl = up.data.url || up.data.media_url || up.data.fileUrl || up.data.secure_url;
      if (!mediaUrl) throw new Error("Upload endpoint returned no URL");

      const res = await axios.post(
        `${BACKEND}/api/chats/${chatId}/messages`,
        { content: "", type: "image", media_url: mediaUrl },
        { headers: authHeader() }
      );
      const msg = res.data.message;
      if (!seenIds.current.has(msg.id)) {
        seenIds.current.add(msg.id);
        setMessages((prev) => [...prev, msg]);
      }
    } catch (err) {
      console.error("[Chat] media send failed:", err);
      setError(err.response?.data?.error || "Failed to send image");
      setTimeout(() => setError(""), 3000);
    } finally {
      setUploading(false);
    }
  };

  // ---------- Render ----------

  const debugBar = DEBUG ? (
    <div className="px-4 py-1 text-[10px] text-yellow-300 bg-yellow-500/10 break-all">
      identifier={String(identifier)} · chatId={String(chatId)} · backend={BACKEND} ·
      token={localStorage.getItem("mintza_token") ? "yes" : "NO"} · msgs={messages.length}
    </div>
  ) : null;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-gray-500">
        <Loader2 className="animate-spin" size={24} />
        {debugBar}
      </div>
    );
  }

  if (error && messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black gap-3 text-white px-6">
        <p className="text-gray-400 text-center">{error}</p>
        {debugBar}
        <button onClick={() => loadChat(identifier)}
          className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm">
          Retry
        </button>
      </div>
    );
  }

  // group messages by day for separators
  let lastDay = null;
  const lastMineRead = [...messages].reverse().find(
    (m) => Number(m.sender_id) === Number(meId)
  );

  return (
    <div className="flex flex-col h-screen bg-black text-white">
      {debugBar}

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <button
          onClick={() => otherUser?.username && navigate(`/viewprofile/${otherUser.username}`)}
          className="flex items-center gap-3 min-w-0"
        >
          {otherUser?.profile_url ? (
            <img src={otherUser.profile_url} alt=""
              className="w-9 h-9 rounded-full object-cover" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-sm font-bold">
              {otherUser?.username?.[0]?.toUpperCase() || "?"}
            </div>
          )}
          <span className="font-semibold truncate">{otherUser?.username || "Chat"}</span>
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center mt-16 gap-3 text-gray-500">
            {otherUser?.profile_url ? (
              <img src={otherUser.profile_url} alt=""
                className="w-16 h-16 rounded-full object-cover" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-xl font-bold">
                {otherUser?.username?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <p className="text-sm">{otherUser?.username || "them"} · Say hi 👋</p>
          </div>
        )}

        {messages.map((m) => {
          const mine = Number(m.sender_id) === Number(meId);
          const day = dayLabel(m.timestamp);
          const showDay = day !== lastDay;
          lastDay = day;

          return (
            <React.Fragment key={m.id}>
              {showDay && (
                <div className="flex justify-center py-2">
                  <span className="text-[11px] text-gray-500 bg-white/5 px-3 py-1 rounded-full">
                    {day}
                  </span>
                </div>
              )}
              <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                {!mine && (
                  otherUser?.profile_url ? (
                    <img src={otherUser.profile_url} alt=""
                      className="w-6 h-6 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-white/10 shrink-0" />
                  )
                )}
                <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${
                  mine ? "bg-blue-500 text-white rounded-br-md"
                       : "bg-white/10 text-gray-100 rounded-bl-md"
                }`}>
                  {m.type !== "text" && m.media_url && (
                    <img src={m.media_url} alt=""
                      onClick={() => window.open(m.media_url, "_blank")}
                      className="rounded-lg mb-1 max-h-72 cursor-pointer" />
                  )}
                  {m.content && <div className="break-words">{linkify(m.content)}</div>}
                  <div className={`flex items-center gap-1 justify-end text-[10px] mt-1 ${
                    mine ? "text-white/70" : "text-gray-500"
                  }`}>
                    {new Date(m.timestamp).toLocaleTimeString([], {
                      hour: "2-digit", minute: "2-digit",
                    })}
                    {mine && (m.is_read ? <CheckCheck size={12} /> : <Check size={12} />)}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}

        {/* "Seen" label under my last message if read */}
        {lastMineRead?.is_read && (
          <div className="flex justify-end pr-1">
            <span className="text-[10px] text-gray-500">Seen</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && messages.length > 0 && (
        <p className="px-4 pb-1 text-xs text-red-400">{error}</p>
      )}

      {/* Composer */}
      <form onSubmit={handleSend}
        className="flex items-center gap-2 px-4 pt-3 border-t border-white/10"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
        <button type="button" onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="p-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-40"
          title="Send image">
          {uploading
            ? <Loader2 size={18} className="animate-spin" />
            : <ImagePlus size={18} />}
        </button>
        <input value={input} onChange={(e) => setInput(e.target.value)}
          placeholder="Message…"
          className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm outline-none focus:border-white/30" />
        <button type="submit" disabled={sending || !input.trim()}
          className="p-2.5 rounded-full bg-blue-500 hover:bg-blue-600 disabled:opacity-40">
          {sending ? <Loader2 size={18} className="animate-spin" /> : <SendHorizonal size={18} />}
        </button>
      </form>
    </div>
  );
}
