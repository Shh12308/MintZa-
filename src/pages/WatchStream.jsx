import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export default function WatchStream() {
  const { id } = useParams();
  const [stream, setStream] = useState(null);
  const [chatMessage, setChatMessage] = useState("");
  const [giftsFlying, setGiftsFlying] = useState([]);
  const [showSubModal, setShowSubModal] = useState(false);

  const gifts = [
    {
      name: "Rose",
      price: 1,
      sound: "/sounds/rose.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24" fill="red"><path d="M12 2c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zM6 22s2-6 6-6 6 6 6 6H6z" /></svg>
    },
    {
      name: "Gift Box",
      price: 5,
      sound: "/sounds/giftbox.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24"><path d="M4 10h16v10H4V10zm2-6h4v4H6V4zm6 0h4v4h-4V4z" fill="gold" /><path d="M2 8h20v2H2z" fill="red" /></svg>
    },
    {
      name: "Diamond",
      price: 10,
      sound: "/sounds/diamond.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24" fill="#3ab7ff"><path d="M12 2l7 7-7 13L5 9l7-7z" /></svg>
    },
    {
      name: "Rocket",
      price: 20,
      sound: "/sounds/rocket.mp3",
      svg: <svg width="32" height="32" viewBox="0 0 24 24" fill="#ff4b4b"><path d="M12 2c4 2 6 6 6 10s-2 8-6 10c-4-2-6-6-6-10s2-8 6-10z" /><circle cx="12" cy="12" r="3" fill="white" /></svg>
    }
  ];

  useEffect(() => {
    const loadStream = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams/${id}`);
      const data = await res.json();
      setStream(data.stream);
    };
    loadStream();
  }, [id]);

  if (!stream) return <p>Loading...</p>;

  const sendGift = (gift, sender = "You") => {
    const id = Date.now() + Math.random();
    const startX = Math.random() * 70 + 15; // horizontal start
    const amplitude = Math.random() * 50 + 20; // curved path
    const duration = 3000 + Math.random() * 2000; // random duration for variety

    // Play sound
    const audio = new Audio(gift.sound);
    audio.volume = 0.5;
    audio.play();

    // Add flying gift
    setGiftsFlying((prev) => [
      ...prev,
      { ...gift, id, startX, amplitude, duration, sender }
    ]);

    // Remove after animation
    setTimeout(() => {
      setGiftsFlying((prev) => prev.filter((g) => g.id !== id));
    }, duration);
  };

  return (
    <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5 relative">

      {/* STREAM PLAYER */}
      <div className="col-span-2 relative">
        <img
          src={stream.thumbnail}
          className="w-full h-96 object-cover rounded-lg shadow-lg"
        />

        <h1 className="text-2xl font-bold mt-3">{stream.title}</h1>
        <p className="text-gray-500">{stream.creator_name}</p>

        <p className="flex items-center gap-2 text-red-500 font-semibold mt-1">
          <svg width="16" height="16" fill="red" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
          </svg>
          {stream.viewers} watching
        </p>

        <div className="mt-5">
          <input
            className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring focus:ring-blue-300"
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Type a message..."
          />
        </div>

        {/* Animated Gifts */}
        {giftsFlying.map((gift) => (
          <div
            key={gift.id}
            className="absolute flex flex-col items-center animate-flySVG"
            style={{
              left: `${gift.startX}%`,
              animationDuration: `${gift.duration / 1000}s`,
            }}
          >
            {gift.svg}
            <span className="text-white font-bold text-sm mt-1">{gift.sender}</span>
          </div>
        ))}

      </div>

      {/* GIFTS + DONATIONS */}
      <div>
        <h2 className="text-xl font-bold mb-3">Send Gifts</h2>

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

        <button className="w-full mt-5 p-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex items-center gap-3 justify-center">
          💰 Donate
        </button>

        <button
          onClick={() => setShowSubModal(true)}
          className="mt-5 w-full p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
        >
          ⭐ Subscribe
        </button>
      </div>

      {/* Subscription modal */}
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

      <style>
        {`
        @keyframes flySVG {
          0% { transform: translateY(0) translateX(0) scale(1); opacity: 1; }
          25% { transform: translateY(-50px) translateX(10px) scale(1.2); }
          50% { transform: translateY(-100px) translateX(-10px) scale(1.3); }
          75% { transform: translateY(-150px) translateX(5px) scale(1.2); opacity: 0.9; }
          100% { transform: translateY(-200px) translateX(0px) scale(1); opacity: 0; }
        }
        .animate-flySVG {
          animation-name: flySVG;
          animation-timing-function: ease-out;
          position: absolute;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        `}
      </style>
    </div>
  );
}
