import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Loader2, MessageCircle, UserPlus, X } from "lucide-react";
import { BACKEND } from "../utils/api";

export default function MessageRequest() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("mintza_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const res = await axios.get(`${BACKEND}/api/chats`, { headers: getAuthHeaders() });
      setRequests(res.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (!localStorage.getItem("mintza_token")) { navigate("/auth"); return; }
    loadRequests();
  }, [loadRequests, navigate]);

  const accept = async (id) => {
    try {
      await axios.post(`${BACKEND}/api/chats/${id}/accept`, {}, { headers: getAuthHeaders() });
      setRequests((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to accept");
    }
  };

  const decline = async (id) => {
    try {
      await axios.delete(`${BACKEND}/api/chats/${id}`, { headers: getAuthHeaders() });
      setRequests((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || "Failed to decline");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-gray-500">
        <Loader2 className="animate-spin" size={24} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white"
      style={{ paddingTop: "max(0px, env(safe-area-inset-top))" }}>
      <div className="px-4 py-4 border-b border-white/10">
        <h1 className="text-xl font-bold">Message Requests</h1>
      </div>

      {error && <p className="px-4 py-3 text-sm text-red-400">{error}</p>}

      {requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-gray-500">
          <MessageCircle size={40} />
          <p className="text-sm">No pending requests</p>
        </div>
      ) : (
        requests.map((c) => (
          <div key={c.id} className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
            <button onClick={() => navigate(`/chat/${c.id}`)}
              className="flex items-center gap-3 flex-1 min-w-0 text-left">
              {c.otherUser?.profile_url ? (
                <img src={c.otherUser.profile_url} alt="" className="w-12 h-12 rounded-full object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center font-bold">
                  {c.otherUser?.username?.[0]?.toUpperCase() || "?"}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-semibold truncate">{c.otherUser?.username}</p>
                <p className="text-sm text-gray-500 truncate">{c.lastMessage || "Wants to message you"}</p>
              </div>
            </button>
            <button onClick={() => accept(c.id)}
              className="p-2 rounded-full bg-blue-500 hover:bg-blue-600 shrink-0" title="Accept">
              <UserPlus size={16} />
            </button>
            <button onClick={() => decline(c.id)}
              className="p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 shrink-0" title="Decline">
              <X size={16} />
            </button>
          </div>
        ))
      )}
    </div>
  );
}
