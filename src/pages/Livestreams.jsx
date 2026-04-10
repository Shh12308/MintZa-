import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// Stream card component with live indicator
function StreamCard({ stream }) {
  return (
    <Link
      to={`/live/${stream.id}`}
      className="bg-white rounded-xl shadow hover:scale-105 transition transform p-2 relative"
    >
      {/* Thumbnail */}
      <img
        src={stream.thumbnail}
        alt={`${stream.title} thumbnail`}
        className="w-full h-40 object-cover rounded-lg"
      />

      {/* Live indicator */}
      <div className="absolute top-2 left-2 flex items-center space-x-2 bg-white bg-opacity-70 px-2 py-1 rounded-full">
        <span className="w-3 h-3 bg-red-600 rounded-full animate-pulse"></span>
        <span className="text-xs font-semibold text-red-600">LIVE</span>
      </div>

      {/* Stream info */}
      <div className="mt-2">
        <h3 className="font-bold">{stream.title}</h3>
        <p className="text-sm text-gray-500">{stream.creator_name}</p>
        <p className="text-sm text-green-600 font-semibold">
          🔴 {stream.viewers} watching
        </p>
      </div>
    </Link>
  );
}

export default function Livestreams() {
  const [streams, setStreams] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UPDATED: Added "admin" to the list of roles allowed to start streams
  const allowedRoles = ["creator", "musician", "admin"];

  // Fetch streams from backend
  const loadStreams = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams`);
      if (!res.ok) throw new Error("Failed to fetch streams");
      const data = await res.json();
      setStreams(data.streams || []);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Retrieve role from localStorage (assuming it is set during login)
    setUserRole(localStorage.getItem("role"));
    loadStreams();

    // Optional: refresh streams every 30 seconds
    const interval = setInterval(loadStreams, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-5">
      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold text-gray-900">🎥 Livestreams</h1>

        {/* Check if user role is in allowedRoles */}
        {allowedRoles.includes(userRole) && (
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
        {loading && (
          <p className="text-gray-600 text-center col-span-full">
            Loading streams...
          </p>
        )}

        {error && (
          <p className="text-red-500 text-center col-span-full">{error}</p>
        )}

        {!loading && !error && streams.length === 0 && (
          <p className="text-gray-600 text-center col-span-full">
            No livestreams active right now.
          </p>
        )}

        {!loading &&
          !error &&
          streams.map((stream) => <StreamCard key={stream.id} stream={stream} />)}
      </div>
    </div>
  );
}
