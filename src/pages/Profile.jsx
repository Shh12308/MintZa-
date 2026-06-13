import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Play,
  Grid,
  Music,
  LogOut,
  Verified,
  Search,
  Settings,
  MapPin,
  Calendar,
} from "lucide-react";

// ==========================================
// SUB-COMPONENT: Edit Profile Modal
// ==========================================
const EditProfile = ({ isOpen, onClose, profile, onSave }) => {
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    if (isOpen && profile) {
      setBio(profile.bio || "");
      setLocation(profile.location || "");
    }
  }, [isOpen, profile]);

  const handleSave = () => {
    onSave({ bio, location });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 w-full max-w-md text-white shadow-2xl">
        <h2 className="text-xl font-bold mb-6 text-white">Edit Profile</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Bio</label>
            <textarea
              className="w-full bg-gray-800 text-white rounded-lg p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition resize-none h-24"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell us about yourself..."
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 text-gray-500 w-4 h-4" />
              <input
                className="w-full bg-gray-800 text-white rounded-lg pl-10 p-3 border border-gray-700 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="London, UK"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-medium transition-all transform active:scale-95"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MOCK DATA (Simulated Database)
// ==========================================
const MOCK_PROFILE = {
  id: 1,
  username: "johndoe",
  displayName: "John Doe",
  bio: "Frontend developer by day, content creator by night. Welcome to my channel! 🚀",
  location: "San Francisco, CA",
  is_verified: true,
  profile_url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  cover_url: "https://images.unsplash.com/photo-1574169208501-425992763952?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
  joined_date: "Jan 2022",
};

const MOCK_CONTENT = {
  videos: [
    {
      id: 101,
      title: "Building a MintZa Clone in React",
      thumbnail_url: "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "12:05",
      views: 12543,
      created_at: "2023-10-15",
    },
    {
      id: 102,
      title: "JavaScript Performance Tips",
      thumbnail_url: "https://images.unsplash.com/photo-1626785774573-4b799315345d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "08:30",
      views: 8902,
      created_at: "2023-10-10",
    },
    {
      id: 103,
      title: "My Coding Setup Tour 2023",
      thumbnail_url: "https://images.unsplash.com/photo-159364263282-4961d6fe7570?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "15:20",
      views: 4500,
      created_at: "2023-09-28",
    },
  ],
  shorts: [
    {
      id: 201,
      title: "React Hooks in 60 Seconds",
      thumbnail_url: "https://images.unsplash.com/photo-1633356122544-d9b27198c9d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "0:59",
      views: 54000,
      created_at: "2023-10-20",
    },
    {
      id: 202,
      title: "Why you should learn TypeScript",
      thumbnail_url: "https://images.unsplash.com/photo-1516117182878-43f2bb91a6aa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "0:45",
      views: 21000,
      created_at: "2023-10-18",
    },
  ],
  music: [
    {
      id: 301,
      title: "Lo-Fi Beats to Code To",
      thumbnail_url: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
      duration: "3:45:00",
      views: 890,
      created_at: "2023-10-01",
    },
  ],
};

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  // Simulating UserContext locally to prevent "broken" app
  const [currentUser, setCurrentUser] = useState({ 
    id: 1, 
    username: "johndoe", // Matches MOCK_PROFILE for "isOwner" check
    token: "mock-token" 
  });

  const [profile, setProfile] = useState(null);
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [activeTab, setActiveTab] = useState("videos");
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---------------------------------------------------------
  // LOGIC: Fetch Profile & Content
  // ---------------------------------------------------------
  useEffect(() => {
    const loadData = async () => {
      if (!username) {
        setError("User not found");
        setIsLoading(false);
        return;
      }

      try {
        // Simulate API delay for realistic loading feel
        await new Promise(resolve => setTimeout(resolve, 600));

        // Load Profile
        setProfile({
          ...MOCK_PROFILE,
          username, // Use URL param
        });

        // Load Content (simulating filtering by user)
        setVideos(MOCK_CONTENT.videos);
        setShorts(MOCK_CONTENT.shorts);

        setIsLoading(false);
      } catch (err) {
        console.error("Failed to load profile:", err);
        setError("Failed to load profile data.");
        setIsLoading(false);
      }
    };

    loadData();
  }, [username]);

  // ---------------------------------------------------------
  // HANDLERS
  // ---------------------------------------------------------
  const handleLogout = () => {
    setCurrentUser(null);
    navigate("/login"); // Or home
  };

  const handleSaveProfile = (data) => {
    console.log("Updating profile:", data);
    setProfile(prev => ({ ...prev, ...data }));
    // In a real app, you would PATCH to /api/users/me here
  };

  const isOwner = currentUser?.id === profile?.id;
  const activeContent = activeTab === "videos" ? videos : activeTab === "shorts" ? shorts : [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-400 animate-pulse">Loading Profile...</p>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <p className="text-red-500 text-xl font-bold mb-4">{error}</p>
        <button onClick={() => navigate("/")} className="px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700">
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      
      {/* ==========================================
           NAVIGATION HEADER
      ========================================== */}
      <header className="sticky top-0 z-30 bg-[#18181b]/90 backdrop-blur-md border-b border-white/5">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center max-w-7xl">
          <Link to="/" className="flex items-center gap-2 text-blue-500 font-bold text-xl hover:text-blue-400 transition">
            <span className="text-2xl">🟣</span> MintZa
          </Link>

          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <input
                type="text"
                placeholder="Search..."
                className="bg-[#27272a] text-white placeholder-white/40 rounded-full pl-4 pr-10 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-64 border border-white/10"
              />
              <Search className="absolute right-3 top-2.5 text-white/40 w-4 h-4" />
            </div>
            
            {isOwner ? (
              <Link 
                to="/studio" 
                className="hidden sm:flex items-center gap-2 bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-full font-medium text-sm transition-colors"
              >
                <Settings size={16} /> Creator Dashboard
              </Link>
            ) : null}

            {currentUser ? (
              <button 
                onClick={handleLogout}
                className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            ) : (
              <Link to="/login" className="text-sm font-medium text-white/80 hover:text-white">
                Log In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ==========================================
           COVER IMAGE & PROFILE INFO
      ========================================== */}
      <div className="relative">
        {/* Cover Image */}
        <div className="h-48 md:h-80 w-full bg-gradient-to-r from-gray-800 to-black overflow-hidden">
          <img
            src={profile.cover_url}
            alt="Cover"
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
        </div>

        <div className="container mx-auto px-4 pb-6">
          <div className="flex flex-col md:flex-row gap-6 items-end md:items-center -mt-16 md:-mt-12 relative z-10">
            
            {/* Avatar */}
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full p-1 bg-black border-4 border-[#18181b] shadow-2xl">
              <img
                src={profile.profile_url}
                alt={profile.displayName}
                className="w-full h-full rounded-full object-cover"
              />
            </div>

            {/* Info Section */}
            <div className="flex-1 mb-4 md:mb-0 text-center md:text-left mt-4 md:mt-0">
              <h1 className="text-2xl md:text-4xl font-bold text-white flex items-center justify-center md:justify-start gap-3">
                {profile.displayName || profile.username}
                {profile.is_verified && (
                  <Verified className="w-6 h-6 md:w-8 md:h-8 text-blue-400" fill="currentColor" />
                )}
              </h1>
              
              <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-2 md:gap-6 text-sm text-gray-400">
                <span className="flex items-center gap-1 text-white">
                  @<span className="text-gray-300">{profile.username}</span>
                </span>
                <span className="hidden md:inline text-gray-600">•</span>
                <span className="flex items-center gap-1">
                   <MapPin size={14} /> {profile.location}
                </span>
                <span className="hidden md:inline text-gray-600">•</span>
                <span className="flex items-center gap-1">
                  <Calendar size={14} /> Joined {profile.joined_date}
                </span>
              </div>

              {profile.bio && (
                <p className="mt-3 text-gray-300 max-w-lg text-center md:text-left leading-relaxed">
                  {profile.bio}
                </p>
              )}

              <div className="flex items-center justify-center md:justify-start gap-4 mt-6">
                <button className="px-6 py-2 bg-gray-800 hover:bg-gray-700 border border-white/10 rounded-full font-medium transition text-white">
                  Subscribe
                </button>
                {isOwner && (
                  <button
                    onClick={() => setShowEditProfile(true)}
                    className="px-4 py-2 bg-white text-black hover:bg-gray-200 rounded-full font-medium transition flex items-center gap-2"
                  >
                    <Settings size={16} /> Edit Profile
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==========================================
           CONTENT TABS
      ========================================== */}
      <div className="container mx-auto px-4 mt-2">
        <div className="flex gap-6 border-b border-gray-800 overflow-x-auto">
          {["videos", "shorts", "music", "about"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition-all capitalize text-sm font-medium tracking-wide ${
                activeTab === tab
                  ? "border-white text-white"
                  : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              {tab === "videos" && <Grid size={18} className={activeTab === "videos" ? "text-white" : ""} />}
              {tab === "shorts" && <Play size={18} className={activeTab === "shorts" ? "text-white" : ""} />}
              {tab === "music" && <Music size={18} className={activeTab === "music" ? "text-white" : ""} />}
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ==========================================
           CONTENT GRID
      ========================================== */}
      <div className="container mx-auto px-4 py-8 pb-20">
        {activeContent.length === 0 ? (
          <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-white/5 border-dashed">
            <p className="text-gray-400 text-lg">No {activeTab} found yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {activeContent.map((item) => (
              <div
                key={item.id}
                className="group cursor-pointer"
                onClick={() => navigate(`/watch/${item.id}`)}
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden border border-white/5 group-hover:border-blue-500/50 transition-all duration-300">
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Play className="text-white ml-1" size={24} fill="currentColor" />
                    </div>
                  </div>

                  {/* Duration Badge */}
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded">
                    {item.duration}
                  </div>
                  
                  {/* Views Badge */}
                  <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-1.5 py-0.5 rounded">
                    {item.views.toLocaleString()} views
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-3">
                  <h3 className="text-white font-medium text-base leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </h3>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-500">
                      {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==========================================
           MODALS
      ========================================== */}
      <EditProfile
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
