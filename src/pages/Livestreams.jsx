import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Livestreams() {
  const [streams, setStreams] = useState([]);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    // Fetch active streams
    const loadStreams = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams`);
      const data = await res.json();
      setStreams(data.streams || []);
    };

    // Fetch user role
    const role = localStorage.getItem("role"); // stored after verification
    setUserRole(role);

    loadStreams();
  }, []);

  return (
    <div className="p-5">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold text-gray-900">🎥 Livestreams</h1>

        {(userRole === "creator" || userRole === "musician") && (
          <Link
            to="/start-stream"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700"
          >
            Start Livestream
          </Link>
        )}
      </div>

      {/* STREAM GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {streams.map((stream) => (
          <Link
            key={stream.id}
            to={`/live/${stream.id}`}
            className="bg-white rounded-xl shadow hover:scale-105 transition p-2"
          >
            <img
              src={stream.thumbnail}
              className="w-full h-40 object-cover rounded-lg"
            />

            <div className="mt-2">
              <h3 className="font-bold">{stream.title}</h3>
              <p className="text-sm text-gray-500">{stream.creator_name}</p>
              <p className="text-sm text-green-600 font-semibold">
                🔴 {stream.viewers} watching
              </p>
            </div>
          </Link>
        ))}

        {streams.length === 0 && (
          <p className="text-gray-600 text-center col-span-full">
            No livestreams active right now.
          </p>
        )}
      </div>
    </div>
  );
}
