import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import { Gift, Coins, X, Send } from "lucide-react";
import { BACKEND } from "../utils/api";
import { useSocketEvent } from "../hooks/useSocket";

const APP_ID = process.env.REACT_APP_AGORA_APP_ID;

const GIFTS_DATA = [
  { id: 1, name: "Rose", price: 10, icon: "🌹", sound: "/sounds/rose.mp3" },
  { id: 2, name: "Heart", price: 25, icon: "❤️", sound: "/sounds/heart.mp3" },
  { id: 3, name: "Rocket", price: 50, icon: "🚀", sound: "/sounds/rocket.mp3" },
  { id: 4, name: "Diamond", price: 100, icon: "💎", sound: "/sounds/diamond.mp3" },
  { id: 5, name: "Universe", price: 500, icon: "🪐", sound: "/sounds/universe.mp3" },
];

const getAgoraToken = async (channelName, role) => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const res = await fetch(
      `${BACKEND}/api/agora/token?channel=${channelName}&role=${role}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};

const WatchStream = ({ role = "audience" }) => {
  const isHost = role === "host";
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const tracksRef = useRef([]);

  const [isLive, setIsLive] = useState(false);
  const [streamEnded, setStreamEnded] = useState(false);
  const [agoraError, setAgoraError] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streamData, setStreamData] = useState(null);

  // Economy state
  const [balance, setBalance] = useState(0);
  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);
  const [viewers, setViewers] = useState(0);

  const token = localStorage.getItem("token");

  // 1. Fetch stream data
  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/livestreams/${id}`);
        if (res.ok) {
          const data = await res.json();
          setStreamData(data);
          setIsLive(!!data?.is_live);
        }
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };
    fetchStream();
  }, [id]);

  // 2. Fetch balance  — FIXED: was missing /api prefix
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setBalance(data.balance ?? 0);
        }
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    };
    if (token) fetchBalance();
  }, [token]);

  // 3. Socket events
  useSocketEvent("viewer-count", ({ count }) => setViewers(count));

  useSocketEvent("chat-message", (msg) => {
    setMessages((prev) => [...prev.slice(-49), msg]);
  });

  useSocketEvent("gift-received", (data) => {
    const gift = GIFTS_DATA.find((g) => g.id === data.giftId);
    if (gift) {
      playGiftSound(gift.sound);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          text: `${data.username} sent a ${gift.name}!`,
          user: "System",
          isSystem: true,
        },
      ]);
    }
  });

  const playGiftSound = (soundPath) => {
    const audio = new Audio(soundPath);
    audio.play().catch(() => {});
  };

  // 4. Agora lifecycle — single effect, cancellation-guarded
  useEffect(() => {
    if (!isLive || !id) return;

    let disposed = false;
    const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });

    // Register events BEFORE joining so nothing is missed
    client.on("user-published", async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        if (disposed) return;
        if (mediaType === "video") {
          user.videoTrack?.play(videoRef.current);
        } else if (mediaType === "audio" && user.audioTrack) {
          user.audioTrack.play();
        }
      } catch (e) {
        if (e?.code !== "OPERATION_ABORTED") console.error("Subscribe failed:", e);
      }
    });

    // Broadcaster left → show "stream ended" (viewers only)
    client.on("user-left", () => {
      if (!isHost) setStreamEnded(true);
    });

    const initAgora = async () => {
      try {
        await client.setClientRole(isHost ? "host" : "audience");

        const tokenData = await getAgoraToken(id, isHost ? "host" : "audience");
        if (!tokenData?.token) throw new Error("Failed to get Agora token");

        if (disposed) return;

        await client.join(APP_ID, id, tokenData.token, tokenData.uid ?? null);
        if (disposed) {
          try { await client.leave(); } catch {}
          return;
        }

        if (isHost) {
          const [mic, cam] = await AgoraRTC.createMicrophoneAndCameraTracks();
          tracksRef.current = [mic, cam];
          await client.publish([mic, cam]);
          // play own camera into the same video box
          cam.play(videoRef.current);
        }
      } catch (err) {
        // StrictMode double-mount / unmount race — expected, ignore
        if (disposed || err?.code === "OPERATION_ABORTED") return;
        console.error("Agora error:", err);
        setAgoraError("Could not connect to the stream. Please try again.");
      }
    };

    initAgora();

    return () => {
      disposed = true;
      for (const t of tracksRef.current) t.close();
      tracksRef.current = [];
      client.leave().catch(() => {});
    };
  }, [isLive, id, isHost]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const socket = window.socket;
    if (socket) {
      socket.emit("stream-chat-message", {
        streamId: id,
        text: input.trim(),
        token: token,
      });
    }
    setInput("");
  };

  const handleSendGift = async (gift) => {
    try {
      // ⚠️ Verify this path matches your backend route
      const res = await fetch(`${BACKEND}/api/send-gift`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ streamId: id, giftId: gift.id, amount: gift.price }),
      });
      const data = await res.json();
      if (data.success) {
        setBalance((prev) => prev - gift.price);
        setMessages((prev) => [
          ...prev,
          { id: Date.now(), text: `You sent a ${gift.name}!`, user: "You", isSystem: true },
        ]);
        setIsGiftMenuOpen(false);
      } else {
        alert(data.message || "Failed to send gift");
      }
    } catch {
      alert("Error sending gift");
    }
  };

  const handleEndStream = async () => {
    // Backend should mark the stream ended — match the body shape your endpoint expects
    fetch(`${BACKEND}/api/livestreams/cleanup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ streamId: id }),
    }).catch(() => {});
    // Effect cleanup handles leave() + closing tracks
    navigate("/");
  };

  if (!streamData) return <div className="p-6 text-white">Loading...</div>;

  return (
    <div className="watch-container bg-black min-h-screen text-white flex flex-col lg:flex-row">
      {/* Video Section */}
      <div className="video-section flex-1 relative">
        {isLive ? (
          <div ref={videoRef} className="video-player live-player w-full h-full bg-gray-900" />
        ) : (
          <video src={streamData.video_url} controls className="video-player w-full" />
        )}

        {isLive && !streamEnded && (
          <div className="absolute top-4 left-4 bg-red-600 px-3 py-1 rounded-full text-xs font-bold animate-pulse flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
            {isHost ? "YOU ARE LIVE" : "LIVE"} • {viewers} Viewers
          </div>
        )}

        {isHost && isLive && (
          <button
            onClick={handleEndStream}
            className="absolute bottom-4 right-4 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-bold"
          >
            End Stream
          </button>
        )}

        {streamEnded && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
            <p className="text-lg font-bold">This stream has ended.</p>
            <button
              onClick={() => navigate("/")}
              className="bg-pink-600 hover:bg-pink-700 px-4 py-2 rounded-lg"
            >
              Browse more streams
            </button>
          </div>
        )}

        {agoraError && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4">
            <p className="text-lg">{agoraError}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 px-4 py-2 rounded-lg"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Sidebar — host sees chat + gifts too */}
      <div className="sidebar w-full lg:w-96 bg-gray-900 border-l border-gray-800 flex flex-col h-[500px] lg:h-screen">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center">
          <div>
            <h2 className="font-bold truncate">{streamData.title}</h2>
            <p className="text-xs text-gray-400">by {streamData.creator_name || "Streamer"}</p>
          </div>
          <div className="flex items-center gap-1 bg-gray-800 px-2 py-1 rounded-full border border-gray-700">
            <Coins className="w-3 h-3 text-yellow-400" />
            <span className="text-xs font-bold text-yellow-400">{balance}</span>
          </div>
        </div>

        <div className="chat-messages flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`text-sm break-words ${
                msg.isSystem ? "text-pink-400 italic text-center my-2" : "text-white"
              }`}
            >
              {!msg.isSystem && (
                <span className="font-bold text-blue-400 mr-2">
                  {msg.user === "You" ? "You" : msg.user}:
                </span>
              )}
              {msg.text}
            </div>
          ))}
        </div>

        {!isHost && (
          <div className="p-4 bg-gray-800 border-t border-gray-700">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Say something..."
                className="flex-1 bg-gray-900 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-blue-500 border border-gray-700"
              />
              <button onClick={sendMessage} className="bg-blue-600 hover:bg-blue-700 p-2 rounded-lg">
                <Send size={18} />
              </button>
              <button
                onClick={() => setIsGiftMenuOpen(true)}
                className="bg-gradient-to-r from-pink-500 to-purple-500 p-2 rounded-lg"
              >
                <Gift size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Gift Modal — unchanged */}
      {isGiftMenuOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center">
          <div className="bg-gray-900 w-full sm:w-[500px] rounded-t-2xl sm:rounded-2xl p-6 border border-gray-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Coins className="text-yellow-400" /> Send Gift
              </h3>
              <button onClick={() => setIsGiftMenuOpen(false)} className="text-gray-400 hover:text-white">
                <X />
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[50vh] overflow-y-auto">
              {GIFTS_DATA.map((gift) => (
                <button
                  key={gift.id}
                  onClick={() => handleSendGift(gift)}
                  disabled={balance < gift.price}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                    balance >= gift.price
                      ? "bg-gray-800 border-gray-700 hover:bg-gray-700 hover:border-pink-500"
                      : "bg-gray-900 border-gray-800 opacity-50 cursor-not-allowed"
                  }`}
                >
                  <span className="text-3xl mb-2">{gift.icon}</span>
                  <span className="text-xs font-bold text-white">{gift.name}</span>
                  <span className="text-[10px] text-yellow-400 font-mono mt-1">{gift.price}</span>
                </button>
              ))}
            </div>
            {balance < 10 && (
              <div className="mt-4 text-center text-sm text-gray-400">
                Not enough coins? <Link to="/shop" className="text-pink-500 hover:underline">Buy more</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WatchStream;
