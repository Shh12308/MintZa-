import React, { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import AgoraRTC from "agora-rtc-sdk-ng";
import { Gift, Coins, X, Send } from "lucide-react";
import { BACKEND } from "../utils/api";
import { useSocketEvent } from "../hooks/useSocket"; // Ensure this hook exists

const APP_ID = process.env.REACT_APP_AGORA_APP_ID;

const GIFTS_DATA = [
  { id: 1, name: "Rose", price: 10, icon: "🌹", sound: "/sounds/rose.mp3" },
  { id: 2, name: "Heart", price: 25, icon: "❤️", sound: "/sounds/heart.mp3" },
  { id: 3, name: "Rocket", price: 50, icon: "🚀", sound: "/sounds/rocket.mp3" },
  { id: 4, name: "Diamond", price: 100, icon: "💎", sound: "/sounds/diamond.mp3" },
  { id: 5, name: "Universe", price: 500, icon: "🪐", sound: "/sounds/universe.mp3" },
];

// Helper to fetch Agora Token
const getAgoraToken = async (channelName) => {
  try {
    const token = localStorage.getItem("token");
    if (!token) return null;
    const res = await fetch(`${BACKEND}/api/agora/token?channel=${channelName}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
};

const WatchStream = () => {
  const { id } = useParams();
  const videoRef = useRef(null);
  
  const [isLive, setIsLive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streamData, setStreamData] = useState(null);
  const [client, setClient] = useState(null);
  
  // Economy State
  const [balance, setBalance] = useState(0);
  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);
  const [viewers, setViewers] = useState(0);
  
  const token = localStorage.getItem("token");

  // 1. Fetch Stream Data
  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/livestreams/${id}`);
        if (res.ok) {
          const data = await res.json();
          setStreamData(data);
          setIsLive(data?.is_live);
        }
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };
    fetchStream();
  }, [id]);

  // 2. Fetch Balance
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const res = await fetch(`${BACKEND}/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setBalance(data.balance ?? 0);
        }
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    };
    fetchBalance();
  }, []);

  // 3. Socket Events for Real-time Updates
  useSocketEvent("viewer-count", ({ count }) => {
    setViewers(count);
  });

  useSocketEvent("chat-message", (msg) => {
    // Don't duplicate local messages if desired, or append all
    setMessages(prev => [...prev.slice(-49), msg]);
  });

  useSocketEvent("gift-received", (data) => {
    // Play animation for remote gifts
    const gift = GIFTS_DATA.find(g => g.id === data.giftId);
    if (gift) {
       playGiftSound(gift.sound); // Helper function to play sound
       // Add temporary gift message to chat
       setMessages(prev => [...prev, {
         id: Date.now(),
         text: `${data.username} sent a ${gift.name}!`,
         user: "System",
         isSystem: true
       }]);
    }
  });

  // 4. Initialize Agora
  useEffect(() => {
    if (!isLive || !id) return;

    let clientInstance;

    const initAgora = async () => {
      try {
        const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
        clientInstance = client;
        setClient(client);

        const tokenData = await getAgoraToken(id);
        if (!tokenData || !tokenData.token) {
          console.error("Failed to get Agora token");
          return;
        }

        const uid = tokenData.uid || Math.floor(Math.random() * 100000);
        
        await client.join(APP_ID, id, tokenData.token, uid);

        client.on('user-published', async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === 'video') {
             // Playing video track into div
             user.videoTrack.play(videoRef.current);
          }
          if (mediaType === 'audio') {
             // Audio is usually auto-played by Agora, but ensure it's unmuted
             user.audioTrack.play(); 
          }
        });

        client.on('user-unpublished', (user) => {
          // Handle streamer ending stream
          if (user.uid.toString() === uid.toString()) {
             // Optional logic if you want to detect when the specific user leaves
          }
        });

      } catch (err) {
        console.error("Agora error:", err);
      }
    };

    initAgora();

    return () => {
      if (clientInstance) {
        clientInstance.leave();
      }
    };
  }, [isLive, id]);

  const sendMessage = () => {
    if (!input.trim()) return;
    // Emit via Socket for real-time
    // Note: Ensure your socket is imported or accessible globally
    const socket = window.socket; // Or however you access your socket instance
    if(socket) {
        socket.emit("stream-chat-message", {
            streamId: id,
            text: input.trim(),
            token: token
        });
    }
    setInput('');
  };

  const handleSendGift = async (gift) => {
    try {
        const res = await fetch(`${BACKEND}/send-gift`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                streamId: id,
                giftId: gift.id,
                amount: gift.price
            }),
        });

        const data = await res.json();

        if (data.success) {
            setBalance(prev => prev - gift.price);
            setMessages(prev => [...prev, { 
                id: Date.now(), 
                text: `You sent a ${gift.name}!`, 
                user: "You", 
                isSystem: true 
            }]);
            setIsGiftMenuOpen(false);
        } else {
            alert(data.message || "Failed to send gift");
        }
    } catch (err) {
        console.error(err);
        alert("Error sending gift");
    }
  };

  // Helper for playing sounds (simple implementation)
  const playGiftSound = (soundPath) => {
     const audio = new Audio(soundPath);
     audio.play().catch(e => console.log("Audio play failed (user interaction required)"));
  }

  if (!streamData) return <div className="p-6 text-white">Loading...</div>;

  return (
    <div className="watch-container bg-black min-h-screen text-white flex flex-col lg:flex-row">
      {/* Video Section */}
      <div className="video-section flex-1 relative">
        {isLive ? (
          <div ref={videoRef} className="video-player live-player w-full h-full bg-gray-900"></div>
        ) : (
          <video src={streamData.video_url} controls className="video-player w-full" />
        )}
        
        {isLive && (
            <div className="absolute top-4 left-4 bg-red-600 px-3 py-1 rounded-full text-xs font-bold animate-pulse flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
                LIVE • {viewers} Viewers
            </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="sidebar w-full lg:w-96 bg-gray-900 border-l border-gray-800 flex flex-col h-[500px] lg:h-screen">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center">
            <div>
                <h2 className="font-bold truncate">{streamData.title}</h2>
                <p className="text-xs text-gray-400">by {streamData.creator_name || 'Streamer'}</p>
            </div>
            {/* Balance */}
            <div className="flex items-center gap-1 bg-gray-800 px-2 py-1 rounded-full border border-gray-700">
                <Coins className="w-3 h-3 text-yellow-400" />
                <span className="text-xs font-bold text-yellow-400">{balance}</span>
            </div>
        </div>

        <div className="chat-messages flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
            <div key={msg.id} className={`text-sm break-words ${msg.isSystem ? 'text-pink-400 italic text-center my-2' : 'text-white'}`}>
                {!msg.isSystem && <span className="font-bold text-blue-400 mr-2">{msg.user === 'You' ? 'You' : msg.user}:</span>}
                {msg.text}
            </div>
            ))}
        </div>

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
                <button onClick={() => setIsGiftMenuOpen(true)} className="bg-gradient-to-r from-pink-500 to-purple-500 p-2 rounded-lg">
                    <Gift size={18} />
                </button>
            </div>
        </div>
      </div>

      {/* Gift Modal */}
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
                                ? 'bg-gray-800 border-gray-700 hover:bg-gray-700 hover:border-pink-500' 
                                : 'bg-gray-900 border-gray-800 opacity-50 cursor-not-allowed'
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
