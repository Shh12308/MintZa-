import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { AgoraVideoPlayer, createClient } from "agora-rtc-react";
import { useAuth } from "../context/AuthContext"; // assuming you have auth

// Gift animations component
import GiftAnimation from "../components/GiftAnimation";

export default function WatchStream() {
  const { id } = useParams();
  const { user } = useAuth();
  const [stream, setStream] = useState(null);
  const [chatMessage, setChatMessage] = useState("");
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [showSubModal, setShowSubModal] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [messages, setMessages] = useState([]);

  // Agora
  const [agoraClient, setAgoraClient] = useState(null);
  const [localTracks, setLocalTracks] = useState({ videoTrack: null, audioTrack: null });
  const [joined, setJoined] = useState(false);

  const gifts = [
    {
      name: "Rose",
      price: 1,
      sound: "/sounds/rose.mp3",
      svg: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="red">
          <path d="M12 2c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zM6 22s2-6 6-6 6 6 6 6H6z" />
        </svg>
      ),
      type: "rose"
    },
    {
      name: "Gift Box",
      price: 5,
      sound: "/sounds/giftbox.mp3",
      svg: (
        <svg width="32" height="32" viewBox="0 0 24 24">
          <path d="M4 10h16v10H4V10zm2-6h4v4H6V4zm6 0h4v4h-4V4z" fill="gold" />
          <path d="M2 8h20v2H2z" fill="red" />
        </svg>
      ),
      type: "giftbox"
    },
    {
      name: "Diamond",
      price: 10,
      sound: "/sounds/diamond.mp3",
      svg: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="#3ab7ff">
          <path d="M12 2l7 7-7 13L5 9l7-7z" />
        </svg>
      ),
      type: "diamond"
    },
    {
      name: "Rocket",
      price: 20,
      sound: "/sounds/rocket.mp3",
      svg: (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="#ff4b4b">
          <path d="M12 2c4 2 6 6 6 10s-2 8-6 10c-4-2-6-6-6-10s2-8 6-10z" />
          <circle cx="12" cy="12" r="3" fill="white" />
        </svg>
      ),
      type: "rocket"
    }
  ];

  /** Fetch livestream info **/
  useEffect(() => {
    const loadStream = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams/${id}`);
      const data = await res.json();
      setStream(data.stream);
      setViewers(data.stream.viewers || 0);
      setMessages(data.stream.messages || []);
    };
    loadStream();
  }, [id]);

  /** Send gift animation **/
  const sendGift = (gift, sender = user.username) => {
    const giftId = Date.now() + Math.random();
    const startX = Math.random() * 70 + 15;
    const amplitude = Math.random() * 50 + 20;
    const duration = 3000 + Math.random() * 2000;

    const audio = new Audio(gift.sound);
    audio.volume = 0.5;
    audio.play();

    setGiftsFlying((prev) => [...prev, { ...gift, id: giftId, startX, amplitude, duration, sender }]);
    setTimeout(() => setGiftsFlying((prev) => prev.filter((g) => g.id !== giftId)), duration);

    // TODO: Send gift info to backend for earnings tracking
  };

  /** Send chat message **/
  const sendMessage = () => {
    if (!chatMessage.trim()) return;
    setMessages([...messages, { user: user.username, text: chatMessage }]);
    setChatMessage("");
    // TODO: Send to backend via WebSocket
  };

  /** Agora client join (for creators only) **/
  useEffect(() => {
    if (!user.isCreator) return;

    const initAgora = async () => {
      const client = createClient({ mode: "rtc", codec: "vp8" });
      setAgoraClient(client);

      const uid = Math.floor(Math.random() * 100000);
      const tokenRes = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName: id, uid })
      });
      const tokenData = await tokenRes.json();

      await client.join(tokenData.appId, id, tokenData.token, uid);
      const [microphoneTrack, cameraTrack] = await Promise.all(
        [AgoraRTC.createMicrophoneAudioTrack(), AgoraRTC.createCameraVideoTrack()]
      );
      setLocalTracks({ audioTrack: microphoneTrack, videoTrack: cameraTrack });
      await client.publish([microphoneTrack, cameraTrack]);
      setJoined(true);
    };
    initAgora();
  }, [user.isCreator]);

  if (!stream) return <p>Loading...</p>;

  return (
    <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5 relative">

      {/* STREAM PLAYER */}
      <div className="col-span-2 relative rounded-lg shadow-lg overflow-hidden bg-black">
        {joined && localTracks.videoTrack ? (
          <AgoraVideoPlayer videoTrack={localTracks.videoTrack} className="w-full h-96" />
        ) : (
          <img src={stream.thumbnail} className="w-full h-96 object-cover" />
        )}

        <div className="p-3">
          <h1 className="text-2xl font-bold mt-3 text-white">{stream.title}</h1>
          <p className="text-gray-300">{stream.creator_name}</p>
          <p className="flex items-center gap-2 text-red-500 font-semibold mt-1">
            <svg width="16" height="16" fill="red" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
            </svg>
            {viewers} watching
          </p>

          {/* CHAT */}
          <div className="mt-5">
            <div className="max-h-60 overflow-y-auto mb-2 bg-gray-900 p-2 rounded-lg text-white">
              {messages.map((msg, i) => (
                <p key={i}><strong>{msg.user}:</strong> {msg.text}</p>
              ))}
            </div>
            <input
              className="w-full p-3 border border-gray-700 rounded-lg shadow-sm bg-gray-800 text-white focus:ring focus:ring-blue-300"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Type a message..."
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />
          </div>

          {/* Gifts Flying */}
          {giftsFlying.map((gift) => (
            <GiftAnimation key={gift.id} gift={gift} onFinish={() => {}} />
          ))}
        </div>
      </div>

      {/* GIFTS + DONATIONS + SUBS */}
      <div>
        <h2 className="text-xl font-bold mb-3 text-white">Send Gifts</h2>
        {gifts.map((gift) => (
          <button
            key={gift.name}
            onClick={() => sendGift(gift)}
            className="w-full flex items-center gap-3 p-3 bg-pink-500 text-white rounded-lg mb-2 hover:bg-pink-600 transition"
          >
            {gift.svg}
            <span className="flex-1">{gift.name}</span>
            £{gift.price}
          </button>
        ))}

        <button className="w-full mt-5 p-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex items-center justify-center gap-3">
          💰 Donate
        </button>

        <button
          onClick={() => setShowSubModal(true)}
          className="mt-5 w-full p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
        >
          ⭐ Subscribe
        </button>

        {showSubModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full">
              <h2 className="text-xl font-bold mb-4">Subscribe to {stream.creator_name}</h2>
              <p>Choose a subscription plan and support your favorite creator.</p>
              <button
                onClick={() => setShowSubModal(false)}
                className="mt-5 w-full p-3 bg-red-500 hover:bg-red-600 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
