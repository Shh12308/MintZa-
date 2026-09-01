import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import axios from "axios";
import { ArrowLeft, SendHorizonal, Loader2 } from "lucide-react";
import { BACKEND } from "../utils/api";

const DEBUG = new URLSearchParams(window.location.search).has("debug");

export default function ChatModule() {
  const routeParams = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Accept the id from every source it could come from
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
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const chatIdRef = useRef(null);
  const seenIds = useRef(new Set());

  // ---------- Load ----------
  const loadChat = useCallback(async (ident) => {
    console.log("[Chat] loadChat called with:", ident);

    if (!ident) {
      console.warn("[Chat] ABORT: no identifier in URL/state");
      setError("No conversation id — open a profile and tap Message.");
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("mintza_token");
    if (!token) {
      console.warn("[Chat] ABORT: no mintza_token in localStorage");
      navigate("/auth");
      return;
    }

    try {
      const url = `${BACKEND}/api/chats/${ident}/messages`;
      console.log("[Chat] GET", url);
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("[Chat] response:", res.status, "messages:", res.data.messages?.length);
      setChatId(res.data.chatId);
      chatIdRef.current = res.data.chatId;
      setMeId(res.data.meId);
      setOtherUser(res.data.otherUser);
      seenIds.current = new Set(res.data.messages.map((m) => m.id));
      setMessages(res.data.messages);
      setError("");
    } catch (err) {
      console.error("[Chat] load failed:", err.response?.status, err.response?.data);
      setError(err.response?.data?.error || `Load failed (${err.response?.status || "network"})`);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadChat(identifier);
  }, [identifier, loadChat]);

  // ---------- Socket ----------
  useEffect(() => {
    const token = localStorage.getItem("mintza_token");
    if (!token) return;

    const socket = io(BACKEND, { auth: { token } });
    socket.on("connect", () => console.log("[Chat] socket connected:", socket.id));
    socket.on("connect_error", (e) => console.error("[Chat] socket error:", e.message));

    socket.on("new-message", (msg) => {
      console.log("[Chat] socket new-message:", msg.id, "for chat", msg.chat_id);
      if (String(msg.chat_id) !== String(chatIdRef.current)) return;
      if (seenIds.current.has(msg.id)) return;
      seenIds.current.add(msg.id);
      setMessages((prev) => [...prev, msg]);
    });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // ---------- Send ----------
  const handleSend = async (e) => {
    e?.preventDefault();
    const content = input.trim();
    if (!content || sending || !chatId) return;

    setSending(true);
    try {
      const res = await axios.post(
        `${BACKEND}/api/chats/${chatId}/messages`,
        { content },
        { headers: { Authorization: `Bearer ${localStorage.getItem("mintza_token")}` } }
      );
      const msg = res.data.message;
      if (!seenIds.current.has(msg.id)) {
        seenIds.current.add(msg.id);
        setMessages((prev) => [...prev, msg]);
      }
      setInput("");
    } catch (err) {
      console.error("[Chat] send failed:", err.response?.status, err.response?.data);
      setError(err.response?.data?.error || "Failed to send");
      setTimeout(() => setError(""), 3000);
    } finally {
      setSending(false);
    }
  };

  // ---------- Render ----------

  // Debug bar: visible state when you open /chat/x?debug=1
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

  if (error) {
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

  return (
    <div className="flex flex-col h-screen bg-black text-white">
      {debugBar}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10"
        style={{ paddingTop: "max(12px, env(safe-area-inset-top))" }}>
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-white/10">
          <ArrowLeft size={20} />
        </button>
        <span className="font-semibold">{otherUser?.username || "Chat"}</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {messages.length === 0 && (
          <p className="text-center text-gray-500 text-sm mt-10">
            Say hi to {otherUser?.username || "them"} 👋
          </p>
        )}
        {messages.map((m) => {
          const mine = Number(m.sender_id) === Number(meId);
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${
                mine ? "bg-blue-500 text-white rounded-br-md"
                     : "bg-white/10 text-gray-100 rounded-bl-md"
              }`}>
                {m.content}
                <div className={`text-[10px] mt-1 ${mine ? "text-white/70" : "text-gray-500"}`}>
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend}
        className="flex items-center gap-2 px-4 pt-3 border-t border-white/10"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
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
