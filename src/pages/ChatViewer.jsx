// src/pages/ChatViewer.jsx
import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../utils/socket"; // expects ./utils/socket to create socket.io connection and emit identify
const API_BASE = process.env.REACT_APP_BACKEND_URL || "";

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
}

/**
 * MediaPreview: small helper to render different media types
 * expects media = { url, type, thumbnailUrl, duration }
 */
function MediaPreview({ media }) {
  if (!media || !media.url) return null;
  const { type, url, thumbnailUrl } = media;
  if (type === "image" || type === "gif") {
    return (
      <a href={`${API_BASE}${url}`} target="_blank" rel="noreferrer">
        <img src={`${API_BASE}${url}`} alt="img" className="max-w-xs rounded" />
      </a>
    );
  }
  if (type === "video") {
    return (
      <video controls className="max-w-lg rounded">
        <source src={`${API_BASE}${url}`} />
      </video>
    );
  }
  if (type === "audio" || type === "voice") {
    return (
      <audio controls className="w-full">
        <source src={`${API_BASE}${url}`} />
      </audio>
    );
  }
  // fallback link
  return (
    <a href={`${API_BASE}${url}`} target="_blank" rel="noreferrer" className="underline">
      Open media
    </a>
  );
}

/**
 * MessageRow: renders a single message with moderation controls
 * Props:
 *  - message: object from /admin/chat or admin feed (must include id, content, type, mediaUrl, is_deleted, is_edited, moderator_notes, sender, createdAt)
 *  - onAction: (action, payload) => performs action and returns Promise
 */
function MessageRow({ message, onAction }) {
  const [note, setNote] = useState(message.moderator_notes || "");
  const [savingNote, setSavingNote] = useState(false);

  const applyModeratorNote = async () => {
    setSavingNote(true);
    try {
      await onAction("moderator_note", { messageId: message.id, note });
    } catch (e) {
      alert("Failed to save note: " + (e.message || e));
    } finally {
      setSavingNote(false);
    }
  };

  const toggleDelete = async () => {
    const action = message.is_deleted ? "undelete" : "delete";
    const confirmMsg =
      action === "delete"
        ? "Delete this message? This will mark it deleted and record an audit log."
        : "Undelete this message?";
    if (!window.confirm(confirmMsg)) return;
    try {
      await onAction(action, { messageId: message.id });
    } catch (e) {
      alert("Action failed: " + (e.message || e));
    }
  };

  return (
    <div
      className={`p-3 rounded border ${message.is_deleted ? "bg-red-900/30 border-red-700" : "bg-gray-800 border-gray-700"}`}
      style={{ wordBreak: "break-word" }}
    >
      <div className="flex justify-between items-start gap-3">
        <div>
          <div className="text-sm text-gray-400">
            <strong>{message.sender || "User-XXXX"}</strong>{" "}
            <span className="ml-2 text-xs">{formatDate(message.createdAt)}</span>
            {message.is_edited && <span className="ml-2 text-xs text-yellow-300">edited</span>}
            {message.is_deleted && <span className="ml-2 text-xs text-red-300">deleted</span>}
          </div>

          {/* Content */}
          <div className="mt-2 text-white">
            {message.type === "text" ? (
              <pre className="whitespace-pre-wrap">{message.content}</pre>
            ) : (
              <>
                {message.content && <div className="mb-2">{message.content}</div>}
                <MediaPreview media={{ url: message.mediaUrl || message.original_media_url, type: message.media_type }} />
              </>
            )}
          </div>

          {/* Moderator notes */}
          <div className="mt-3">
            <label className="text-xs text-gray-400">Moderator note</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full mt-1 p-2 bg-gray-900 text-white rounded"
              rows={2}
              placeholder="Add notes for this message (why it was flagged, actions taken)..."
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={applyModeratorNote}
                disabled={savingNote}
                className="px-3 py-1 bg-blue-600 rounded hover:bg-blue-500"
              >
                {savingNote ? "Saving..." : "Save note"}
              </button>

              <button
                onClick={toggleDelete}
                className={`px-3 py-1 rounded ${message.is_deleted ? "bg-green-600 hover:bg-green-500" : "bg-red-600 hover:bg-red-500"}`}
              >
                {message.is_deleted ? "Undelete" : "Delete"}
              </button>
            </div>
          </div>
        </div>

        {/* Small info column */}
        <div className="text-right text-xs text-gray-400">
          <div>{message.chat_code || ""}</div>
          <div className="mt-3">{message.id ? `msg:${message.id.slice ? message.id.slice(-6) : message.id}` : ""}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * ChatViewer main component
 * - uses route param chatCode
 * - expects backend admin endpoints:
 *    GET  /admin/chats/:chatCode             -> { chat, messages:[], recordings:[] }
 *    POST /admin/messages/:messageId/delete   -> { success }
 *    POST /admin/messages/:messageId/undelete -> { success }
 *    POST /admin/messages/:messageId/note     -> { success } body: { note: "..." }
 *    GET  /admin/chats/:chatCode/export       -> { url: "/exports/..." }
 *    POST /admin/audit-logs                   -> { success } body: { action, target_table, target_id, extra }
 */
export default function ChatViewer() {
  const { chatCode } = useParams();
  const [loading, setLoading] = useState(true);
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [filter, setFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 100;
  const messagesRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);

  const authHeaders = () => ({
    "Authorization": `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json"
  });

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/admin/chats/${encodeURIComponent(chatCode)}`, {
          method: "GET",
          headers: authHeaders(),
          credentials: "include"
        });
        if (!res.ok) {
          const body = await res.text();
          throw new Error(`Failed to load chat: ${res.status} ${body}`);
        }
        const data = await res.json();
        setChat(data.chat);
        // server should populate messages array with admin-friendly shape:
        // { id, content, type, mediaUrl, media_type, original_content, is_deleted, is_edited, moderator_notes, sender (anonymized), createdAt }
        setMessages(data.messages || []);
        setRecordings(data.recordings || []);
      } catch (e) {
        alert("Error loading chat: " + (e.message || e));
      } finally {
        setLoading(false);
      }
    }
    load();

    // audit log: record that admin viewed the chat
    (async () => {
      try {
        await fetch(`${API_BASE}/admin/audit-logs`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ action: "view_chat", target_table: "chats", target_id: null, extra: { chat_code: chatCode } }),
        });
      } catch (e) {
        // non-blocking
      }
    })();
  }, [chatCode]);

  // realtime updates (admin socket feed). We'll listen for message_admin_feed + media/recording events and add if they belong to this chat.
  useEffect(() => {
    const onMessageFeed = (msg) => {
      if (!msg || !msg.chatId) return;
      // match by chat id or chat code (server may send chatId)
      if (chat && (String(chat.id) === String(msg.chatId) || String(chat.chat_code) === String(chatCode))) {
        // normalize incoming admin feed shape to our message shape
        const normalized = {
          id: msg.id || msg.messageId || `admin-${Date.now()}`,
          content: msg.content,
          type: msg.type || "text",
          mediaUrl: msg.mediaUrl || msg.media_url || msg.media?.url,
          media_type: msg.type || (msg.media && msg.media.type) || null,
          is_deleted: false,
          is_edited: false,
          moderator_notes: null,
          sender: msg.sender || msg.uploader || "User-XXXX",
          createdAt: msg.timestamp || msg.createdAt || new Date().toISOString(),
          chat_code: chatCode,
        };
        setMessages((prev) => [normalized, ...prev]);
      }
    };

    const onMediaFeed = (payload) => {
      // payload: { chatId, type, mediaUrl, filename, uploader, timestamp }
      if (!payload) return;
      if (chat && (String(chat.id) === String(payload.chatId) || String(chat.chat_code) === String(chatCode))) {
        const normalized = {
          id: payload.id || `media-${Date.now()}`,
          content: payload.caption || "",
          type: payload.type || "image",
          mediaUrl: payload.mediaUrl || payload.url,
          media_type: payload.type,
          sender: payload.uploader,
          createdAt: payload.timestamp || new Date().toISOString(),
          chat_code: chatCode,
        };
        setMessages((prev) => [normalized, ...prev]);
      }
    };

    const onRecordingFeed = (payload) => {
      if (!payload) return;
      if (chat && (String(chat.id) === String(payload.chatId) || String(chat.chat_code) === String(chatCode))) {
        setRecordings((prev) => [payload, ...prev]);
      }
    };

    socket.on("message_admin_feed", onMessageFeed);
    socket.on("media_admin_feed", onMediaFeed);
    socket.on("recording_admin_feed", onRecordingFeed);

    return () => {
      socket.off("message_admin_feed", onMessageFeed);
      socket.off("media_admin_feed", onMediaFeed);
      socket.off("recording_admin_feed", onRecordingFeed);
    };
  }, [chat, chatCode]);

  // moderation actions handler - centralized to update UI and call backend
  const handleAction = async (action, payload) => {
    // action: "delete", "undelete", "moderator_note", "export"
    if (!payload || !payload.messageId) {
      throw new Error("messageId required");
    }
    const messageId = payload.messageId;
    if (action === "delete") {
      const res = await fetch(`${API_BASE}/admin/messages/${encodeURIComponent(messageId)}/delete`, {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete");
      // update UI
      setMessages((prev) => prev.map(m => (String(m.id) === String(messageId) ? { ...m, is_deleted: true } : m)));
      // log audit
      await fetch(`${API_BASE}/admin/audit-logs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "delete_message", target_table: "messages", target_id: messageId, extra: { chat_code: chatCode } }),
      });
      return;
    }

    if (action === "undelete") {
      const res = await fetch(`${API_BASE}/admin/messages/${encodeURIComponent(messageId)}/undelete`, {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to undelete");
      setMessages((prev) => prev.map(m => (String(m.id) === String(messageId) ? { ...m, is_deleted: false } : m)));
      await fetch(`${API_BASE}/admin/audit-logs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "undelete_message", target_table: "messages", target_id: messageId, extra: { chat_code: chatCode } }),
      });
      return;
    }

    if (action === "moderator_note") {
      const note = payload.note || "";
      const res = await fetch(`${API_BASE}/admin/messages/${encodeURIComponent(messageId)}/moderator-note`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ note }),
        credentials: "include",
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error("Save note failed: " + txt);
      }
      setMessages((prev) => prev.map(m => (String(m.id) === String(messageId) ? { ...m, moderator_notes: note } : m)));
      await fetch(`${API_BASE}/admin/audit-logs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "add_moderator_note", target_table: "messages", target_id: messageId, extra: { chat_code: chatCode, note } }),
      });
      return;
    }

    throw new Error("Unknown action");
  };

  const handleExportChat = async () => {
    if (!window.confirm("Export chat messages and media? This will generate a downloadable archive.")) return;
    setIsExporting(true);
    try {
      const res = await fetch(`${API_BASE}/admin/chats/${encodeURIComponent(chatCode)}/export`, {
        method: "GET",
        headers: authHeaders(),
        credentials: "include",
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error("Export failed: " + txt);
      }
      const data = await res.json();
      // expect { url: "/exports/chat-xxx.zip" }
      if (data.url) {
        window.open(`${API_BASE}${data.url}`, "_blank");
      } else {
        alert("Export completed but no URL returned");
      }
      // audit
      await fetch(`${API_BASE}/admin/audit-logs`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action: "export_chat", target_table: "chats", target_id: null, extra: { chat_code: chatCode } }),
      });
    } catch (e) {
      alert("Export failed: " + (e.message || e));
    } finally {
      setIsExporting(false);
    }
  };

  // search & filter derived list
  const filteredMessages = messages
    .filter((m) => {
      if (!m) return false;
      if (filter === "deleted" && !m.is_deleted) return false;
      if (filter === "media" && !m.mediaUrl && !m.original_media_url) return false;
      if (filter === "text" && m.type !== "text") return false;
      if (searchTerm) {
        const s = searchTerm.toLowerCase();
        const hay = `${m.content || ""} ${m.original_content || ""} ${m.moderator_notes || ""}`.toLowerCase();
        return hay.includes(s);
      }
      return true;
    })
    // simple pagination
    .slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold">Chat Viewer — {chat ? chat.name || chat.chat_code : chatCode}</h1>
          <div className="text-gray-400 text-sm mt-1">
            Chat code: <strong>{chat ? chat.chat_code : chatCode}</strong> • {chat ? `Members: ${chat.users?.length || "-"}` : ""}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleExportChat} className="px-3 py-1 bg-indigo-600 rounded hover:bg-indigo-500">
            {isExporting ? "Exporting..." : "Export Chat"}
          </button>
        </div>
      </div>

      <div className="flex gap-4 mb-4">
        <input
          placeholder="Search messages, moderator notes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="p-2 rounded bg-gray-800 flex-1"
        />

        <select className="p-2 rounded bg-gray-800" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All</option>
          <option value="text">Text</option>
          <option value="media">Media</option>
          <option value="deleted">Deleted</option>
        </select>

        <div className="p-2 bg-gray-800 rounded text-sm">
          Showing <strong>{filteredMessages.length}</strong> messages (page {page})
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Messages column */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <div>Loading messages...</div>
          ) : filteredMessages.length === 0 ? (
            <div className="p-3 bg-gray-800 rounded">No messages found with current filters.</div>
          ) : (
            filteredMessages.map((m) => (
              <MessageRow key={m.id} message={m} onAction={handleAction} />
            ))
          )}

          {/* Pagination controls */}
          <div className="flex justify-between items-center mt-4">
            <div>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 bg-gray-800 rounded mr-2">
                Prev
              </button>
              <button onClick={() => setPage((p) => p + 1)} className="px-3 py-1 bg-gray-800 rounded">
                Next
              </button>
            </div>
            <div className="text-gray-400 text-sm">Page size: {pageSize}</div>
          </div>
        </div>

        {/* Right column: recordings + chat metadata */}
        <div className="space-y-4">
          <div className="p-3 bg-gray-800 rounded">
            <h3 className="font-semibold">Chat Info</h3>
            <div className="text-sm text-gray-400 mt-2">
              <div>Chat code: <strong>{chat ? chat.chat_code : chatCode}</strong></div>
              <div>Chat ID: {chat ? chat.id : "-"}</div>
              <div>Is group: {chat ? String(chat.is_group) : "-"}</div>
              <div>Created: {chat ? formatDate(chat.created_at) : "-"}</div>
            </div>
            <div className="mt-3">
              <button
                onClick={async () => {
                  if (!window.confirm("Flag this chat for manual review?")) return;
                  try {
                    const res = await fetch(`${API_BASE}/admin/chats/${encodeURIComponent(chatCode)}/flag`, {
                      method: "POST",
                      headers: authHeaders(),
                      body: JSON.stringify({ reason: "manual_flag_by_admin" }),
                    });
                    if (!res.ok) throw new Error("failed");
                    alert("Chat flagged");
                  } catch (e) {
                    alert("Failed to flag chat: " + (e.message || e));
                  }
                }}
                className="mt-3 px-3 py-1 bg-yellow-600 rounded"
              >
                Flag chat
              </button>
            </div>
          </div>

          <div className="p-3 bg-gray-800 rounded">
            <h3 className="font-semibold">Call Recordings</h3>
            {recordings.length === 0 ? (
              <div className="text-gray-400 mt-2">No recordings for this chat</div>
            ) : (
              <div className="space-y-3 mt-2">
                {recordings.map((r) => (
                  <div key={r.recordingId || r.id} className="bg-gray-900 p-2 rounded">
                    <div className="text-sm text-gray-400">Started: {formatDate(r.started_at || r.timestamp)}</div>
                    <div className="mt-2">
                      <video controls className="w-full rounded">
                        <source src={`${API_BASE}${r.url || r.recording_url}`} />
                      </video>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <a href={`${API_BASE}${r.url || r.recording_url}`} target="_blank" rel="noreferrer" className="px-3 py-1 bg-blue-600 rounded">
                        Download
                      </a>
                      <button onClick={async () => {
                        if (!window.confirm("Mark this recording for review?")) return;
                        try {
                          await fetch(`${API_BASE}/admin/recordings/${encodeURIComponent(r.recordingId || r.id)}/flag`, {
                            method: "POST",
                            headers: authHeaders(),
                            body: JSON.stringify({ reason: "review_requested" }),
                          });
                          alert("Recording flagged");
                        } catch (e) {
                          alert("Failed: " + (e.message || e));
                        }
                      }} className="px-3 py-1 bg-yellow-600 rounded">
                        Flag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 bg-gray-800 rounded">
            <h3 className="font-semibold">Quick Actions</h3>
            <div className="flex flex-col gap-2 mt-2">
              <button onClick={async () => {
                if (!window.confirm("Delete entire chat (soft-delete)? This will mark messages deleted and log the action.")) return;
                try {
                  const resp = await fetch(`${API_BASE}/admin/chats/${encodeURIComponent(chatCode)}/delete`, {
                    method: "POST",
                    headers: authHeaders(),
                    credentials: "include",
                  });
                  if (!resp.ok) throw new Error("failed to delete chat");
                  alert("Chat deleted (soft).");
                } catch (e) {
                  alert("Failed: " + (e.message || e));
                }
              }} className="px-3 py-1 bg-red-700 rounded">Delete Chat</button>

              <button onClick={async () => {
                if (!window.confirm("Export and download chat?")) return;
                await handleExportChat();
              }} className="px-3 py-1 bg-indigo-600 rounded">Export Chat</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
