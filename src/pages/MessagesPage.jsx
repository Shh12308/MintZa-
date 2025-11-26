// ChatModule.js
import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { BACKEND_URL } from "../config";

const socket = io(BACKEND_URL, { autoConnect: false });

export default function ChatModule({ chat, isAdult }) {
  const [active, setActive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const fileRef = useRef();
  const localStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  useEffect(() => {
    if (!active) return;
    // join chat room
    socket.connect();
    socket.emit("identify", { token: localStorage.getItem("token") }); // optional
    socket.emit("join_chat", { chatId: chat._id || chat.id });
    socket.on("message", (m) => {
      if (m.chatId === (chat._id || chat.id)) setMessages(prev => [...prev, m]);
    });
    return () => {
      socket.emit("leave_chat", { chatId: chat._id || chat.id });
      socket.disconnect();
      socket.off("message");
    };
  }, [active]);

  const sendText = async () => {
    if (!text.trim()) return;
    const res = await fetch(`${BACKEND_URL}/api/chats/${chat._id || chat.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify({ content: text, type: "text" }),
      credentials: "include"
    });
    const data = await res.json();
    if (data.success) setText("");
  };

  // Media upload (adults only)
  const uploadMedia = async (file, mediaType) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("mediaType", mediaType);
    const res = await fetch(`${BACKEND_URL}/api/chats/${chat._id || chat.id}/upload`, {
      method: "POST",
      body: fd,
      headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
    });
    const data = await res.json();
    if (!data.success) alert("Upload failed: " + (data.error || JSON.stringify(data)));
  };

  // --- Simple call + client-side recording flow (adults only) ---
  const startCall = async () => {
    if (!isAdult) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      localStreamRef.current = stream;
      // show local preview (you could attach to video element)
      // start recording
      recordedChunksRef.current = [];
      const options = { mimeType: "video/webm; codecs=vp9,opus" };
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunksRef.current.push(e.data); };
      mediaRecorder.onstop = async () => {
        // assemble blob and upload to /recordings
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const f = new File([blob], `call-${Date.now()}.webm`, { type: "video/webm" });
        const fd = new FormData();
        fd.append("file", f);
        // upload recording
        const res = await fetch(`${BACKEND_URL}/api/chats/${chat._id || chat.id}/recordings`, {
          method: "POST",
          body: fd,
          headers: { "Authorization": `Bearer ${localStorage.getItem("token")}` },
        });
        const data = await res.json();
        if (!data.success) console.error("Upload failed", data);
      };
      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      alert("Call started locally and recording started. (This demo records client side.)");
    } catch (err) {
      console.error(err);
      alert("Could not start call: " + err.message);
    }
  };

  const endCall = () => {
    // stop recording and tracks
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") mediaRecorderRef.current.stop();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop());
        localStreamRef.current = null;
      }
      alert("Call ended — recording uploaded (if supported).");
    } catch (e) { console.error(e); }
  };

  return (
    <div className={`p-3 rounded ${active ? "bg-gray-700" : "bg-gray-800"} mb-2`}>
      <div className="flex justify-between items-center">
        <h3>{chat.name || "Chat"}</h3>
        <div>
          {!active ? <button onClick={() => setActive(true)}>Open</button> : <button onClick={() => setActive(false)}>Close</button>}
        </div>
      </div>

      {active && (
        <div>
          <div className="messages-list max-h-56 overflow-y-auto my-2">
            {messages.map((m, i) => (
              <div key={i} className="mb-1">
                <small className="text-gray-400">{m.sender}</small>
                <div>{m.type === "text" ? m.content : <a href={m.mediaUrl}>Media</a>}</div>
              </div>
            ))}
          </div>

          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type..." />

          <div className="mt-2">
            <button onClick={sendText}>Send</button>

            {/* Media upload button only for adults */}
            {isAdult && (
              <>
                <input ref={fileRef} type="file" onChange={(e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  // simple type mapping
                  const t = file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "voice";
                  uploadMedia(file, t);
                }} />
              </>
            )}

            {/* Call buttons only for adults */}
            {isAdult && (
              <>
                <button onClick={startCall}>Start Call (recorded)</button>
                <button onClick={endCall}>End Call</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
