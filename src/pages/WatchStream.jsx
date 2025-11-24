import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

export default function WatchStream() {
  const { id } = useParams();
  const [stream, setStream] = useState(null);
  const [chatMessage, setChatMessage] = useState("");
  const [showSubModal, setShowSubModal] = useState(false);

  const gifts = [
    {
      name: "Rose",
      price: 1,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="red">
          <path d="M12 2c2 0 4 2 4 4s-2 4-4 4-4-2-4-4 2-4 4-4zM6 22s2-6 6-6 6 6 6 6H6z" />
        </svg>
      )
    },
    {
      name: "Gift Box",
      price: 5,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="gold">
          <path d="M4 10h16v10H4V10zm2-6h4v4H6V4zm6 0h4v4h-4V4z" />
          <path d="M2 8h20v2H2z" fill="red" />
        </svg>
      )
    },
    {
      name: "Diamond",
      price: 10,
      icon: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#3ab7ff">
          <path d="M12 2l7 7-7 13L5 9l7-7z" />
        </svg>
      )
    },
    {
      name: "Rocket",
      price: 20,
      icon: (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#ff4b4b">
          <path d="M12 2c4 2 6 6 6 10s-2 8-6 10c-4-2-6-6-6-10s2-8 6-10z" />
          <circle cx="12" cy="12" r="3" fill="white" />
        </svg>
      )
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

  return (
    <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">

      {/* STREAM PLAYER */}
      <div className="col-span-2">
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

        {/* Subscribe Button */}
        <div className="mt-3">
          <button
            onClick={() => setShowSubModal(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
          >
            ⭐ Subscribe
          </button>
        </div>

        {/* CHAT INPUT */}
        <div className="mt-5">
          <input
            className="w-full p-3 border border-gray-300 rounded-lg shadow-sm focus:ring focus:ring-blue-300"
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Type a message..."
          />
        </div>
      </div>

      {/* GIFTS + DONATIONS */}
      <div>
        <h2 className="text-xl font-bold mb-3">Send Gifts</h2>

        {gifts.map((gift) => (
          <button
            key={gift.name}
            className="w-full flex items-center gap-3 p-3 bg-pink-500 text-white rounded-lg mb-2 hover:bg-pink-600 transition"
          >
            {gift.icon}
            <span className="flex-1">{gift.name}</span>
            £{gift.price}
          </button>
        ))}

        <button className="w-full mt-5 p-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex items-center gap-3 justify-center">
          <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
            <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" />
          </svg>
          Donate
        </button>
      </div>

      {/* TODO: show subscription modal */}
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
  );
}
