import { useState, useEffect, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng"; // ensure installed
import EmojiPicker from "emoji-picker-react"; // or similar for reactions
import MicRecorder from "mic-recorder-to-mp3"; // for voice messages

export default function ChatModule({ chat, active, onOpen, onClose, backendUrl }) {
  const [messages, setMessages] = useState(chat.messages || []);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recorder, setRecorder] = useState(null);
  const messagesEndRef = useRef();

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initialize voice recorder
  useEffect(() => {
    setRecorder(new MicRecorder({ bitRate: 128 }));
  }, []);

  // --- Send Text Message ---
  const sendMessage = async () => {
    if (!newMessage.trim()) return;
    const res = await fetch(`${backendUrl}/chats/${chat.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ text: newMessage, type: "text" }),
    });
    const data = await res.json();
    if (data.success) setMessages([...messages, data.message]);
    setNewMessage("");
  };

  // --- Send Reaction ---
  const sendReaction = async (emoji, messageId) => {
    await fetch(`${backendUrl}/chats/${chat.id}/messages/${messageId}/reaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ emoji }),
    });
  };

  // --- Voice Recording ---
  const startRecording = () => {
    if (!recorder) return;
    recorder.start().then(() => setRecording(true));
  };
  const stopRecording = async () => {
    recorder.stop().getMp3().then(async ([buffer, blob]) => {
      const file = new File(buffer, "voice.mp3", { type: blob.type });
      const formData = new FormData();
      formData.append("voice", file);

      await fetch(`${backendUrl}/chats/${chat.id}/messages`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      setRecording(false);
    });
  };

  // --- GIF Selection ---
  const sendGif = async (gifUrl) => {
    await fetch(`${backendUrl}/chats/${chat.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "gif", url: gifUrl }),
      credentials: "include",
    });
  };

  // --- Agora Call ---
  const startCall = async (type = "video") => {
    const tokenRes = await fetch(`${backendUrl}/agora/token?chatId=${chat.id}`);
    const { appId, token, channel } = await tokenRes.json();
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    await client.join(appId, channel, token, null);

    if (type === "video") {
      const localVideoTrack = await AgoraRTC.createCameraVideoTrack();
      await client.publish([localVideoTrack]);
      // Display local video in UI
    } else if (type === "audio") {
      const localAudioTrack = await AgoraRTC.createMicrophoneAudioTrack();
      await client.publish([localAudioTrack]);
    }
  };

  if (!active) {
    return (
      <div
        className="bg-gray-800 p-3 rounded-lg cursor-pointer hover:bg-gray-700"
        onClick={onOpen}
      >
        <p className="font-semibold">{chat.name}</p>
        <p className="text-sm text-gray-400">{chat.lastMessage}</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">{chat.name}</h2>
        <div className="flex gap-2">
          <button onClick={() => startCall("audio")}>🎤</button>
          <button onClick={() => startCall("video")}>📹</button>
          <button onClick={onClose}>✕</button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-2">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-2 rounded ${msg.fromSelf ? "bg-blue-500 ml-auto" : "bg-gray-700"}`}
          >
            {msg.type === "text" && <p>{msg.text}</p>}
            {msg.type === "gif" && <img src={msg.url} alt="gif" className="w-48 rounded" />}
            {msg.type === "voice" && <audio src={msg.url} controls />}
            <div className="flex gap-1 mt-1">
              <button onClick={() => sendReaction("❤️", msg.id)}>❤️</button>
              <button onClick={() => sendReaction("😂", msg.id)}>😂</button>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef}></div>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-1 p-2 rounded bg-gray-800 text-white"
          placeholder="Type a message..."
        />
        <button onClick={sendMessage} className="px-4 py-2 bg-blue-500 rounded">
          Send
        </button>
        {!recording ? (
          <button onMouseDown={startRecording} onMouseUp={stopRecording}>🎤</button>
        ) : (
          <span>Recording...</span>
        )}
        <button onClick={() => setShowEmoji(!showEmoji)}>😀</button>
      </div>

      {showEmoji && <EmojiPicker onEmojiClick={(e) => setNewMessage(newMessage + e.emoji)} />}
    </div>
  );
}
