import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";

// ---------- API Helpers (replace URLs with your backend) ----------
const API_BASE = "https://your-backend.example.com";

async function fetchUsersAPI(groupId) {
  const res = await fetch(`${API_BASE}/api/users?groupId=${groupId}`);
  return await res.json();
}
async function fetchMessagesAPI(groupId) {
  const res = await fetch(`${API_BASE}/api/messages?groupId=${groupId}`);
  return await res.json();
}
async function sendMessageAPI(groupId, content) {
  const res = await fetch(`${API_BASE}/api/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ groupId, content }),
  });
  return await res.json();
}
async function editMessageAPI(msgId, content) {
  await fetch(`${API_BASE}/api/messages/${msgId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
}
async function deleteMessageAPI(msgId) {
  await fetch(`${API_BASE}/api/messages/${msgId}`, { method: "DELETE" });
}
async function reactMessageAPI(msgId, reaction) {
  await fetch(`${API_BASE}/api/messages/${msgId}/react`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reaction }),
  });
}
async function uploadMediaAPI(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/media`, { method: "POST", body: formData });
  return await res.json(); // { url, type }
}
async function fetchAgoraToken(channelName, uid) {
  const res = await fetch(`${API_BASE}/api/agora/token?channelName=${channelName}&uid=${uid}`);
  return await res.json(); // { token, appId }
}
async function fetchRequestsAPI(userId) {
  const res = await fetch(`${API_BASE}/message-requests?userId=${userId}`);
  return await res.json();
}
async function acceptRequestAPI(reqId, senderId) {
  await fetch(`${API_BASE}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sender_id: senderId }),
  });
  await fetch(`${API_BASE}/message-requests/${reqId}`, { method: "DELETE" });
}
async function rejectRequestAPI(reqId) {
  await fetch(`${API_BASE}/message-requests/${reqId}`, { method: "DELETE" });
}

// ---------- Single Page Messages Component ----------
export default function MessagesPage({ currentUser }) {
  const [tab, setTab] = useState("dm"); // "dm", "group", "requests"
  const [groupId, setGroupId] = useState("demo-group");
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [requests, setRequests] = useState([]);
  const [groupTitle, setGroupTitle] = useState("Group Chat");
  const [showUsersDropdown, setShowUsersDropdown] = useState(false);
  const [client, setClient] = useState(null);

  const msgRef = useRef();

  // ---------- Load data ----------
  useEffect(() => {
    async function init() {
      if (tab === "group") {
        const fetchedUsers = await fetchUsersAPI(groupId);
        setUsers(fetchedUsers);
        const fetchedMessages = await fetchMessagesAPI(groupId);
        setMessages(fetchedMessages);

        const agoraClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        setClient(agoraClient);
        await joinAgora(agoraClient);
      } else if (tab === "requests") {
        const reqs = await fetchRequestsAPI(currentUser.id);
        setRequests(reqs);
      }
    }
    init();
  }, [tab, groupId]);

  const joinAgora = async (client) => {
    try {
      const { token, appId } = await fetchAgoraToken(groupId, currentUser.id);
      const localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      const localVideoTrack = await AgoraRTC.createCameraVideoTrack();
      await client.join(appId, groupId, token, currentUser.id);
      await client.publish([localAudioTrack, localVideoTrack]);

      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);
        if (mediaType === "video") {
          const remoteVideo = document.createElement("div");
          remoteVideo.id = `user-${user.uid}`;
          remoteVideo.style.width = "320px";
          remoteVideo.style.height = "240px";
          document.getElementById("video-container").appendChild(remoteVideo);
          user.videoTrack.play(remoteVideo);
        }
        if (mediaType === "audio") user.audioTrack.play();
      });
      client.on("user-unpublished", (user) => {
        const el = document.getElementById(`user-${user.uid}`);
        if (el) el.remove();
      });
    } catch (err) {
      console.error("Agora join failed", err);
    }
  };

  const scrollToBottom = () => {
    if (msgRef.current) msgRef.current.scrollTop = msgRef.current.scrollHeight;
  };

  // ---------- Handlers ----------
  const handleSendMessage = async (content) => {
    const newMsg = await sendMessageAPI(groupId, content);
    setMessages((prev) => [...prev, newMsg]);
    scrollToBottom();
  };
  const handleEditMessage = async (msgId, content) => {
    await editMessageAPI(msgId, content);
    setMessages((prev) => prev.map(m => m.id === msgId ? { ...m, content, edited: true } : m));
  };
  const handleDeleteMessage = async (msgId) => {
    await deleteMessageAPI(msgId);
    setMessages((prev) => prev.map(m => m.id === msgId ? { ...m, deleted: true } : m));
  };
  const handleReactMessage = async (msgId, reaction) => {
    await reactMessageAPI(msgId, reaction);
    setMessages((prev) => prev.map(m => m.id === msgId ? { ...m, reactions: [reaction] } : m));
  };
  const handleUploadMedia = async (file) => {
    const uploaded = await uploadMediaAPI(file);
    await handleSendMessage(uploaded.url);
  };
  const handleAcceptRequest = async (req) => {
    await acceptRequestAPI(req.id, req.sender.id);
    setRequests(prev => prev.filter(r => r.id !== req.id));
  };
  const handleRejectRequest = async (req) => {
    await rejectRequestAPI(req.id);
    setRequests(prev => prev.filter(r => r.id !== req.id));
  };

  // ---------- Render ----------
  return (
    <div className="messages-page flex flex-col h-screen bg-gray-900 text-white">
      {/* Tabs */}
      <div className="tabs flex justify-around p-2 bg-gray-800">
        <button onClick={() => setTab("dm")} className={tab==="dm"?"font-bold":"text-gray-400"}>DM</button>
        <button onClick={() => setTab("group")} className={tab==="group"?"font-bold":"text-gray-400"}>Group Chat</button>
        <button onClick={() => setTab("requests")} className={tab==="requests"?"font-bold":"text-gray-400"}>Requests</button>
      </div>

      {/* DM Placeholder */}
      {tab === "dm" && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-300">Select a chat to start messaging.</p>
        </div>
      )}

      {/* Group Chat */}
      {tab === "group" && (
        <div className="flex-1 flex flex-col">
          <div className="header flex justify-between items-center p-3 bg-gray-800 sticky top-0 z-10">
            <button onClick={() => setShowUsersDropdown(!showUsersDropdown)}>Users</button>
            <h2>{groupTitle}</h2>
            <button onClick={() => {
              const newTitle = prompt("Edit group title:", groupTitle);
              if (newTitle) setGroupTitle(newTitle);
            }}>Edit</button>
          </div>

          {showUsersDropdown && (
            <div className="p-2 bg-gray-700 rounded absolute z-20">
              {users.map(u => <div key={u.id}>{u.name}</div>)}
            </div>
          )}

          <div id="video-container" className="flex flex-wrap gap-2 p-2"></div>

          <div ref={msgRef} className="flex-1 overflow-y-auto p-2 space-y-2">
            {messages.map(msg => (
              <div key={msg.id} className={`p-2 rounded ${msg.sender_id===currentUser.id?"bg-green-500 text-black":"bg-gray-700"}`}>
                <div className="flex justify-between items-center">
                  {msg.sender_id!==currentUser.id && <strong>{msg.sender_name}</strong>}
                  <span className="text-xs">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                </div>
                <div dangerouslySetInnerHTML={{__html: msg.content}} />
                <div className="flex gap-2 mt-1">
                  <button onClick={() => handleReactMessage(msg.id, "❤️")}>❤️</button>
                  {msg.sender_id===currentUser.id && <button onClick={() => handleEditMessage(msg.id, prompt("Edit message", msg.content))}>✏️</button>}
                  {msg.sender_id===currentUser.id && <button onClick={() => handleDeleteMessage(msg.id)}>🗑️</button>}
                </div>
              </div>
            ))}
          </div>

          {/* Chat Controls */}
          <div className="flex items-center gap-2 p-2 bg-gray-800">
            <input type="text" placeholder="Type a message..." className="flex-1 p-2 rounded" id="msg-input"/>
            <input type="file" id="file-input" style={{ display: "none" }} onChange={e => Array.from(e.target.files).forEach(f => handleUploadMedia(f))}/>
            <button onClick={() => document.getElementById("file-input").click()}>🖼️</button>
            <button onClick={() => {
              const val = document.getElementById("msg-input").value.trim();
              if (val) { handleSendMessage(val); document.getElementById("msg-input").value=""; }
            }}>➡️</button>
          </div>
        </div>
      )}

      {/* Message Requests */}
      {tab === "requests" && (
        <div className="flex-1 p-4 overflow-y-auto">
          {requests.length === 0 ? (
            <p>No new requests.</p>
          ) : requests.map(req => (
            <div key={req.id} className="p-3 mb-2 bg-gray-800 rounded flex justify-between items-center">
              <div>
                <strong>{req.sender.username}</strong>
                <p>{req.message_content}</p>
              </div>
              <div className="flex gap-2">
                <button className="bg-green-500 px-2 py-1 rounded" onClick={() => handleAcceptRequest(req)}>Accept</button>
                <button className="bg-red-500 px-2 py-1 rounded" onClick={() => handleRejectRequest(req)}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
