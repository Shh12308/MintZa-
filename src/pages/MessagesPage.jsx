import React, { useState, useEffect, useRef } from "react";
import { useSwipeable } from "react-swipeable";
import ChatModule from "./ChatModule";
import GroupChatModule from "./GroupChatModule";
import { BACKEND_URL } from "../config";
import io from "socket.io-client";

const socket = io(BACKEND_URL, { autoConnect: false });

// Edge (px) from left which counts as an edge-swipe start
const EDGE = 20;

export default function MessagesPage({ user }) {
  const [currentChat, setCurrentChat] = useState(null); // selected chat object
  const [chats, setChats] = useState([]); // { id, _id, name, type, members, unread }
  const [creatingChat, setCreatingChat] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const listRef = useRef(null);

  // Load chats and unread counts from backend
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/chats`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const data = await res.json();
        if (data.success) {
          // Normalize fields to have id/_id depending on your backend
          const normalized = data.chats.map(c => ({
            id: c._id || c.id,
            _id: c._id || c.id,
            name: c.name,
            type: c.type || (c.members && c.members.length > 2 ? "group" : "dm"),
            members: c.members || [],
            unread: c.unread || 0
          }));
          setChats(normalized);
        }
      } catch (err) {
        console.error("Failed to load chats", err);
      }
    };
    fetchChats();

    // real-time socket for unread updates
    socket.connect();
    socket.emit("identify", { token: localStorage.getItem("token") });

    // new message -> increment unread count (unless currently viewing that chat)
    socket.on("new_message", (msg) => {
      setChats(prev => prev.map(c => {
        if ((c._id || c.id) === msg.chatId) {
          // if currently viewing this chat, don't increment and optionally mark read
          if (currentChat && (currentChat._id === msg.chatId || currentChat.id === msg.chatId)) {
            // optionally mark read via backend
            socket.emit("read_messages", { chatId: msg.chatId, messageIds: [msg.id] });
            return { ...c, unread: 0 };
          }
          return { ...c, unread: (c.unread || 0) + 1 };
        }
        return c;
      }));
    });

    // sync when someone updates chat (e.g., name change, member change)
    socket.on("chat_updated", (updated) => {
      setChats(prev => prev.map(c => c._id === updated._id ? { ...c, ...updated } : c));
    });

    return () => {
      socket.off("new_message");
      socket.off("chat_updated");
      socket.disconnect();
    };
  }, [currentChat]);

  // Create chat (DM or group)
  const createChat = async () => {
    if (!newChatName.trim() || selectedUsers.length === 0) return alert("Name and members required");
    try {
      const res = await fetch(`${BACKEND_URL}/api/chats/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({
          name: newChatName,
          members: selectedUsers,
          type: selectedUsers.length === 1 ? "dm" : "group"
        })
      });
      const data = await res.json();
      if (data.success) {
        const newC = {
          id: data.chat._id || data.chat.id,
          _id: data.chat._id || data.chat.id,
          name: data.chat.name,
          type: data.chat.type || (selectedUsers.length === 1 ? "dm" : "group"),
          members: data.chat.members || selectedUsers,
          unread: 0
        };
        setChats(prev => [newC, ...prev]);
        setCreatingChat(false);
        setNewChatName("");
        setSelectedUsers([]);
        // automatically open new chat
        setCurrentChat(newC);
      } else {
        alert("Failed to create chat: " + data.error);
      }
    } catch (err) {
      console.error("Create chat failed", err);
      alert("Create failed");
    }
  };

  // Edge-swipe handlers (A1 - left edge only)
  // We'll use react-swipeable and check the starting X coordinate
  const handlers = useSwipeable({
    onSwipedRight: (eventData) => {
      // eventData.initial exists and is [x, y] — be defensive
      const initX = eventData.event && eventData.initial ? eventData.initial[0] : (eventData.event && eventData.event.touches && eventData.event.touches[0] ? eventData.event.touches[0].clientX : null);
      if (initX !== null && initX <= EDGE) {
        // only navigate back when swipe started at the left edge
        setCurrentChat(null);
      }
    },
    delta: 50, // minimum distance(px) for swipe
    trackTouch: true,
    trackMouse: false
  });

  // When opening a chat, mark unread as read and tell server
  const openChat = (chat) => {
    setCurrentChat(chat);
    // mark read on server
    socket.emit("read_messages", { chatId: chat._id || chat.id });
    setChats(prev => prev.map(c => (c._id === (chat._id || chat.id) || c.id === (chat._id || chat.id)) ? { ...c, unread: 0 } : c));
  };

  // Render create chat UI
  if (creatingChat) {
    return (
      <div className="p-4 h-screen" {...handlers}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Create new Chat</h3>
          <button onClick={() => setCreatingChat(false)} className="px-2 py-1 bg-gray-300 rounded">Close</button>
        </div>

        <input
          placeholder="Chat name"
          value={newChatName}
          onChange={e => setNewChatName(e.target.value)}
          className="border p-2 mb-3 w-full rounded"
        />

        <input
          placeholder="User IDs (comma-separated)"
          value={selectedUsers.join(",")}
          onChange={e => setSelectedUsers(e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
          className="border p-2 mb-3 w-full rounded"
        />

        <div className="flex space-x-2">
          <button onClick={createChat} className="bg-blue-600 text-white px-4 py-2 rounded">Create</button>
          <button onClick={() => setCreatingChat(false)} className="bg-gray-500 text-white px-4 py-2 rounded">Cancel</button>
        </div>
      </div>
    );
  }

  // If a chat is open, render the respective module wrapped with swipe handlers (edge only)
  if (currentChat) {
    return (
      <div {...handlers} className="h-screen relative bg-black text-white">
        {/* small animated back hint bar on the left edge for mobile users */}
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 12, zIndex: 50 }}>
          <div style={{ position: "absolute", top: 12, left: 0, width: 6, height: 36, borderRadius: 4, background: "rgba(255,255,255,0.06)" }} />
        </div>

        <button
          onClick={() => setCurrentChat(null)}
          style={{ position: "absolute", top: 12, left: 12, zIndex: 60 }}
          className="bg-gray-800 text-white px-2 py-1 rounded"
        >
          Back
        </button>

        <div style={{ paddingTop: 56 }}>
          {currentChat.type === "dm" ? (
            <ChatModule chat={currentChat} isAdult={user.age >= 18} />
          ) : (
            <GroupChatModule group={currentChat} user={user} />
          )}
        </div>
      </div>
    );
  }

  // Default - chat list view
  return (
    <div className="p-4 h-screen bg-gray-900 text-white" ref={listRef}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold">Messages</h2>
        <div className="flex items-center space-x-2">
          <button onClick={() => setCreatingChat(true)} className="bg-blue-600 px-3 py-1 rounded">+</button>
        </div>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 120px)" }}>
        {chats.length === 0 && <div className="text-gray-400">No chats yet</div>}

        {chats.map(chat => {
          const displayName = chat.name || (chat.type === "dm" ? (chat.members && chat.members.find(m => m !== user.id)) || "DM" : chat.name || "Group");
          return (
            <div
              key={chat.id || chat._id}
              onClick={() => openChat(chat)}
              className="p-3 mb-2 rounded bg-gray-800 hover:bg-gray-700 cursor-pointer flex items-center justify-between"
            >
              <div>
                <div className="font-semibold">{displayName}</div>
                <div className="text-sm text-gray-400">{chat.type === "group" ? "Group chat" : "Direct message"}</div>
              </div>

              <div className="flex items-center space-x-3">
                {chat.unread > 0 && (
                  <div className="bg-red-600 text-white px-2 py-0.5 rounded-full text-xs">
                    {chat.unread}
                  </div>
                )}
                <div className="text-sm text-gray-400">{chat.type === "group" ? "G" : "D"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
