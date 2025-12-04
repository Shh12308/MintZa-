import React, { useState, useEffect, useRef } from "react";
import { useSwipeable } from "react-swipeable";
import io from "socket.io-client";
import { BACKEND_URL } from "../config";
import OneSignal from "react-onesignal";

// Edge swipe start threshold
const EDGE = 20;

// Socket setup
const socket = io(BACKEND_URL, { autoConnect: false });

// ===== Gallery Picker Component =====
function GalleryPicker({ onSelect, onClose }) {
  const [files, setFiles] = useState([]);
  const handleFiles = (e) => setFiles(Array.from(e.target.files));
  return (
    <div className="absolute inset-0 bg-black bg-opacity-90 z-50 flex flex-col items-center justify-center p-4">
      <input type="file" multiple accept="image/*,video/*" onChange={handleFiles} />
      <div className="flex space-x-2 mt-4">
        <button
          className="bg-blue-600 text-white px-3 py-1 rounded"
          onClick={() => { onSelect(files.map(f => ({ type: f.type.startsWith("image") ? "image" : "video", url: URL.createObjectURL(f) }))); }}
        >
          Send
        </button>
        <button className="bg-gray-500 text-white px-3 py-1 rounded" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

// ===== Chat Module (DM & Group reuse) =====
function ChatModule({ chat, user, customBackground }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [showGallery, setShowGallery] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/chats/${chat._id}/messages`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const data = await res.json();
        if (data.success) setMessages(data.messages);
      } catch (err) { console.error(err); }
    };
    fetchMessages();

    socket.connect();
    socket.emit("join_chat", { chatId: chat._id });

    socket.on("message_update", (msg) => {
      setMessages(prev => prev.map(m => m.id === msg.id ? msg : m));
    });

    socket.on("new_message", (msg) => {
      if (msg.chatId === chat._id) setMessages(prev => [...prev, msg]);
    });

    return () => {
      socket.emit("leave_chat", { chatId: chat._id });
      socket.off("message_update");
      socket.off("new_message");
    };
  }, [chat._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (content = "", media = []) => {
    if (!content.trim() && media.length === 0) return;
    const payload = { content, media, chatId: chat._id };
    socket.emit("send_message", payload);
    setNewMessage("");
    // Trigger OneSignal notification
    OneSignal.sendSelfNotification(
      "New message",
      content || "Sent media",
      null,
      { data: { chatId: chat._id } }
    );
  };

  const editMessage = (id, newContent) => socket.emit("edit_message", { chatId: chat._id, id, content: newContent });
  const deleteMessage = (id) => socket.emit("delete_message", { chatId: chat._id, id });
  const addReaction = (id, emoji) => socket.emit("react_message", { chatId: chat._id, id, emoji });

  return (
    <div className="flex flex-col h-full" style={{ background: customBackground || "#111" }}>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map(msg => (
          <div key={msg.id} className={`p-2 rounded max-w-[80%] ${msg.senderId === user.id ? "bg-blue-700 self-end" : "bg-gray-800 self-start"}`}>
            {msg.deleted ? (
              <i className="text-gray-400">Message deleted</i>
            ) : (
              <>
                {msg.media?.map((m, idx) => (
                  m.type === "image" ? 
                    <img key={idx} src={m.url} className="max-w-full rounded mb-1" /> :
                    <video key={idx} src={m.url} controls className="max-w-full rounded mb-1" />
                ))}
                <span>{msg.content}</span>
                {msg.edited && <span className="text-xs text-gray-400 ml-1">(edited)</span>}
                <div className="flex space-x-2 text-xs mt-1">
                  <button onClick={() => navigator.clipboard.writeText(msg.content)}>Copy</button>
                  {msg.senderId === user.id && (
                    <>
                      <button onClick={() => { const newContent = prompt("Edit message", msg.content); if(newContent!==null) editMessage(msg.id, newContent); }}>Edit</button>
                      <button onClick={() => deleteMessage(msg.id)}>Delete</button>
                    </>
                  )}
                  <button onClick={() => addReaction(msg.id, "❤️")}>❤️ {msg.reactions?.["❤️"]?.length || 0}</button>
                  <button onClick={() => alert("Reported!")}>Report</button>
                </div>
              </>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input + Gallery */}
      <div className="p-2 flex items-center space-x-2 border-t border-gray-700">
        <button onClick={() => setShowGallery(true)} className="px-2 py-1 bg-gray-600 rounded">+</button>
        <input
          type="text"
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          className="flex-1 p-2 rounded bg-gray-800 text-white"
          placeholder="Type a message"
        />
        <button onClick={() => sendMessage(newMessage)} className="px-3 py-1 bg-blue-600 rounded">Send</button>
      </div>

      {showGallery && <GalleryPicker onSelect={(items) => { sendMessage("", items); setShowGallery(false); }} onClose={() => setShowGallery(false)} />}
    </div>
  );
}

// ===== Group Chat Module =====
function GroupChatModule({ group, user, customBackground }) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 bg-gray-800 text-white font-semibold">{group.name}</div>
      <ChatModule chat={group} user={user} customBackground={customBackground} />
    </div>
  );
}

// ===== Messages Page =====
export default function MessagesPage({ user }) {
  const [currentChat, setCurrentChat] = useState(null);
  const [chats, setChats] = useState([]);
  const [creatingChat, setCreatingChat] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [customBackground, setCustomBackground] = useState("");
  const listRef = useRef(null);

  useEffect(() => {
    OneSignal.init({ appId: "YOUR_ONESIGNAL_APP_ID" });

    const fetchChats = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/chats`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
        const data = await res.json();
        if (data.success) {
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
      } catch (err) { console.error("Failed to load chats", err); }
    };
    fetchChats();
  }, []);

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
        setCurrentChat(newC);
      } else alert("Failed to create chat: " + data.error);
    } catch (err) { console.error("Create chat failed", err); alert("Create failed"); }
  };

  const openChat = (chat) => setCurrentChat(chat);

  const handlers = useSwipeable({
    onSwipedRight: (e) => {
      const initX = e.event?.touches ? e.event.touches[0].clientX : (e.initial ? e.initial[0] : null);
      if (initX !== null && initX <= EDGE) setCurrentChat(null);
    },
    delta: 50,
    trackTouch: true,
    trackMouse: false
  });

  // Create chat UI
  if (creatingChat) {
    return (
      <div className="p-4 h-screen" {...handlers}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Create new Chat</h3>
          <button onClick={() => setCreatingChat(false)} className="px-2 py-1 bg-gray-300 rounded">Close</button>
        </div>
        <input placeholder="Chat name" value={newChatName} onChange={e => setNewChatName(e.target.value)} className="border p-2 mb-3 w-full rounded" />
        <input placeholder="User IDs (comma-separated)" value={selectedUsers.join(",")} onChange={e => setSelectedUsers(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} className="border p-2 mb-3 w-full rounded" />
        <div className="flex space-x-2">
          <button onClick={createChat} className="bg-blue-600 text-white px-4 py-2 rounded">Create</button>
          <button onClick={() => setCreatingChat(false)} className="bg-gray-500 text-white px-4 py-2 rounded">Cancel</button>
        </div>
      </div>
    );
  }

  // Open chat view
  if (currentChat) {
    return (
      <div {...handlers} className="h-screen relative">
        <button onClick={() => setCurrentChat(null)} style={{ position: "absolute", top: 12, left: 12, zIndex: 60 }} className="bg-gray-800 text-white px-2 py-1 rounded">Back</button>
        <div style={{ paddingTop: 56 }}>
          {currentChat.type === "dm" ? (
            <ChatModule chat={currentChat} user={user} customBackground={customBackground} />
          ) : (
            <GroupChatModule group={currentChat} user={user} customBackground={customBackground} />
          )}
        </div>
      </div>
    );
  }

  // Default chat list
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
          const displayName = chat.name || (chat.type === "dm" ? (chat.members.find(m => m !== user.id)) || "DM" : chat.name || "Group");
          return (
            <div key={chat.id || chat._id} onClick={() => openChat(chat)} className="p-3 mb-2 rounded bg-gray-800 hover:bg-gray-700 cursor-pointer flex items-center justify-between">
              <div>
                <div className="font-semibold">{displayName}</div>
                <div className="text-sm text-gray-400">{chat.type === "group" ? "Group chat" : "Direct message"}</div>
              </div>
              <div className="flex items-center space-x-3">
                {chat.unread > 0 && <div className="bg-red-600 text-white px-2 py-0.5 rounded-full text-xs">{chat.unread}</div>}
                <div className="text-sm text-gray-400">{chat.type === "group" ? "G" : "D"}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
