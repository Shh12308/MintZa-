import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useContext(UserContext);

  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");

  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);

  // Stories / highlights
  const [stories, setStories] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);

  // Toast
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`
      );
      const data = await res.json();

      setProfile(data.user);
      setVideos(data.videos || []);
      setShorts(data.shorts || []);
      setMusic(data.music || []);
      setStories(data.stories || []);
      setHighlights(data.highlights || []);
    };

    fetchProfile();
  }, [username]);

  const handleCopyUsername = async () => {
    await navigator.clipboard.writeText(profile.username);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFollow = async () => {
    await fetch(
      `${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/follow`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followerId: currentUser.id })
      }
    );
    setProfile({ ...profile, isFollowing: true });
  };

  const handleUnfollow = async () => {
    await fetch(
      `${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/unfollow`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ followerId: currentUser.id })
      }
    );
    setProfile({ ...profile, isFollowing: false });
  };

  if (!profile) {
    return <p className="text-center mt-10 text-white">Loading…</p>;
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* COVER */}
      <div
        className="w-full h-48 bg-cover bg-center"
        style={{
          backgroundImage: `url(${profile.coverPhoto || "/default-cover.jpg"})`
        }}
      />

      {/* HEADER */}
      <div className="px-5 -mt-12">
        <div className="flex items-center gap-4">
          {/* Story avatar */}
          <div
            onClick={() => stories.length && setActiveStoryIndex(0)}
            className={`p-1 rounded-full ${
              stories.length ? "bg-gradient-to-tr from-pink-500 to-yellow-400" : ""
            }`}
          >
            <img
              src={profile.profilePicture || "/default-avatar.png"}
              alt="avatar"
              className="w-24 h-24 rounded-full border-4 border-black cursor-pointer"
            />
          </div>

          <div className="flex flex-col">
            <span
              onClick={handleCopyUsername}
              className="text-lg font-bold cursor-pointer"
            >
              @{profile.username}
            </span>
            <span className="text-gray-300 text-sm">
              {profile.displayName}
            </span>
            <span className="text-gray-400 text-xs">
              {profile.bio || "No bio available"}
            </span>

            {/* Counts */}
            <div className="flex gap-5 mt-2 text-sm">
              <span>{profile.followersCount} Followers</span>
              <span>{profile.followingCount} Following</span>
            </div>

            {/* LIVE */}
            {profile.isLive && (
              <button
                onClick={() => navigate(`/watch/${profile.liveStreamId}`)}
                className="mt-2 bg-red-600 px-3 py-1 rounded font-bold text-sm"
              >
                🔴 LIVE
              </button>
            )}
          </div>
        </div>

        {/* ACTIONS */}
        <div className="mt-4 flex gap-3">
          {profile.isFollowing ? (
            <button
              onClick={handleUnfollow}
              className="bg-gray-800 px-4 py-1 rounded font-bold"
            >
              Following
            </button>
          ) : (
            <button
              onClick={handleFollow}
              className="bg-white text-black px-4 py-1 rounded font-bold"
            >
              Follow
            </button>
          )}
        </div>

        {/* HIGHLIGHTS */}
        {highlights.length > 0 && (
          <div className="flex gap-4 mt-6 overflow-x-auto">
            {highlights.map((h) => (
              <div
                key={h.id}
                className="flex flex-col items-center cursor-pointer"
                onClick={() => setActiveStoryIndex(0)}
              >
                <img
                  src={h.cover}
                  className="w-16 h-16 rounded-full border border-gray-600"
                />
                <span className="text-xs mt-1">{h.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TABS */}
      <div className="flex justify-center mt-6 border-b border-gray-700">
        {["videos", "shorts", "music"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 ${
              activeTab === tab ? "border-b-2 border-white" : ""
            }`}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      <div className="p-5 grid grid-cols-3 gap-3">
        {(activeTab === "videos"
          ? videos
          : activeTab === "shorts"
          ? shorts
          : music
        ).map((v) => (
          <div
            key={v.id}
            onClick={() => navigate(`/watch/${v.id}`)}
            className="bg-gray-800 h-40 rounded cursor-pointer"
          />
        ))}
      </div>

      {/* STORY VIEWER MODAL */}
      {activeStoryIndex !== null && (
        <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
          <img
            src={stories[activeStoryIndex]?.mediaUrl}
            className="max-h-full max-w-full"
          />
          <button
            onClick={() => setActiveStoryIndex(null)}
            className="absolute top-5 right-5 text-white text-xl"
          >
            ✕
          </button>
        </div>
      )}

      {/* TOAST */}
      {copied && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-gray-800 px-4 py-2 rounded text-sm">
          Username copied
        </div>
      )}
    </div>
  );
}
