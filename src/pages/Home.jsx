// src/pages/Home.jsx
import { useState, useEffect } from "react";
import { HomeIcon } from "../components/icons";
import { Link } from "react-router-dom";

export default function Home() {
  const [videos, setVideos] = useState([]);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load videos from backend
  useEffect(() => {
    loadVideos();
  }, []);

  async function loadVideos() {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/videos`);
      const data = await res.json();
      setVideos(data);
    } catch (err) {
      console.error("Video fetch error:", err);
    } finally {
      setLoading(false);
    }
  }

  // Search videos + users
  async function handleSearch(e) {
    const query = e.target.value;
    setSearch(query);

    if (query.trim() === "") {
      setSearchResults([]);
      return;
    }

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL}/search?q=${query}`
      );
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error("Search error:", err);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white text-xl">
        Loading videos...
      </div>
    );
  }

  return (
    <div className="bg-gray-900 min-h-screen text-white">

      {/* HEADER */}
      <header className="px-6 py-4 bg-gray-800 shadow flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HomeIcon />
          <h1 className="text-2xl font-bold text-blue-400">MintZa</h1>
        </div>

        {/* SEARCH BAR */}
        <input
          type="text"
          value={search}
          onChange={handleSearch}
          placeholder="Search videos or users..."
          className="bg-gray-700 px-4 py-2 rounded-lg w-72 focus:outline-none text-white"
        />
      </header>

      {/* SEARCH RESULTS */}
      {searchResults.length > 0 && (
        <section className="px-6 py-4 bg-gray-800 shadow text-white">
          <h2 className="text-lg font-semibold mb-3">Search Results</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {searchResults.map((item) =>
              item.type === "video" ? (
                <VideoCard key={item.id} video={item} />
              ) : (
                <UserCard key={item.id} user={item} />
              )
            )}
          </div>
        </section>
      )}

      {/* MAIN VIDEO GRID */}
      <main className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {videos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </main>
    </div>
  );
}

/* ---------- VIDEO CARD COMPONENT ---------- */
function VideoCard({ video }) {
  return (
    <Link to={`/watch/${video.id}`}>
      <div className="bg-gray-800 rounded-lg overflow-hidden shadow hover:scale-105 transition-transform cursor-pointer">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-48 object-cover"
        />

        <div className="p-3 flex gap-3">

          {/* PROFILE PICTURE */}
          <Link to={`/user/${video.userId}`}>
            <img
              src={video.userProfilePic}
              alt={video.username}
              className="w-12 h-12 rounded-full object-cover"
            />
          </Link>

          <div>
            {/* TITLE */}
            <h3 className="text-lg font-semibold line-clamp-2">{video.title}</h3>

            {/* DISPLAY NAME + USERNAME */}
            <Link
              to={`/user/${video.userId}`}
              className="text-blue-400 hover:underline block"
            >
              {video.displayName} <span className="text-gray-400">@{video.username}</span>
            </Link>

            {/* VIEWS */}
            <p className="text-gray-400 mt-1">{video.views} views</p>
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ---------- USER CARD (SEARCH RESULTS) ---------- */
function UserCard({ user }) {
  return (
    <Link to={`/user/${user.id}`}>
      <div className="bg-gray-800 rounded-lg p-4 flex items-center gap-4 shadow hover:scale-105 transition-transform cursor-pointer">
        <img
          src={user.profilePic}
          alt={user.username}
          className="w-14 h-14 rounded-full object-cover"
        />
        <div>
          <p className="text-lg font-semibold">{user.displayName}</p>
          <p className="text-gray-400">@{user.username}</p>
        </div>
      </div>
    </Link>
  );
}
