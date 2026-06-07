import React, { useState, useEffect, useContext } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import {
  Play,
  Grid,
  Music,
  LogOut,
  Verified,
} from "lucide-react";

// Mock Edit Profile Component
const EditProfile = ({ isOpen, onClose, profile, onSave }) => {
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    if (isOpen && profile) {
      setBio(profile.bio || "");
      setLocation(profile.location || "");
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({ bio, location });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-lg p-6 w-full max-w-md text-white">
        <h2 className="text-xl font-bold mb-4">Edit Profile</h2>

        <textarea
          className="w-full bg-gray-800 rounded p-2 mb-4 border border-gray-700"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Bio"
        />

        <input
          className="w-full bg-gray-800 rounded p-2 mb-4 border border-gray-700"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Location"
        />

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 rounded"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

// Mock Data
const MOCK_PROFILE = {
  id: 1,
  username: "johndoe",
  displayName: "John Doe",
  bio: "Frontend developer and content creator.",
  location: "London, UK",
  is_verified: true,
  profile_url: "https://via.placeholder.com/150",
  cover_url: "https://via.placeholder.com/1200x300",
};

const MOCK_CONTENT = {
  videos: [
    {
      id: 101,
      title: "React Tutorial",
      thumbnail_url: "https://via.placeholder.com/400x225",
      duration: 320,
      views: 1200,
    },
    {
      id: 102,
      title: "JavaScript Tips",
      thumbnail_url: "https://via.placeholder.com/400x225",
      duration: 180,
      views: 950,
    },
  ],
  shorts: [
    {
      id: 201,
      title: "Quick React Hack",
      thumbnail_url: "https://via.placeholder.com/400x700",
      duration: 30,
      views: 5000,
    },
  ],
};

export default function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  const userContext = useContext(UserContext) || {};
  const { currentUser, logout } = userContext;

  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [activeTab, setActiveTab] = useState("videos");
  const [showEditProfile, setShowEditProfile] = useState(false);

  // Load Mock Profile
  useEffect(() => {
    if (!username) return;

    setTimeout(() => {
      setProfile({
        ...MOCK_PROFILE,
        username,
      });
    }, 500);
  }, [username]);

  // Load Mock Content
  useEffect(() => {
    if (!profile) return;

    setTimeout(() => {
      setVideos(MOCK_CONTENT.videos);
      setShorts(MOCK_CONTENT.shorts);
    }, 500);
  }, [profile]);

  if (!profile) {
    return (
      <div className="flex justify-center items-center h-screen bg-black text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  const isOwner = currentUser?.id === profile.id;

  const activeContent =
    activeTab === "videos"
      ? videos
      : activeTab === "shorts"
      ? shorts
      : [];

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gray-900 bg-opacity-90 backdrop-blur-md border-b border-gray-800">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-blue-400 font-bold text-xl"
            >
              MintZa
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={logout}
              className="text-white hover:text-red-400"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Cover */}
      <div className="relative h-48 md:h-64 bg-gray-800">
        <img
          src={profile.cover_url}
          alt="Cover"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Profile */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6 -mt-16 md:-mt-24">
          <div className="flex flex-col items-center md:items-start">
            <div className="w-32 h-32 rounded-full p-1 bg-gray-800 border-4 border-black">
              <img
                src={profile.profile_url}
                alt={profile.displayName}
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            <div className="text-center md:text-left mt-4">
              <h1 className="text-2xl font-bold flex items-center gap-2">
                {profile.displayName || profile.username}

                {profile.is_verified && (
                  <Verified className="w-5 h-5 text-blue-400" />
                )}
              </h1>

              <p className="text-gray-400">@{profile.username}</p>

              {profile.bio && (
                <p className="mt-2 max-w-md">
                  {profile.bio}
                </p>
              )}

              {profile.location && (
                <p className="text-gray-400 mt-2">
                  📍 {profile.location}
                </p>
              )}

              <div className="flex gap-2 mt-4">
                {isOwner && (
                  <button
                    onClick={() => setShowEditProfile(true)}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded"
                  >
                    Edit Profile
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 border-b border-gray-800">
          <div className="flex gap-8 overflow-x-auto">
            {["videos", "shorts", "music"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors capitalize ${
                  activeTab === tab
                    ? "border-white text-white"
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                {tab === "videos" && <Grid size={18} />}
                {tab === "shorts" && <Play size={18} />}
                {tab === "music" && <Music size={18} />}

                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content Grid */}
        <div className="mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {activeContent.map((item) => (
              <div
                key={item.id}
                className="cursor-pointer group"
                onClick={() => navigate(`/watch/${item.id}`)}
              >
                <div className="aspect-video bg-gray-800 rounded-lg overflow-hidden relative">
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />

                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition flex items-center justify-center">
                    <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition" />
                  </div>

                  <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                    {item.duration}s
                  </div>
                </div>

                <div className="mt-2">
                  <h3 className="text-sm font-medium truncate">
                    {item.title}
                  </h3>

                  <p className="text-xs text-gray-400 mt-1">
                    {item.views} views
                  </p>
                </div>
              </div>
            ))}
          </div>

          {activeContent.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              No {activeTab} found.
            </p>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfile
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        profile={profile}
        onSave={(data) => {
          console.log("Saving profile", data);

          setProfile((prev) => ({
            ...prev,
            ...data,
          }));
        }}
      />
    </div>
  );
}
