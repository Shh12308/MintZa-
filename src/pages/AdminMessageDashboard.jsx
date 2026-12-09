// AdminMessageDashboard.js
import { useEffect, useState } from "react";
import io from "socket.io-client";
import { BACKEND_URL } from "../utils/api";

const socket = io(BACKEND_URL);

export default function AdminMessageDashboard() {
  const [messages, setMessages] = useState([]);
  const [media, setMedia] = useState([]);
  const [recordings, setRecordings] = useState([]);

  useEffect(() => {
    // Tell socket we are an admin to join admin room (send token)
    socket.emit("identify", { token: localStorage.getItem("token") });

    socket.on("message_admin_feed", (m) => setMessages(prev => [m, ...prev]));
    socket.on("media_admin_feed", (m) => setMedia(prev => [m, ...prev]));
    socket.on("recording_admin_feed", (r) => setRecordings(prev => [r, ...prev]));

    return () => {
      socket.off("message_admin_feed");
      socket.off("media_admin_feed");
      socket.off("recording_admin_feed");
    };
  }, []);

  return (
    <div className="p-4 bg-gray-900 text-white h-screen overflow-y-auto">
      <h1 className="text-2xl mb-3">Admin Live Chat Monitor (Anonymized)</h1>

      <section>
        <h2 className="text-xl">Messages</h2>
        {messages.map((m,i) => (
          <div key={i} className="p-2 bg-gray-800 my-1 rounded">
            <div><strong>Chat:</strong> {m.chatId}</div>
            <div><strong>From:</strong> {m.sender}</div>
            <div>{m.content}</div>
            <div className="text-sm text-gray-400">{new Date(m.timestamp).toLocaleString()}</div>
          </div>
        ))}
      </section>

      <section className="mt-4">
        <h2 className="text-xl">Media</h2>
        {media.map((m,i) => (
          <div key={i} className="p-2 bg-gray-800 my-1 rounded">
            <div><strong>Chat</strong> {m.chatId}</div>
            <div><strong>Uploader</strong> {m.uploader}</div>
            <a href={`${BACKEND_URL}${m.mediaUrl}`} target="_blank" rel="noreferrer">Open</a>
            <div className="text-sm text-gray-400">{new Date(m.timestamp).toLocaleString()}</div>
          </div>
        ))}
      </section>

      <section className="mt-4">
        <h2 className="text-xl">Recordings</h2>
        {recordings.map((r,i) => (
          <div key={i} className="p-2 bg-gray-800 my-1 rounded">
            <div><strong>Chat</strong> {r.chatId}</div>
            <div><strong>Uploader</strong> {r.uploader}</div>
            <a href={`${BACKEND_URL}${r.url}`} target="_blank" rel="noreferrer">Download Recording</a>
            <div className="text-sm text-gray-400">{new Date(r.timestamp).toLocaleString()}</div>
          </div>
        ))}
      </section>
    </div>
  );
}
