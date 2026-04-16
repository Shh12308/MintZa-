// src/pages/WatchStream.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import { BACKEND } from "../utils/api";
import AgoraVideoPlayer from "./AgoraVideoPlayer";
import { getToken } from "../utils/auth";
import { socket } from "../utils/socket";
import GiftAnimation from "../components/GiftAnimation";
import GiftSub from "../components/GiftSub";

const agoraClient = AgoraRTC.createClient({
  mode: "rtc",
  codec: "vp8",
});

export default function WatchStream() {
  const { id } = useParams();

  const [stream, setStream] = useState(null);
  const [remoteVideo, setRemoteVideo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chat, setChat] = useState("");
  const [viewers, setViewers] = useState(0);
  const [balance, setBalance] = useState(0);
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [showSub, setShowSub] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [topGifters, setTopGifters] = useState([]);
  const [joinRequested, setJoinRequested] = useState(false); // New: track if viewer requested join

  const gifts = [
    { name: "Rose", price: 10, type: "rose", sound: "/sounds/rose.mp3" },
    { name: "Rocket", price: 50, type: "rocket", sound: "/sounds/rocket.mp3" },
    { name: "Diamond", price: 100, type: "diamond", sound: "/sounds/diamond.mp3" },
  ];

  const reactions = ["❤️", "🔥", "👏", "😂"];

  // ────────────── Load Stream + Wallet ──────────────
  useEffect(() => {
    fetch(`${BACKEND}/api/livestreams/${id}`)
      .then(r => r.json())
      .then(d => {
        setStream(d.stream);
        setMessages(d.stream.messages || []);
      });

    fetch(`${BACKEND}/wallet/balance`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
      .then(r => r.json())
      .then(d => setBalance(d.balance || 0));
  }, [id]);

  // ────────────── Socket Events ──────────────
  useEffect(() => {
    socket.emit("join-stream", id);

    socket.on("chat-message", msg => setMessages(m => [...m, msg]));
    socket.on("gift-received", playGift);
    socket.on("viewer-count", setViewers);
    socket.on("reaction", emoji => {
      const id = Date.now();
      setFloatingReactions(r => [...r, { emoji, id }]);
      setTimeout(
        () => setFloatingReactions(r => r.filter(x => x.id !== id)),
        2000
      );
    });
    socket.on("top-gifters", setTopGifters);

    // If streamer accepts join, reset joinRequested
    socket.on("join-accepted", () => setJoinRequested(false));
    socket.on("join-rejected", () => setJoinRequested(false));

    return () => socket.off();
  }, [id]);

  // ────────────── Agora Viewer ──────────────
  useEffect(() => {
    const join = async () => {
      const res = await fetch(`${BACKEND}/api/agora/viewer-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({ channelName: id })
      });
      const { appId, token, uid } = await res.json();
      await agoraClient.join(appId, id, token, uid);

      agoraClient.on("user-published", async (user, type) => {
        await agoraClient.subscribe(user, type);
        if (type === "video") setRemoteVideo(user.videoTrack);
      });
    };
    join();
    return () => agoraClient.leave();
  }, [id]);

  // ────────────── Chat ──────────────
  const sendMessage = () => {
    if (!chat.trim()) return;
    socket.emit("chat-message", { streamId: id, text: chat });
    setChat("");
  };

  const removeGift = (id) => {
  setGiftsFlying(g => g.filter(x => x.id !== id));
};

  // ────────────── Gifts ──────────────
  const playGift = (gift) => {
    const audio = new Audio(gift.sound);
    audio.volume = 0.4;
    audio.play();

    const gid = Date.now() + Math.random();
    setGiftsFlying(g => [...g, { ...gift, id: gid }]);
    setTimeout(() => setGiftsFlying(g => g.filter(x => x.id !== gid)), 4000);
  };

  const sendGift = async (gift) => {
    const res = await fetch(`${BACKEND}/gifts/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`
      },
      body: JSON.stringify({ streamId: id, giftType: gift.type, amount: gift.price })
    });
    if (!res.ok) return alert("Not enough coins");
    setBalance(b => b - gift.price);
  };

  // ────────────── Donate ──────────────
  const donate = async () => {
    const res = await fetch(`${BACKEND}/donations/create-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`
      },
      body: JSON.stringify({ streamId: id })
    });
    const data = await res.json();
    if (data.url) window.location.href = data.url;
  };

  // ────────────── Request to Join ──────────────
  const requestToJoin = () => {
    socket.emit("join-request", { streamId: id });
    setJoinRequested(true);
  };

  if (!stream) return <p className="p-5">Loading...</p>;

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-3 gap-4 p-3 lg:p-5 bg-black text-white">

      {/* VIDEO */}
      <div className="lg:col-span-2 relative w-full aspect-video">
        {remoteVideo ? (
          <AgoraVideoPlayer videoTrack={remoteVideo} className="absolute inset-0 w-full h-full" />
        ) : (
          <img src={stream.thumbnail} className="absolute inset-0 w-full h-full object-cover" />
        )}

        {giftsFlying.map(g => <GiftAnimation key={g.id} gift={g} onFinish={() => removeGift(g.id)} />)}

        {floatingReactions.map(r => (
          <div key={r.id} className="absolute bottom-10 left-1/2 text-3xl animate-bounce">
            {r.emoji}
          </div>
        ))}

        <p className="mt-2 text-red-500 absolute top-2 left-2">🔴 {viewers} watching</p>
      </div>

      {/* CHAT + ACTIONS */}
      <div className="flex flex-col">
        <div className="h-64 bg-gray-900 rounded p-2 overflow-y-auto">
          {messages.map((m, i) => (
            <p key={i}>
              <b>
                {m.user}
                {m.isSub && <span className="ml-1 text-purple-400">⭐</span>}
                {m.isTopGifter && <span className="ml-1 text-yellow-400">🏆</span>}
              </b>: {m.text}
            </p>
          ))}
        </div>

        <input
          value={chat}
          onChange={e => setChat(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          className="w-full p-2 mt-2 bg-gray-800 rounded"
          placeholder="Say something..."
        />

        {/* Wallet */}
        <p className="mt-3 text-yellow-400">💰 Coins: {balance}</p>

        {/* Reactions */}
        <div className="flex gap-2 mt-2">
          {reactions.map(r => (
            <button
              key={r}
              onClick={() => socket.emit("reaction", { streamId: id, emoji: r })}
              className="text-2xl hover:scale-125 transition"
            >
              {r}
            </button>
          ))}
        </div>

        {/* Gifts */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          {gifts.map(g => (
            <button
              key={g.type}
              onClick={() => sendGift(g)}
              className="bg-pink-600 rounded p-2 text-sm"
            >
              {g.name} 💰{g.price}
            </button>
          ))}
        </div>

        {/* Donate / Sub */}
        <div className="mt-3 space-y-2">
          <button onClick={donate} className="w-full bg-green-500 p-2 rounded">💸 Donate</button>
          <button onClick={() => setShowSub(true)} className="w-full bg-purple-600 p-2 rounded">⭐ Gift Subscription</button>
        </div>

        {/* Request to Join */}
        <button
          disabled={joinRequested}
          onClick={requestToJoin}
          className={`mt-3 w-full p-2 rounded ${joinRequested ? "bg-gray-700" : "bg-blue-500"}`}
        >
          {joinRequested ? "Requested to Join" : "🙋 Request to Join"}
        </button>

        {/* Top Gifters */}
        <div className="bg-gray-900 rounded p-3 mt-4">
          <h3 className="font-bold mb-2">🏆 Top Supporters</h3>
          {topGifters.map((g, i) => (
            <p key={i}>{i+1}. {g.username} – {g.amount} coins</p>
          ))}
        </div>
      </div>

      {/* Subscription Modal */}
      {showSub && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
          <div className="bg-gray-900 p-5 rounded w-96">
            <GiftSub onGift={() => setShowSub(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
