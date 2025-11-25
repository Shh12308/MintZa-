// src/pages/ProfilePage.jsx
import { useEffect, useState, useContext } from "react";
import { useParams } from "react-router-dom";
import ProfileHeader from "../components/ProfileHeader";
import VideoGrid from "../components/VideoGrid";
import { UserContext } from "../context/UserContext";

export default function ProfilePage() {
  const { username } = useParams();
  const { currentUser } = useContext(UserContext);
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos"); // videos | shorts | music
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);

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

  if (!profile) return <p>Loading...</p>;

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Profile Header */}
      <ProfileHeader profile={profile} />

      {/* Tabs */}
      <div className="flex justify-center mt-4 border-b border-gray-700">
        <button
          className={`px-4 py-2 ${activeTab === "videos" ? "border-b-2 border-white" : ""}`}
          onClick={() => setActiveTab("videos")}
        >
          Videos
        </button>
        <button
          className={`px-4 py-2 ${activeTab === "shorts" ? "border-b-2 border-white" : ""}`}
          onClick={() => setActiveTab("shorts")}
        >
          Shorts
        </button>
        {profile.isVerified && (
          <button
            className={`px-4 py-2 ${activeTab === "music" ? "border-b-2 border-white" : ""}`}
            onClick={() => setActiveTab("music")}
          >
            Music
          </button>
        )}
      </div>

      {/* Content Grid */}
      <div className="p-5">
        {activeTab === "videos" && <VideoGrid videos={videos} isOwner={currentUser?.id === profile.id} />}
        {activeTab === "shorts" && <VideoGrid videos={shorts} isOwner={currentUser?.id === profile.id} />}
        {activeTab === "music" && <VideoGrid videos={music} isOwner={currentUser?.id === profile.id} />}
      </div>
    </div>
  );
}
