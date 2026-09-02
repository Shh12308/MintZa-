import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import axios from "axios";
import { Loader2, MessageCircle, UserPlus, X } from "lucide-react";
import { BACKEND } from "../utils/api";

function timeAgo(ts) {
  if (!ts) return "";
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

export default function Messages() {
  const navigate = useNavigate();
  const [inbox, setInbox] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("inbox");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const loadChats = useCallback(async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/chats`, { headers: getAuthHeaders() });
      setInbox(res.data.inbox || []);
      setRequests(res.data.requests || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load chats");
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (!localStorage.getItem("mintza_token")) { navigate("/auth"); return; }
    loadChats();
  }, [loadChats, navigate]);

  // Live refresh when any message arrives
  useEffect(() => {
    const token = localStorage.getItem("mintza_token");
    if (!token) return;
    const socket = io(BACKEND, { auth: { token } });
    socket.on("new-message", loadChats);
    return () => socket.disconnect();
  }, [loadChats]);

  const acceptRequest = async (chatId) => {
    try {
      await axios.post(`${BACKEND}/api/chats/${chatId}/accept`, {}, { headers: getAuthHeaders() });
      loadChats();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to accept");
    }
  };

  const declineRequest = async (chatId) => {
    try {
      await axios.delete(`${BACKEND}/api/chats/${chatId}`, { headers: getAuthHeaders() });
      loadChats();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to decline");
    }
  };

  const Row = ({ c, isRequest }) => (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5 active:bg-white/5">
      <button
        onClick={() => navigate(`/chat/${c.id}`)}
        className="flex items-center gap-3 flex-1 min-w-0 text-left"
      >
        {c.otherUser?.profile_url ? (
          <img src={c.otherUser.profile_url} alt="" className="w-12 h-12 rounded-full object-cover" />
        ) : (
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center font-bold">
            {c.otherUser?.username?.[0]?.toUpperCase() || "?"}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold truncate">{c.otherUser?.username || "Unknown"}</span>
            <span className="text-[11px] text-gray-500 shrink-0">{timeAgo(c.lastMessageAt)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className={`text-sm truncate ${c.unread > 0 ? "text-white font-medium" : "text-gray-500"}`}>
              {c.lastMessage || "Say hi 👋"}
            </p>
            {c.unread > 0 && (
              <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-blue-500 text-white text-[11px] font-bold flex items-center justify-center">
                {c.unread}
              </span>
            )}
          </div>
        </div>
      </button>

      {isRequest && (
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); acceptRequest(c.id); }}
            className="p-2 rounded-full bg-blue-500 hover:bg-blue-600"
            title="Accept"
          >
            <UserPlus size={16} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); declineRequest(c.id); }}
            className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10"
            title="Decline"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-gray-500">
        <Loader2 className="animate-spin" size={24} />
      </div>
    );
  }

  const list = tab === "inbox" ? inbox : requests;

  return (
    <div className="min-h-screen bg-black text-white"
      style={{ paddingTop: "max(0px, env(safe-area-inset-top))" }}>
      <div className="px-4 py-4 border-b border-white/10">
        <h1 className="text-xl font-bold">Messages</h1>
      </div>

      <div className="flex border-b border-white/10">
        {["inbox", "requests"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 text-sm font-semibold capitalize relative ${
              tab === t ? "text-white" : "text-gray-500"
            }`}
          >
            {t === "requests" ? `Requests${requests.length ? ` (${requests.length})` : ""}` : "Chats"}
            {tab === t && <div className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-blue-500" />}
          </button>
        ))}
      </div>

      {error && <p className="px-4 py-3 text-sm text-red-400">{error}</p>}

      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-500">
          <MessageCircle size={40} />
          <p className="text-sm">
            {tab === "inbox" ? "No chats yet — tap Message on a profile" : "No message requests"}
          </p>
        </div>
      ) : (
        list.map((c) => <Row key={c.id} c={c} isRequest={tab === "requests"} />)
      )}
    </div>
  );
}
