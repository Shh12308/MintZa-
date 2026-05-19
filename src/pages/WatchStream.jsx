import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import AgoraRTC from 'agora-rtc-sdk-ng';
import { Gift, Coins, X } from 'lucide-react'; // Added icons
import { BACKEND } from "../utils/api"; // Assuming you use this path

const APP_ID = process.env.REACT_APP_AGORA_APP_ID;

// 🎁 Gift Data (Matches the economy)
const GIFTS_DATA = [
  { id: 1, name: "Rose", price: 10, icon: "🌹" },
  { id: 2, name: "Heart", price: 25, icon: "❤️" },
  { id: 3, name: "Rocket", price: 50, icon: "🚀" },
  { id: 4, name: "Diamond", price: 100, icon: "💎" },
  { id: 5, name: "Universe", price: 500, icon: "🪐" },
];

const WatchStream = () => {
  const { id } = useParams();
  const videoRef = useRef(null);
  const clientRef = useRef(null);

  const [isLive, setIsLive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streamData, setStreamData] = useState(null);
  
  // 💰 Economy State
  const [balance, setBalance] = useState(0);
  const [isGiftMenuOpen, setIsGiftMenuOpen] = useState(false);

  // 🔥 Fetch video / stream info
  useEffect(() => {
    const fetchStream = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${BACKEND}/api/livestreams/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setStreamData(data);
        setIsLive(data?.is_live);
      } catch (err) {
        console.error("Stream load error:", err);
      }
    };
    fetchStream();
  }, [id]);

  // 💰 Fetch User Balance (Coins)
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${BACKEND}/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setBalance(data.balance ?? 0);
      } catch (err) {
        console.error("Balance fetch error:", err);
      }
    };
    fetchBalance();
  }, []);

  // 🎥 INIT AGORA (for live only)
  useEffect(() => {
    if (!isLive) return;

    const initAgora = async () => {
      try {
        const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' });
        clientRef.current = client;

        // Note: In production, fetch a token from your backend here
        const { token, uid } = await getAgoraToken(id);

await client.join(APP_ID, id, token, uid);

        client.on('user-published', async (user, mediaType) => {
          await client.subscribe(user, mediaType);
          if (mediaType === 'video') {
            user.videoTrack.play(videoRef.current);
          }
          if (mediaType === 'audio') {
            user.audioTrack.play();
          }
        });
      } catch (err) {
        console.error("Agora error:", err);
      }
    };

    initAgora();

    return () => {
      if (clientRef.current) {
        clientRef.current.leave();
      }
    };
  }, [isLive, id]);

  // 💬 Chat Handler
  const sendMessage = () => {
    if (!input.trim()) return;
    // Add socket emit logic here if you have real-time chat
    setMessages(prev => [...prev, { id: Date.now(), text: input, user: "Me" }]);
    setInput('');
  };

  // 🎁 Send Gift Handler
  const handleSendGift = async (gift) => {
    try {
        const token = localStorage.getItem("token");
        
        // 1. API Call to deduct coins and send gift
        const res = await fetch(`${BACKEND}/send-gift`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                streamId: id, // Target Stream
                giftId: gift.id,
                amount: gift.price
            }),
        });

        const data = await res.json();

        if (data.success) {
            // 2. Update Local Balance immediately for responsiveness
            setBalance(prev => prev - gift.price);
            
            // 3. Add system message to chat
            setMessages(prev => [...prev, { 
                id: Date.now(), 
                text: `You sent a ${gift.name}!`, 
                user: "System", 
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

  if (!streamData) return <div className="p-6 text-white">Loading...</div>;

  return (
    <div className="watch-container bg-black min-h-screen text-white flex flex-col lg:flex-row">
      
      {/* 🎥 VIDEO SECTION */}
      <div className="video-section flex-1 relative">
        {isLive ? (
          <div ref={videoRef} className="video-player live-player w-full h-full bg-gray-900"></div>
        ) : (
          <video src={streamData.video_url} controls className="video-player w-full" />
        )}
        
        {isLive && (
            <div className="absolute top-4 left-4 bg-red-600 px-3 py-1 rounded-full text-xs font-bold animate-pulse">
                🔴 LIVE
            </div>
        )}
      </div>

      {/* 📄 SIDEBAR (Chat & Gifts) */}
      <div className="sidebar w-full lg:w-96 bg-gray-900 border-l border-gray-800 flex flex-col h-[500px] lg:h-screen">
        
        {/* Stream Info */}
        <div className="p-4 border-b border-gray-800">
            <h2 className="font-bold truncate">{streamData.title}</h2>
            <div className="flex justify-between items-center mt-2">
                <p className="text-xs text-gray-400">{streamData.views || 0} viewers</p>
                {/* 💰 Balance Display */}
                <div className="flex items-center gap-1 bg-gray-800 px-2 py-1 rounded-full">
                    <Coins className="w-3 h-3 text-yellow-400" />
                    <span className="text-xs font-bold text-yellow-400">{balance}</span>
                </div>
            </div>
        </div>

        {/* Chat Messages */}
        <div className="chat-messages flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => (
            <div key={msg.id} className={`text-sm ${msg.isSystem ? 'text-pink-400 italic' : 'text-white'}`}>
                {!msg.isSystem && <span className="font-bold text-blue-400 mr-2">{msg.user}:</span>}
                {msg.text}
            </div>
            ))}
        </div>

        {/* Chat & Gift Controls */}
        <div className="p-4 bg-gray-800 border-t border-gray-700">
            <div className="flex gap-2">
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    placeholder="Say something..."
                    className="flex-1 bg-gray-900 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-blue-500"
                />
                <button 
                    onClick={sendMessage}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm font-medium"
                >
                    Send
                </button>
                {/* 🎁 Gift Trigger Button */}
                <button 
                    onClick={() => setIsGiftMenuOpen(true)}
                    className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 px-3 py-2 rounded-lg flex items-center justify-center"
                    title="Send Gift"
                >
                    <Gift className="w-5 h-5 text-white" />
                </button>
            </div>
        </div>
      </div>

      {/* 🎁 GIFT MODAL OVERLAY */}
      {isGiftMenuOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center">
            <div className="bg-gray-900 w-full sm:w-[500px] rounded-t-2xl sm:rounded-2xl p-6 border border-gray-700">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <Coins className="text-yellow-400" /> Send a Gift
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
                            <span className="text-[10px] text-yellow-400 font-mono mt-1">{gift.price} Coins</span>
                        </button>
                    ))}
                </div>
                
                {balance < 10 && (
                    <div className="mt-4 text-center text-sm text-gray-400">
                        Not enough coins? <a href="/shop" className="text-pink-500 hover:underline">Buy more here</a>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default WatchStream;
