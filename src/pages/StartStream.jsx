// src/pages/StreamerLive.jsx
import { useState, useEffect } from "react";
import { createClient, AgoraVideoPlayer } from "agora-rtc-react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { socket } from "../utils/socket";

const API_BASE = import.meta.env.VITE_BACKEND_URL;

export default function StreamerLive() {
  // ───────── FORM STATE ─────────
  const [title, setTitle] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [category, setCategory] = useState("general");
  const [tags, setTags] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [delay, setDelay] = useState(0);
  const [autoRecord, setAutoRecord] = useState(true);
  const [agreed, setAgreed] = useState(false);

  // ───────── STREAM STATE ─────────
  const [isMinor, setIsMinor] = useState(null);
  const [stream, setStream] = useState(null);
  const [joined, setJoined] = useState(false);
  const [localTracks, setLocalTracks] = useState({ videoTrack: null, audioTrack: null });

  // ───────── LIVE DATA ─────────
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState([]);
  const [chat, setChat] = useState("");
  const [balance, setBalance] = useState(0);

  // ───────── GIFTS / DONATIONS ─────────
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [topGifters, setTopGifters] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);

  // ───────── JOIN REQUESTS ─────────
  const [joinRequests, setJoinRequests] = useState([]);

  const gifts = [
    { name: "Rose", price: 10, type: "rose", sound: "/sounds/rose.mp3" },
    { name: "Rocket", price: 50, type: "rocket", sound: "/sounds/rocket.mp3" },
    { name: "Diamond", price: 100, type: "diamond", sound: "/sounds/diamond.mp3" }
  ];

  const client = createClient({ mode: "rtc", codec: "vp8" });
  const token = localStorage.getItem("token");

  // ───────── AGE CHECK ─────────
  useEffect(() => {
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        const dob = new Date(data.user.dob);
        const age = new Date().getFullYear() - dob.getFullYear();
        setIsMinor(age < 18);
      });
  }, []);

  // ───────── START STREAM ─────────
  const startStream = async () => {
    if (!title || !agreed || isMinor) return alert("Check requirements");

    let thumbnail = "";
    if (thumbnailFile) {
      const fd = new FormData();
      fd.append("file", thumbnailFile);
      const up = await fetch(`${API_BASE}/api/upload/thumbnail`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const upData = await up.json();
      thumbnail = upData.url;
    }

    const res = await fetch(`${API_BASE}/api/livestreams/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        title,
        category,
        tags: tags.split(","),
        privacy,
        delay,
        autoRecord,
        thumbnail
      })
    });

    const data = await res.json();
    setStream(data);
    joinAgora(data.stream_id);
  };

  // ───────── AGORA ─────────
  const joinAgora = async (channel) => {
    const res = await fetch(`${API_BASE}/api/agora/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ channelName: channel })
    });

    const { appId, token: agoraToken, uid } = await res.json();
    await client.join(appId, channel, agoraToken, uid);

    const audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
    const videoTrack = await AgoraRTC.createCameraVideoTrack();

    setLocalTracks({ audioTrack, videoTrack });
    await client.publish([audioTrack, videoTrack]);
    setJoined(true);

    socket.emit("join-stream", channel);
  };

  // ───────── SOCKET EVENTS ─────────
  useEffect(() => {
    if (!stream) return;

    socket.on("viewer-count", setViewers);
    socket.on("chat-message", msg => setMessages(m => [...m, msg]));
    socket.on("gift-received", gift => animateGift(gift));
    socket.on("top-gifters", setTopGifters);
    socket.on("recent-donations", setRecentDonations);

    socket.on("join-request", req =>
      setJoinRequests(r => [...r, req])
    );

    return () => socket.off();
  }, [stream]);

  // ───────── CHAT ─────────
  const sendMessage = () => {
    socket.emit("chat-message", {
      streamId: stream.stream_id,
      text: chat
    });
    setChat("");
  };

  // ───────── GIFTS ─────────
  const animateGift = gift => {
    const id = Date.now();
    new Audio(gift.sound).play();
    setGiftsFlying(g => [...g, { ...gift, id }]);
    setTimeout(() => setGiftsFlying(g => g.filter(x => x.id !== id)), 4000);
  };

  // ───────── JOIN REQUEST ACTIONS ─────────
  const acceptJoin = req => {
    socket.emit("accept-join", {
      streamId: stream.stream_id,
      userId: req.userId
    });
    setJoinRequests(r => r.filter(x => x.userId !== req.userId));
  };

  const rejectJoin = req => {
    socket.emit("reject-join", {
      streamId: stream.stream_id,
      userId: req.userId
    });
    setJoinRequests(r => r.filter(x => x.userId !== req.userId));
  };

  if (isMinor === null) return <p>Loading...</p>;

  // ───────── UI ─────────
  return (
    <div className="p-5 bg-black text-white min-h-screen grid grid-cols-1 lg:grid-cols-3 gap-4">

      {!stream ? (
        <div className="lg:col-span-3">
          <h1 className="text-3xl font-bold mb-4">Start Livestream</h1>
          <input className="w-full p-3 mb-3" placeholder="Title" onChange={e => setTitle(e.target.value)} />
          <input className="w-full p-3 mb-3" placeholder="Tags" onChange={e => setTags(e.target.value)} />
          <input type="file" className="mb-3" onChange={e => setThumbnailFile(e.target.files[0])} />
          <label className="flex gap-2 mb-3">
            <input type="checkbox" onChange={e => setAgreed(e.target.checked)} /> Agree to rules
          </label>
          <button onClick={startStream} className="bg-blue-600 px-6 py-3 rounded font-bold">
            Go Live
          </button>
        </div>
      ) : (
        <>
          {/* VIDEO */}
          <div className="lg:col-span-2 relative">
            {joined && <AgoraVideoPlayer videoTrack={localTracks.videoTrack} className="w-full h-[400px]" />}
            <p className="absolute top-2 left-2 text-red-500">🔴 {viewers}</p>
          </div>

          {/* SIDEBAR */}
          <div>
            {/* CHAT */}
            <div className="bg-gray-900 p-2 h-48 overflow-y-auto">
              {messages.map((m, i) => <p key={i}><b>{m.user}</b>: {m.text}</p>)}
            </div>
            <input
              className="w-full p-2 bg-gray-800 mt-2"
              value={chat}
              onChange={e => setChat(e.target.value)}
              onKeyDown={e => e.key === "Enter" && sendMessage()}
            />

            {/* JOIN REQUESTS */}
            <div className="bg-gray-900 p-3 mt-3">
              <h3 className="font-bold mb-2">🙋 Join Requests</h3>
              {joinRequests.map(req => (
                <div key={req.userId} className="flex justify-between mb-2">
                  <span>{req.username}</span>
                  <div className="flex gap-2">
                    <button onClick={() => acceptJoin(req)} className="bg-green-600 px-2">Accept</button>
                    <button onClick={() => rejectJoin(req)} className="bg-red-600 px-2">Reject</button>
                  </div>
                </div>
              ))}
            </div>

            {/* LEADERBOARDS */}
            <div className="bg-gray-900 p-3 mt-3">
              <h3>🏆 Top Gifters</h3>
              {topGifters.map((g, i) => <p key={i}>{g.username} – {g.amount}</p>)}
            </div>

            <div className="bg-gray-900 p-3 mt-3">
              <h3>💸 Recent Donations</h3>
              {recentDonations.map((d, i) => <p key={i}>{d.username} – ${d.amount}</p>)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
