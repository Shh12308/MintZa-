import { useEffect, useState, useRef } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { useAuth } from "../context/AuthContext";
import GiftAnimation from "./GiftAnimation";
import { BACKEND } from "../utils/api";

export default function LiveStreamCreator({ channelId }) {
  const { user } = useAuth();
  const [agoraClient, setAgoraClient] = useState(null);
  const [joined, setJoined] = useState(false);
  const [localTracks, setLocalTracks] = useState({ videoTrack: null, audioTrack: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [chatMessage, setChatMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [viewers, setViewers] = useState(0);
  const [giftsFlying, setGiftsFlying] = useState([]);

  const localVideoRef = useRef(null);
  const remoteContainerRef = useRef(null);

  const gifts = [
    {
      name: "Rose",
      price: 1,
      sound: "/sounds/rose.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24" fill="red"><path d="M12 2c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zM6 22s2-6 6-6 6 6 6 6H6z" /></svg>,
      type: "rose",
    },
    {
      name: "Gift Box",
      price: 5,
      sound: "/sounds/giftbox.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24"><path d="M4 10h16v10H4V10zm2-6h4v4H6V4zm6 0h4v4h-4V4z" fill="gold" /><path d="M2 8h20v2H2z" fill="red" /></svg>,
      type: "giftbox",
    },
  ];

  // Initialize Agora
  useEffect(() => {
    if (!user.isCreator) return;

    const initAgora = async () => {
      const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      setAgoraClient(client);

      const uid = Math.floor(Math.random() * 100000);

      // Fetch token from backend
      const tokenRes = await fetch(`${BACKEND}/api/agora/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelName: channelId, uid }),
      });
      const tokenData = await tokenRes.json();

      await client.join(tokenData.appId, channelId, tokenData.token, uid);

      const [audioTrack, videoTrack] = await Promise.all([
        AgoraRTC.createMicrophoneAudioTrack(),
        AgoraRTC.createCameraVideoTrack(),
      ]);
      setLocalTracks({ audioTrack, videoTrack });
      await client.publish([audioTrack, videoTrack]);
      setJoined(true);

      videoTrack.play(localVideoRef.current);

      // Handle remote users
      client.on("user-published", async (user, mediaType) => {
        await client.subscribe(user, mediaType);

        if (mediaType === "video") {
          setRemoteUsers((prev) => [...prev.filter((u) => u.uid !== user.uid), user]);
        }

        if (mediaType === "audio") {
          user.audioTrack.play();
        }
      });

      client.on("user-unpublished", (user, type) => {
        if (type === "video") {
          setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
        }
      });
    };

    initAgora();

    return () => {
      if (localTracks.audioTrack) localTracks.audioTrack.stop(); 
      if (localTracks.audioTrack) localTracks.audioTrack.close(); 
      if (localTracks.videoTrack) localTracks.videoTrack.stop(); 
      if (localTracks.videoTrack) localTracks.videoTrack.close(); 
      if (agoraClient) agoraClient.leave();
    };
  }, [user.isCreator, channelId]);

  const sendMessage = () => {
    if (!chatMessage.trim()) return;
    setMessages([...messages, { user: user.username, text: chatMessage }]);
    setChatMessage("");
    // Optional: send to backend / Agora RTM
  };

  const sendGift = (gift, sender = user.username) => {
    const giftId = Date.now() + Math.random();
    const startX = Math.random() * 70 + 15;
    const duration = 3000 + Math.random() * 2000;

    const audio = new Audio(gift.sound);
    audio.volume = 0.5;
    audio.play();

    setGiftsFlying((prev) => [...prev, { ...gift, id: giftId, startX, duration, sender }]);
    setTimeout(() => setGiftsFlying((prev) => prev.filter((g) => g.id !== giftId)), duration);
  };

  if (!user.isCreator) return <p>You must be a verified creator/musician to start a livestream.</p>;

  return (
    <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5 relative">
      {/* LIVE PREVIEW */}
      <div className="col-span-2 relative bg-black rounded-lg overflow-hidden shadow-lg">
        {joined ? (
          <div>
            <div ref={localVideoRef} className="w-full h-96" />
            <div ref={remoteContainerRef} id="remote-users" className="w-full h-96 grid grid-cols-1 gap-2 mt-2">
              {remoteUsers.map((u) => (
                <div key={u.uid} id={`remote-${u.uid}`} className="w-full h-48 bg-gray-800" />
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full h-96 flex items-center justify-center text-white text-xl">Connecting...</div>
        )}

        <div className="p-3 text-white">
          <p className="font-bold">Viewers: {viewers}</p>

          {/* Chat */}
          <div className="mt-3">
            <div className="max-h-60 overflow-y-auto mb-2 bg-gray-900 p-2 rounded-lg text-white">
              {messages.map((msg, i) => (
                <p key={i}><strong>{msg.user}:</strong> {msg.text}</p>
              ))}
            </div>
            <input
              className="w-full p-3 border border-gray-700 rounded-lg bg-gray-800 text-white focus:ring focus:ring-blue-300"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type a message..."
            />
          </div>

          {/* Gifts flying */}
          {giftsFlying.map((gift) => (
            <GiftAnimation key={gift.id} gift={gift} onFinish={() => {}} />
          ))}
        </div>
      </div>

      {/* GIFTS + DONATIONS */}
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

        <button className="w-full mt-5 p-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex justify-center items-center gap-3">
          💰 Donate
        </button>
      </div>
    </div>
  );
}
