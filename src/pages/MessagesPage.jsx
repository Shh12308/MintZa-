import React, { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";

/* ============================================================
   🔐 CRYPTO HELPERS — AES-256-GCM + SHA-256
   (unchanged, same as before)
   ============================================================ */

const GROUP_SECRET = "super-secret-passphrase-change-this";

async function getEncryptionKey() {
  const encoder = new TextEncoder();

  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(GROUP_SECRET),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode("unique-salt-per-group"),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptMessage(plaintext) {
  const encoder = new TextEncoder();
  const key = await getEncryptionKey();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );

  return {
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(ciphertext)),
  };
}

async function decryptMessage(enc) {
  try {
    const key = await getEncryptionKey();
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(enc.iv) },
      key,
      new Uint8Array(enc.data)
    );

    return new TextDecoder().decode(plaintext);
  } catch (e) {
    return "[Unable to decrypt]";
  }
}

async function hashMessage(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ============================================================
   API HELPERS — BACKEND ROUTES
   ============================================================ */

const API_BASE = "https://your-backend.example.com";

async function fetchUsersAPI(groupId) {
  const res = await fetch(`${API_BASE}/api/users?groupId=${groupId}`);
  return await res.json();
}
async function fetchMessagesAPI(groupId) {
  const res = await fetch(`${API_BASE}/api/messages?groupId=${groupId}`);
  return await res.json();
}
async function sendMessageAPI(payload) {
  const res = await fetch(`${API_BASE}/api/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return await res.json();
}
async function editMessageAPI(msgId, encryptedPayload) {
  await fetch(`${API_BASE}/api/messages/${msgId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(encryptedPayload),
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
  const res = await fetch(`${API_BASE}/api/media`, {
    method: "POST",
    body: formData,
  });
  return await res.json();
}
async function fetchAgoraToken(channelName, uid) {
  const res = await fetch(
    `${API_BASE}/api/agora/token?channelName=${channelName}&uid=${uid}`
  );
  return await res.json();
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

/* ============================================================
   ICONS — SVG components (inline, lightweight)
   ============================================================ */

function IconHeart({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 21s-7.5-4.873-10-8.07C-0.28 8.794 4.1 4 8.5 6.5 10.2 7.5 11 9 12 10c1-1 1.8-2.5 3.5-3.5C19.9 4 24.28 8.793 22 12.93 19.5 16.127 12 21 12 21z" />
    </svg>
  );
}

function IconPencil({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 21l3-1 11-11a2.5 2.5 0 0 0-3.5-3.5L6.5 16.5 5 19z"></path>
      <path d="M14.5 6.5l3 3"></path>
    </svg>
  );
}

function IconTrash({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
      <path d="M10 11v6"></path>
      <path d="M14 11v6"></path>
    </svg>
  );
}

function IconImage({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <path d="M21 15l-5-5L5 21"></path>
    </svg>
  );
}

function IconSend({ className = "w-6 h-6" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
    </svg>
  );
}

function IconCheck({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5"></path>
    </svg>
  );
}

function IconX({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6L6 18M6 6l12 12"></path>
    </svg>
  );
}

/* ============================================================
   MAIN MESSAGES PAGE
   ============================================================ */

export default function MessagesPage({ currentUser }) {
  const [tab, setTab] = useState("dm");
  const [groupId, setGroupId] = useState("demo-group");
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [requests, setRequests] = useState([]);
  const [groupTitle, setGroupTitle] = useState("Group Chat");
  const [showUsersDropdown, setShowUsersDropdown] = useState(false);
  const [client, setClient] = useState(null);

  const msgRef = useRef();

  /* -----------------------------
     LOAD GROUP / REQUESTS
  ------------------------------ */
  useEffect(() => {
    async function init() {
      if (tab === "group") {
        const fetchedUsers = await fetchUsersAPI(groupId);
        setUsers(fetchedUsers);

        // Fetch encrypted messages
        const fetchedMessages = await fetchMessagesAPI(groupId);

        // Decrypt all
        const decrypted = await Promise.all(
          fetchedMessages.map(async (m) => {
            const plain = await decryptMessage(m.encrypted);
            return { ...m, content: plain };
          })
        );

        setMessages(decrypted);

        const rtc = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        setClient(rtc);
        await joinAgora(rtc);
      }

      if (tab === "requests") {
        const reqs = await fetchRequestsAPI(currentUser.id);
        setRequests(reqs);
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, groupId]);

  /* -----------------------------
     AGORA JOIN
  ------------------------------ */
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

  /* ============================================================
     MESSAGE HANDLERS (ENCRYPTED)
     ============================================================ */

  const handleSendMessage = async (content) => {
    const encrypted = await encryptMessage(content);
    const hash = await hashMessage(content);

    const newMsg = await sendMessageAPI({
      groupId,
      encrypted,
      hash,
      sender_id: currentUser.id,
    });

    // Store plaintext locally only
    setMessages((prev) => [...prev, { ...newMsg, content }]);
    scrollToBottom();
  };

  const handleEditMessage = async (msgId, newContent) => {
    const encrypted = await encryptMessage(newContent);
    const hash = await hashMessage(newContent);

    await editMessageAPI(msgId, { encrypted, hash });

    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, content: newContent } : m))
    );
  };

  const handleDeleteMessage = async (msgId) => {
    await deleteMessageAPI(msgId);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, deleted: true } : m))
    );
  };

  const handleReactMessage = async (msgId, reaction) => {
    await reactMessageAPI(msgId, reaction);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, reactions: [reaction] } : m))
    );
  };

  const handleUploadMedia = async (file) => {
    const uploaded = await uploadMediaAPI(file);
    await handleSendMessage(uploaded.url);
  };

  const handleAcceptRequest = async (req) => {
    await acceptRequestAPI(req.id, req.sender.id);
    setRequests((prev) => prev.filter((r) => r.id !== req.id));
  };

  const handleRejectRequest = async (req) => {
    await rejectRequestAPI(req.id);
    setRequests((prev) => prev.filter((r) => r.id !== req.id));
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div className="messages-page flex flex-col h-screen bg-gray-900 text-white">
      {/* Tabs */}
      <div className="tabs flex justify-around p-2 bg-gray-800">
        <button
          onClick={() => setTab("dm")}
          className={tab === "dm" ? "font-bold" : "text-gray-400"}
        >
          DM
        </button>
        <button
          onClick={() => setTab("group")}
          className={tab === "group" ? "font-bold" : "text-gray-400"}
        >
          Group Chat
        </button>
        <button
          onClick={() => setTab("requests")}
          className={tab === "requests" ? "font-bold" : "text-gray-400"}
        >
          Requests
        </button>
      </div>

      {/* DM Placeholder */}
      {tab === "dm" && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-300">Select a chat to start messaging.</p>
        </div>
      )}

      {/* GROUP CHAT */}
      {tab === "group" && (
        <div className="flex-1 flex flex-col">
          <div className="header flex justify-between items-center p-3 bg-gray-800 sticky top-0 z-10">
            <button onClick={() => setShowUsersDropdown(!showUsersDropdown)}>
              Users
            </button>
            <h2>{groupTitle}</h2>
            <button
              onClick={() => {
                const newTitle = prompt("Edit group title:", groupTitle);
                if (newTitle) setGroupTitle(newTitle);
              }}
            >
              Edit
            </button>
          </div>

          {showUsersDropdown && (
            <div className="p-2 bg-gray-700 rounded absolute z-20">
              {users.map((u) => (
                <div key={u.id}>{u.name}</div>
              ))}
            </div>
          )}

          <div id="video-container" className="flex flex-wrap gap-2 p-2"></div>

          <div ref={msgRef} className="flex-1 overflow-y-auto p-2 space-y-2">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-2 rounded ${
                  msg.sender_id === currentUser.id
                    ? "bg-green-500 text-black"
                    : "bg-gray-700"
                }`}
              >
                <div className="flex justify-between items-center">
                  {msg.sender_id !== currentUser.id && (
                    <strong>{msg.sender_name}</strong>
                  )}
                  <span className="text-xs">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                <div>{msg.deleted ? "[deleted]" : msg.content}</div>

                {!msg.deleted && (
                  <div className="flex gap-2 mt-1">
                    <button
                      aria-label="React with heart"
                      title="Love"
                      onClick={() => handleReactMessage(msg.id, "heart")}
                      className="p-1 rounded hover:bg-gray-600"
                    >
                      <IconHeart />
                    </button>

                    {msg.sender_id === currentUser.id && (
                      <>
                        <button
                          aria-label="Edit message"
                          title="Edit"
                          onClick={() =>
                            handleEditMessage(
                              msg.id,
                              prompt("Edit message", msg.content)
                            )
                          }
                          className="p-1 rounded hover:bg-gray-600"
                        >
                          <IconPencil />
                        </button>

                        <button
                          aria-label="Delete message"
                          title="Delete"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 rounded hover:bg-gray-600"
                        >
                          <IconTrash />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Chat Controls */}
          <div className="flex items-center gap-2 p-2 bg-gray-800">
            <input
              type="text"
              placeholder="Type a message..."
              className="flex-1 p-2 rounded"
              id="msg-input"
            />
            <input
              type="file"
              id="file-input"
              style={{ display: "none" }}
              onChange={(e) =>
                Array.from(e.target.files).forEach((f) => handleUploadMedia(f))
              }
            />
            <button
              aria-label="Upload image"
              title="Upload"
              onClick={() => document.getElementById("file-input").click()}
              className="p-1 rounded hover:bg-gray-600"
            >
              <IconImage />
            </button>

            <button
              aria-label="Send message"
              title="Send"
              onClick={() => {
                const val = document.getElementById("msg-input").value.trim();
                if (val) {
                  handleSendMessage(val);
                  document.getElementById("msg-input").value = "";
                }
              }}
              className="p-1 rounded bg-blue-600 hover:bg-blue-700"
            >
              <IconSend className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* MESSAGE REQUESTS */}
      {tab === "requests" && (
        <div className="flex-1 p-4 overflow-y-auto">
          {requests.length === 0 ? (
            <p>No new requests.</p>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="p-3 mb-2 bg-gray-800 rounded flex justify-between items-center"
              >
                <div>
                  <strong>{req.sender.username}</strong>
                  <p>{req.message_content}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    aria-label="Accept request"
                    className="bg-green-500 px-2 py-1 rounded flex items-center gap-1"
                    onClick={() => handleAcceptRequest(req)}
                  >
                    <IconCheck />
                    <span>Accept</span>
                  </button>
                  <button
                    aria-label="Reject request"
                    className="bg-red-500 px-2 py-1 rounded flex items-center gap-1"
                    onClick={() => handleRejectRequest(req)}
                  >
                    <IconX />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
