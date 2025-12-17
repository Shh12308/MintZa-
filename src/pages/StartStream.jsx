// src/pages/StreamerDashboard.jsx
import { useState, useEffect } from "react";
import { createClient, AgoraVideoPlayer } from "agora-rtc-react";
import { API_BASE } from "../utils/api";
import { getToken } from "../utils/auth";
import { socket } from "../utils/socket";
import GiftAnimation from "../components/GiftAnimation";

export default function StreamerDashboard() {
  const [streamData, setStreamData] = useState(null);
  const [localTracks, setLocalTracks] = useState({ videoTrack: null, audioTrack: null });
  const [joined, setJoined] = useState(false);

  const [messages, setMessages] = useState([]);
  const [chat, setChat] = useState("");
  const [viewers, setViewers] = useState(0);
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [balance, setBalance] = useState(0);

  const [topGifters, setTopGifters] = useState([]);
  const [recentDonations, setRecentDonations] = useState([]);

  const gifts = [
    { name: "Rose", price: 10, type: "rose", sound: "/sounds/rose.mp3" },
    { name: "Rocket", price: 50, type: "rocket", sound: "/sounds/rocket.mp3" },
    { name: "Diamond", price: 100, type: "diamond", sound: "/sounds/diamond.mp3" },
  ];

  const reactions = ["❤️", "🔥", "👏", "😂"];
  const agoraClient = createClient({ mode: "rtc", codec: "vp8" });

  // ────────────── Load stream & wallet ──────────────
  useEffect(() => {
    const loadStream = async () => {
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/livestreams/current`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setStreamData(data.stream);
    };

    const loadBalance = async () => {
      const token = getToken();
      const res = await fetch(`${API_BASE}/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setBalance(data.balance || 0);
    };

    loadStream();
    loadBalance();
  }, []);

  // ────────────── Join Agora ──────────────
  useEffect(() => {
    if (!streamData) return;

    const joinAgora = async () => {
      const res = await fetch(`${API_BASE}/api/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ channelName: streamData.stream_id }),
      });
      const { appId, token, uid } = await res.json();
      await agoraClient.join(appId, streamData.stream_id, token, uid);

      const [audioTrack, videoTrack] = await Promise.all([
        AgoraRTC.createMicrophoneAudioTrack(),
        AgoraRTC.createCameraVideoTrack(),
      ]);

      setLocalTracks({ audioTrack, videoTrack });
      await agoraClient.publish([audioTrack, videoTrack]);
      setJoined(true);
    };

    joinAgora();
    return () => agoraClient.leave();
  }, [streamData]);

  // ────────────── Socket Events ──────────────
  useEffect(() => {
    if (!streamData) return;

    socket.emit("join-stream", streamData.stream_id);

    socket.on("chat-message", msg => setMessages(m => [...m, msg]));
    socket.on("gift-received", gift => playGift(gift));
    socket.on("viewer-count", setViewers);
    socket.on("reaction", emoji => {
      const id = Date.now();
      setFloatingReactions(r => [...r, { emoji, id }]);
      setTimeout(() => setFloatingReactions(r => r.filter(x => x.id !== id)), 2000);
    });
    socket.on("top-gifters", setTopGifters);
    socket.on("recent-donations", setRecentDonations);

    return () => socket.off();
  }, [streamData]);

  // ────────────── Chat ──────────────
  const sendMessage = () => {
    if (!chat.trim() || !streamData) return;
    socket.emit("chat-message", { streamId: streamData.stream_id, text: chat });
    setChat("");
  };

  // ────────────── Gifts ──────────────
  const playGift = gift => {
    const audio = new Audio(gift.sound);
    audio.volume = 0.5;
    audio.play();
    const id = Date.now();
    setGiftsFlying(prev => [...prev, { ...gift, id }]);
    setTimeout(() => setGiftsFlying(prev => prev.filter(g => g.id !== id)), 4000);
  };

  const sendGift = async gift => {
    if (!streamData) return;
    const res = await fetch(`${API_BASE}/gifts/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ streamId: streamData.stream_id, giftType: gift.type, amount: gift.price }),
    });
    if (!res.ok) return alert("Not enough coins");
    setBalance(b => b - gift.price);
  };

  if (!streamData) return <p>Loading...</p>;

  return (
    <div className="p-5 lg:grid lg:grid-cols-3 gap-4 bg-black text-white">
      {/* Video */}
      <div className="lg:col-span-2 relative w-full aspect-video bg-black">
        {joined && localTracks.videoTrack ? (
          <AgoraVideoPlayer videoTrack={localTracks.videoTrack} className="absolute inset-0 w-full h-full" />
        ) : (
          <img src={streamData.thumbnail} className="absolute inset-0 w-full h-full object-cover" />
        )}

        {giftsFlying.map(g => <GiftAnimation key={g.id} gift={g} />)}
        {floatingReactions.map(r => (
          <div key={r.id} className="absolute bottom-10 left-1/2 text-3xl animate-bounce">{r.emoji}</div>
        ))}

        <p className="absolute top-2 left-2 text-red-500">🔴 {viewers} watching</p>
      </div>

      {/* Chat + Actions */}
      <div className="flex flex-col">
        <div className="h-48 bg-gray-900 rounded p-2 overflow-y-auto">
          {messages.map((m, i) => <p key={i}><b>{m.user}</b>: {m.text}</p>)}
        </div>

        <input
          value={chat}
          onChange={e => setChat(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          className="w-full p-2 mt-2 bg-gray-800 rounded"
          placeholder="Say something..."
        />

        {/* Gifts */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          {gifts.map(g => (
            <button key={g.type} onClick={() => sendGift(g)} className="bg-pink-600 rounded p-2 text-sm">{g.name} 💰{g.price}</button>
          ))}
        </div>

        <p className="mt-2 text-yellow-400">💰 Coins: {balance}</p>

        {/* Top Gifters */}
        <div className="bg-gray-900 rounded p-3 mt-3">
          <h3 className="font-bold mb-2">🏆 Top Gifters</h3>
          {topGifters.length === 0 ? <p>No gifts yet.</p> : topGifters.map((g, i) => (
            <p key={i}>{i+1}. {g.username} – {g.amount} coins</p>
          ))}
        </div>

        {/* Recent Donations */}
        <div className="bg-gray-900 rounded p-3 mt-3">
          <h3 className="font-bold mb-2">💸 Recent Donations</h3>
          {recentDonations.length === 0 ? <p>No donations yet.</p> : recentDonations.map((d, i) => (
            <p key={i}>{d.username} – ${d.amount}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
