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

  // Username copied toast
  const [copied, setCopied] = useState(false);

  const handleCopyUsername = async () => {
    await navigator.clipboard.writeText(profile.username);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFollow = async () => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/follow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followerId: currentUser.id })
    });
    setProfile({ ...profile, isFollowing: true, isMutual: profile.followsYou });
  };

  const handleUnfollow = async () => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/unfollow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followerId: currentUser.id })
    });
    setProfile({ ...profile, isFollowing: false, isMutual: false });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`);
      const data = await res.json();
      setProfile(data.user);
      setVideos(data.videos || []);
      setShorts(data.shorts || []);
      setMusic(data.music || []);
    };
    fetchProfile();
  }, [username]);

  if (!profile) return <p className="text-center mt-10 text-white">Loading…</p>;

  return (
    <div className="min-h-screen bg-black text-white">
      
      {/* COVER PHOTO */}
      <div
        className="w-full h-48 bg-cover bg-center"
        style={{ backgroundImage: `url(${profile.coverPhoto || "/default-cover.jpg"})` }}
      />

      {/* PROFILE INFO */}
      <div className="px-5 -mt-12">
        <div className="flex items-center gap-4">
          <img
            src={profile.profilePicture || "/default-avatar.png"}
            className="w-24 h-24 rounded-full border-4 border-black"
            alt="avatar"
          />

          <div className="flex flex-col" onClick={handleCopyUsername}>
            <span className="text-lg font-bold cursor-pointer">@{profile.username}</span>
            <span className="text-gray-300 text-sm">{profile.displayName}</span>
            <span className="text-gray-400 text-xs mt-1">{profile.bio || "No bio available"}</span>

            <div className="flex gap-5 mt-2 text-sm">
              <button onClick={() => navigate(`/followers/${profile.username}`)}>
                <b>{profile.followersCount}</b> Followers
              </button>
              <button onClick={() => navigate(`/following/${profile.username}`)}>
                <b>{profile.followingCount}</b> Following
              </button>
            </div>
          </div>
        </div>

        {/* Follow / Message */}
        <div className="mt-4 flex gap-3">
          {profile.isFollowing ? (
            <button
              className="bg-gray-800 px-4 py-1 rounded font-bold"
              onClick={handleUnfollow}
            >
              Following
            </button>
          ) : (
            <button
              className="bg-white text-black px-4 py-1 rounded font-bold"
              onClick={handleFollow}
            >
              Follow
            </button>
          )}

          {profile.isMutual && (
            <button
              className="bg-blue-600 px-4 py-1 rounded font-bold"
              onClick={() => navigate(`/messages/${profile.username}`)}
            >
              Message
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex justify-center mt-6 border-b border-gray-700">
        {["videos", "shorts", "music"].map((tab) => (
          <button
            key={tab}
            className={`px-4 py-2 ${activeTab === tab ? "border-b-2 border-white" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Video Grid */}
      <div className="p-5 grid grid-cols-3 gap-3">
        {(activeTab === "videos" ? videos : activeTab === "shorts" ? shorts : music).map((v) => (
          <div
            key={v.id}
            className="bg-gray-800 rounded h-40 cursor-pointer"
            onClick={() => navigate(`/watch/${v.id}`)}
          ></div>
        ))}
      </div>

      {/* Toast */}
      {copied && (
        <div className="fixed bottom-16 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-lg text-sm z-50">
          Username copied!
        </div>
      )}
    </div>
  );
}
