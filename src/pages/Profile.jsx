import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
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
  Users,
  Eye,
  ExternalLink,
  Globe,
  Twitter,
  Github,
  Instagram,
  Youtube,
  Mail,
  Camera,
  Pencil,
  Heart,
  Clock,
  Lock,
  MoreHorizontal,
  Volume2,
  Headphones,
  Disc3,
  X, // Added for EditProfile if needed, though it has its own
} from "lucide-react";

// ==========================================
// YOUR PROVIDED EDIT PROFILE COMPONENT
// ==========================================
import EditProfile from "../components/EditProfile"; // Assuming you import it, but pasting it below for a single-file solution:

/* 
  NOTE: If you are keeping this in one file, I have pasted your exact component below. 
  If you are using separate files, just keep your `import EditProfile from '...';` statement 
  and delete the pasted version below.
*/
const EditProfileModal = ({
  isOpen,
  onClose,
  profile,
  onSave,
  onUploadProfilePic,
  onUploadCoverPhoto,
  uploadingProfilePic,
  uploadingCoverPhoto,
}) => {
  const [formData, setFormData] = useState({
    displayName: "",
    bio: "",
    location: "",
    website: "",
  });

  const profilePicRef = React.useRef(null);
  const coverPhotoRef = React.useRef(null);

  React.useEffect(() => {
    if (profile) {
      setFormData({
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        location: profile.location || "",
        website: profile.website || "",
      });
    }
  }, [profile, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    await onSave(formData);
    if (profilePicRef.current?.files[0]) {
      await onUploadProfilePic(profilePicRef.current.files[0]);
    }
    if (coverPhotoRef.current?.files[0]) {
      await onUploadCoverPhoto(coverPhotoRef.current.files[0]);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-gray-900 rounded-lg w-full max-w-lg my-8">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold">Edit Profile</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-6">
          <div className="relative w-full h-32 md:h-48 bg-gray-800 rounded-lg overflow-hidden group">
            <img
              src={profile.coverPhoto || "/default-cover.jpg"}
              alt="Cover"
              className="w-full h-full object-cover"
            />
            <label
              htmlFor="cover-upload"
              className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <div className="bg-white text-black px-4 py-2 rounded-full flex items-center gap-2 font-medium">
                <Camera className="w-4 h-4" />
                {uploadingCoverPhoto ? "Uploading..." : "Edit Cover"}
              </div>
            </label>
            <input
              ref={coverPhotoRef}
              id="cover-upload"
              type="file"
              accept="image/*"
              className="hidden"
            />
          </div>
          <div className="relative flex justify-start -mt-12 md:-mt-16 pl-4">
            <div className="relative w-24 h-24 md:w-32 md:h-32">
              <div className="w-full h-full rounded-full p-1 bg-black">
                <img
                  src={profile.profilePicture || "/default-avatar.png"}
                  alt="Profile"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              <label
                htmlFor="profile-upload"
                className="absolute bottom-1 right-1 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-110"
              >
                <Camera className="w-4 h-4" />
              </label>
              <input
                ref={profilePicRef}
                id="profile-upload"
                type="file"
                accept="image/*"
                className="hidden"
              />
            </div>
          </div>
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Name</label>
              <input
                type="text"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Bio</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={3}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none text-white"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2">
                  <ExternalLink className="w-4 h-4" /> Website
                </label>
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-white"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-gray-800 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium text-gray-300">Cancel</button>
          <button
            onClick={handleSave}
            disabled={uploadingProfilePic || uploadingCoverPhoto}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors font-medium"
          >
            {uploadingProfilePic || uploadingCoverPhoto ? (
               <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : null}
            Save
          </button>
        </div>
      </div>
    </div>
  );
};


// ==========================================
// SUB-COMPONENT: TikTok-Style Shorts Grid
// ==========================================
const ShortsGrid = ({ shorts, onPlay }) => {
  const formatViews = (n) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return n.toString();
  };

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 md:gap-3">
      {shorts.map((item) => (
        <div key={item.id} className="group cursor-pointer relative" onClick={() => onPlay?.(item.id)}>
          <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 relative border border-white/5 group-hover:border-pink-500/50 transition-all duration-300">
            <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"></div>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/20">
                <Play className="text-white ml-0.5" size={22} fill="currentColor" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-2 md:p-3">
              <p className="text-white text-[10px] md:text-xs font-semibold leading-tight line-clamp-2 drop-shadow-lg">{item.title}</p>
              <div className="flex items-center gap-1 mt-1.5">
                <Play size={10} className="text-white/70" fill="currentColor" />
                <span className="text-white/70 text-[10px] font-medium">{formatViews(item.views)}</span>
              </div>
            </div>
            <div className="absolute right-1.5 bottom-14 flex flex-col items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="flex flex-col items-center gap-0.5">
                <Heart size={16} className="text-white drop-shadow" />
                <span className="text-white text-[8px] font-bold drop-shadow">{formatViews(Math.floor(item.views * 0.08))}</span>
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <div className="w-5 h-6 rounded-sm bg-gradient-to-b from-blue-400 to-purple-500 flex items-center justify-center">
                  <Disc3 size={12} className="text-white" />
                </div>
                <span className="text-white text-[8px] font-bold drop-shadow">{formatViews(Math.floor(item.views * 0.03))}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: Spotify-Style Music List
// ==========================================
const MusicList = ({ tracks, onPlay }) => {
  const [hoveredId, setHoveredId] = useState(null);
  const [playingId, setPlayingId] = useState(null);

  const formatDuration = (d) => (d.includes(":") ? d : d);
  const formatViews = (n) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return n.toString();
  };

  const handlePlay = (id) => {
    setPlayingId(playingId === id ? null : id);
    onPlay?.(id);
  };

  return (
    <div>
      <div className="grid grid-cols-[40px_1fr_1fr_80px_40px] md:grid-cols-[40px_1fr_1fr_120px_60px] items-center gap-4 px-4 py-2 border-b border-white/10 text-gray-500 text-xs uppercase tracking-wider font-semibold select-none mb-2">
        <span className="text-center">#</span>
        <span>Title</span>
        <span className="hidden sm:block">Added</span>
        <span className="text-right"><Clock size={14} className="inline" /></span>
        <span></span>
      </div>
      <div className="space-y-0.5">
        {tracks.map((track, index) => {
          const isHovered = hoveredId === track.id;
          const isPlaying = playingId === track.id;
          return (
            <div
              key={track.id}
              className={`group grid grid-cols-[40px_1fr_1fr_80px_40px] md:grid-cols-[40px_1fr_1fr_120px_60px] items-center gap-4 px-4 py-2.5 rounded-lg cursor-pointer transition-all duration-150 ${isPlaying ? "bg-white/10" : isHovered ? "bg-white/5" : "hover:bg-white/5"}`}
              onMouseEnter={() => setHoveredId(track.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => handlePlay(track.id)}
            >
              <div className="flex items-center justify-center">
                {isHovered || isPlaying ? (
                  <div className={`flex items-center justify-center transition-transform ${isPlaying ? "scale-100" : "scale-90 group-hover:scale-100"}`}>
                    {isPlaying ? (
                      <div className="flex items-end gap-[2px] h-4">
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "60%", animationDelay: "0ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "100%", animationDelay: "150ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "40%", animationDelay: "300ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "80%", animationDelay: "100ms" }}></span>
                      </div>
                    ) : (
                      <Play size={16} className="text-white" fill="currentColor" />
                    )}
                  </div>
                ) : (
                  <span className="text-gray-500 text-sm font-medium">{index + 1}</span>
                )}
              </div>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded flex-shrink-0 overflow-hidden bg-gray-800 shadow-md shadow-black/40">
                  <img src={track.thumbnail_url} alt={track.title} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-medium truncate ${isPlaying ? "text-[#1DB954]" : "text-white"}`}>{track.title}</p>
                  <p className="text-xs text-gray-500 truncate">{track.artist || "You"}</p>
                </div>
              </div>
              <div className="hidden sm:block text-xs text-gray-500 truncate">{new Date(track.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div>
              <div className="text-right text-xs text-gray-500 font-mono">{formatDuration(track.duration)}</div>
              <div className="flex items-center justify-end gap-1">
                <span className="text-xs text-gray-600 hidden md:inline">{formatViews(track.views)}</span>
                <button onClick={(e) => e.stopPropagation()} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white transition-all p-1">
                  <MoreHorizontal size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ==========================================
// SUB-COMPONENT: Spotify Featured Card
// ==========================================
const MusicFeaturedCard = ({ track, onPlay }) => (
  <div className="group bg-white/5 hover:bg-white/10 rounded-lg p-4 cursor-pointer transition-all duration-300" onClick={() => onPlay?.(track.id)}>
    <div className="relative aspect-square rounded-md overflow-hidden mb-4 shadow-xl shadow-black/40">
      <img src={track.thumbnail_url} alt={track.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className="absolute bottom-2 right-2 w-12 h-12 rounded-full bg-[#1DB954] flex items-center justify-center shadow-lg shadow-black/40 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 hover:scale-105 hover:bg-[#1ed760]">
        <Play className="text-black ml-0.5" size={22} fill="currentColor" />
      </div>
    </div>
    <p className="text-white text-sm font-bold truncate">{track.title}</p>
    <p className="text-gray-400 text-xs mt-1 truncate">{track.artist || "By you"}</p>
  </div>
);

// ==========================================
// MOCK DATA (Keys updated for EditProfile)
// ==========================================
const MY_PROFILE = {
  id: 1,
  username: "johndoe",
  displayName: "John Doe",
  email: "john@johndoe.dev",
  bio: "Frontend developer by day, content creator by night. New videos every week! 🚀\n\nCurrently building cool stuff at Acme Corp.",
  location: "San Francisco, CA",
  is_verified: true,
  profilePicture: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  coverPhoto: "https://images.unsplash.com/photo-1574169208501-425992763952?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80",
  joined_date: "Jan 2022",
  website: "https://johndoe.dev",
  social_links: { twitter: "https://twitter.com/johndoe", github: "https://github.com/johndoe", instagram: "https://instagram.com/johndoe", youtube: "https://youtube.com/@johndoe" },
  stats: { subscribers: 48200, totalViews: 1250430, videoCount: 87 },
  settings: { email_notifications: true, subscriber_notifications: true, comment_notifications: false },
};

const MY_CONTENT = {
  videos: [
    { id: 101, title: "Building a MintZa Clone in React", thumbnail_url: "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "12:05", views: 12543, created_at: "2023-10-15", status: "published" },
    { id: 102, title: "JavaScript Performance Tips", thumbnail_url: "https://images.unsplash.com/photo-1626785774573-4b799315345d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "08:30", views: 8902, created_at: "2023-10-10", status: "published" },
    { id: 103, title: "My Coding Setup Tour 2023", thumbnail_url: "https://images.unsplash.com/photo-159364263282-4961d6fe7570?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "15:20", views: 4500, created_at: "2023-09-28", status: "published" },
    { id: 105, title: "Next.js 14 – What's New (Draft)", thumbnail_url: "https://images.unsplash.com/photo-1550439062-609e1531270e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "10:00", views: 0, created_at: "2023-11-12", status: "draft" },
  ],
  shorts: [
    { id: 201, title: "React Hooks in 60 Seconds", thumbnail_url: "https://images.unsplash.com/photo-1633356122544-d9b27198c9d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:59", views: 54000, created_at: "2023-10-20" },
    { id: 202, title: "Why you should learn TypeScript", thumbnail_url: "https://images.unsplash.com/photo-1516117182878-43f2bb91a6aa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:45", views: 21000, created_at: "2023-10-18" },
    { id: 203, title: "CSS Grid in 30 seconds", thumbnail_url: "https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:30", views: 33000, created_at: "2023-11-02" },
    { id: 204, title: "This VS Code trick saves hours", thumbnail_url: "https://images.unsplash.com/photo-1555099962-4199c345e5dd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:55", views: 87000, created_at: "2023-11-08" },
    { id: 205, title: "Stop using console.log", thumbnail_url: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:40", views: 120000, created_at: "2023-11-10" },
    { id: 206, title: "Flexbox cheat code", thumbnail_url: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:50", views: 45000, created_at: "2023-11-14" },
    { id: 207, title: "One-liner replacing 10 lines", thumbnail_url: "https://images.unsplash.com/photo-1550439062-609e1531270e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "0:35", views: 62000, created_at: "2023-11-16" },
  ],
  music: [
    { id: 301, title: "Lo-Fi Beats to Code To", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "3:45:00", views: 890, created_at: "2023-10-01" },
    { id: 302, title: "Rainy Day Chill Mix", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1507400492013-162706c8c05e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "2:30:00", views: 540, created_at: "2023-10-15" },
    { id: 303, title: "Midnight Study Session", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "4:10:00", views: 1230, created_at: "2023-11-02" },
    { id: 304, title: "Synthwave Coding Drive", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1557682250-33bd709cbe85?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "1:55:00", views: 340, created_at: "2023-11-05" },
    { id: 305, title: "Ambient Morning Coffee", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "2:00:00", views: 670, created_at: "2023-11-09" },
    { id: 306, title: "Deep Focus – Piano & Strings", artist: "MintZa Music", thumbnail_url: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "3:20:00", views: 450, created_at: "2023-11-12" },
  ],
  liked: [
    { id: 901, title: "Advanced TypeScript Patterns", thumbnail_url: "https://images.unsplash.com/photo-1516116216624-53e697fedbea?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "22:10", views: 45200, created_at: "2023-11-05", by: "sarahcodes" },
  ],
  watch_later: [
    { id: 801, title: "Django REST Framework Tutorial", thumbnail_url: "https://images.unsplash.com/photo-1629654297299-c8506221ca97?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80", duration: "45:00", views: 560000, created_at: "2023-08-05", by: "techwithtim" },
  ],
};

const formatNumber = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
};

// ==========================================
// MAIN COMPONENT
// ==========================================
export default function MyProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hoverCover, setHoverCover] = useState(false);
  const [hoverAvatar, setHoverAvatar] = useState(false);
  
  // States required by your EditProfile component
  const [uploadingProfilePic, setUploadingProfilePic] = useState(false);
  const [uploadingCoverPhoto, setUploadingCoverPhoto] = useState(false);

  useEffect(() => {
    const load = async () => {
      await new Promise((r) => setTimeout(r, 500));
      setProfile({ ...MY_PROFILE });
      setIsLoading(false);
    };
    load();
  }, []);

  // Handler for text data
  const handleSaveProfile = async (data) => {
    console.log("Saving profile text:", data);
    setProfile((prev) => ({ ...prev, ...data }));
    // Simulate API call
    await new Promise(r => setTimeout(r, 500));
  };

  // Handler for Profile Picture Upload
  const handleUploadProfilePic = async (file) => {
    setUploadingProfilePic(true);
    console.log("Uploading Profile Pic:", file.name);
    
    // Simulate network request delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Create a local object URL to show the actual selected image immediately
    const newImageUrl = URL.createObjectURL(file);
    setProfile(prev => ({ ...prev, profilePicture: newImageUrl }));
    
    setUploadingProfilePic(false);
  };

  // Handler for Cover Photo Upload
  const handleUploadCoverPhoto = async (file) => {
    setUploadingCoverPhoto(true);
    console.log("Uploading Cover Photo:", file.name);
    
    // Simulate network request delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Create a local object URL to show the actual selected image immediately
    const newImageUrl = URL.createObjectURL(file);
    setProfile(prev => ({ ...prev, coverPhoto: newImageUrl }));
    
    setUploadingCoverPhoto(false);
  };

  const handleLogout = () => navigate("/login");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-400 animate-pulse">Loading your profile...</p>
      </div>
    );
  }

  const tabs = [
    { key: "videos", label: "Videos", icon: Grid, count: MY_CONTENT.videos.length },
    { key: "shorts", label: "Shorts", icon: Play, count: MY_CONTENT.shorts.length },
    { key: "music", label: "Music", icon: Music, count: MY_CONTENT.music.length },
    { key: "liked", label: "Liked", icon: Heart, count: MY_CONTENT.liked.length },
    { key: "watch_later", label: "Watch Later", icon: Clock, count: MY_CONTENT.watch_later.length },
    { key: "about", label: "About", icon: null, count: null },
  ];

  const getActiveContent = () => {
    switch (activeTab) {
      case "videos": return MY_CONTENT.videos;
      case "shorts": return MY_CONTENT.shorts;
      case "music": return MY_CONTENT.music;
      case "liked": return MY_CONTENT.liked;
      case "watch_later": return MY_CONTENT.watch_later;
      default: return [];
    }
  };

  const activeContent = getActiveContent();
  const isMusicTab = activeTab === "music";
  const isShortsTab = activeTab === "shorts";

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-[#18181b]/90 backdrop-blur-md border-b border-white/5">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center max-w-7xl">
          <Link to="/" className="flex items-center gap-2 text-blue-500 font-bold text-xl hover:text-blue-400 transition">
            <span className="text-2xl">🟣</span> MintZa
          </Link>
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <input type="text" placeholder="Search..." className="bg-[#27272a] text-white placeholder-white/40 rounded-full pl-4 pr-10 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-64 border border-white/10" />
              <Search className="absolute right-3 top-2.5 text-white/40 w-4 h-4" />
            </div>
            <Link to="/studio" className="hidden sm:flex items-center gap-2 bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded-full font-medium text-sm transition-colors">
              <Settings size={16} /> Studio
            </Link>
            <button onClick={handleLogout} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-white/10 transition" title="Logout">
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* COVER - Updated to use profile.coverPhoto */}
      <div className="relative group">
        <div className="h-48 md:h-72 w-full bg-gradient-to-r from-gray-800 to-black overflow-hidden">
          <img src={profile.coverPhoto} alt="Cover" className="w-full h-full object-cover opacity-80" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"></div>
        </div>
        <button
          onMouseEnter={() => setHoverCover(true)}
          onMouseLeave={() => setHoverCover(false)}
          className={`absolute inset-0 flex items-center justify-center gap-2 bg-black/50 transition-opacity duration-200 ${hoverCover ? "opacity-100" : "opacity-0"}`}
          onClick={() => setShowEditProfile(true)}
        >
          <Camera size={20} /><span className="text-sm font-medium">Change cover photo</span>
        </button>
      </div>

      {/* PROFILE INFO - Updated to use profile.profilePicture */}
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-end -mt-16 md:-mt-12 relative z-10">
          <div className="relative group flex-shrink-0" onMouseEnter={() => setHoverAvatar(true)} onMouseLeave={() => setHoverAvatar(false)}>
            <div className="w-32 h-32 md:w-36 md:h-36 rounded-full p-1 bg-black border-4 border-[#18181b] shadow-2xl">
              <img src={profile.profilePicture} alt={profile.displayName} className="w-full h-full rounded-full object-cover" />
            </div>
            <button 
              className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/50 transition-opacity duration-200 ${hoverAvatar ? "opacity-100" : "opacity-0"}`}
              onClick={() => setShowEditProfile(true)}
            >
              <Camera size={24} />
            </button>
          </div>

          <div className="flex-1 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
                  {profile.displayName}
                  {profile.is_verified && <Verified className="w-6 h-6 text-blue-400" fill="currentColor" />}
                </h1>
                <p className="text-gray-400 text-sm mt-0.5">@{profile.username}</p>
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <button onClick={() => setShowEditProfile(true)} className="px-5 py-2 bg-white text-black hover:bg-gray-200 rounded-full font-medium transition flex items-center gap-2 text-sm">
                  <Pencil size={15} /> Edit Profile
                </button>
                <Link to="/studio/upload" className="px-5 py-2 bg-red-600 hover:bg-red-700 rounded-full font-medium transition flex items-center gap-2 text-sm">
                  <Play size={15} fill="currentColor" /> Upload
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-6 mt-3">
              <div className="flex items-center gap-1.5 text-sm">
                <Users size={15} className="text-gray-500" />
                <span className="text-white font-semibold">{formatNumber(profile.stats.subscribers)}</span>
                <span className="text-gray-500">subscribers</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <Eye size={15} className="text-gray-500" />
                <span className="text-white font-semibold">{formatNumber(profile.stats.totalViews)}</span>
                <span className="text-gray-500">total views</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-gray-400">
              {profile.location && <span className="flex items-center gap-1"><MapPin size={13} /> {profile.location}</span>}
              <span className="flex items-center gap-1"><Calendar size={13} /> Joined {profile.joined_date}</span>
              {profile.website && (
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-blue-400 hover:text-blue-300 transition-colors">
                  <Globe size={13} /> {profile.website.replace(/^https?:\/\//, "")} <ExternalLink size={10} />
                </a>
              )}
            </div>

            {profile.bio && <p className="mt-3 text-gray-300 text-sm leading-relaxed max-w-2xl">{profile.bio.split("\n")[0]}</p>}
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="container mx-auto px-4 mt-6">
        <div className="flex gap-1 border-b border-gray-800 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 pb-3 px-4 border-b-2 transition-all text-sm font-medium tracking-wide whitespace-nowrap ${
                  activeTab === tab.key ? "border-white text-white" : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                {Icon && <Icon size={16} />}
                {tab.label}
                {tab.count !== null && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${activeTab === tab.key ? "bg-white/20 text-white" : "bg-white/5 text-gray-600"}`}>{tab.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className="container mx-auto px-4 py-8 pb-20">
        {isShortsTab && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-500 via-red-500 to-yellow-400 flex items-center justify-center">
                <Play size={16} className="text-white ml-0.5" fill="currentColor" />
              </div>
              <div>
                <h2 className="text-white font-bold text-lg">Your Shorts</h2>
                <p className="text-gray-500 text-xs">{MY_CONTENT.shorts.length} shorts · {formatNumber(MY_CONTENT.shorts.reduce((a, b) => a + b.views, 0))} total views</p>
              </div>
            </div>
            <ShortsGrid shorts={MY_CONTENT.shorts} onPlay={(id) => navigate(`/shorts/${id}`)} />
          </>
        )}

        {isMusicTab && (
          <>
            <div className="flex flex-col md:flex-row items-center md:items-end gap-6 mb-10">
              <div className="w-44 h-44 md:w-52 md:h-52 rounded-lg overflow-hidden bg-gray-800 shadow-2xl shadow-black/60 flex-shrink-0">
                <img src={MY_CONTENT.music[0].thumbnail_url} alt="Playlist" className="w-full h-full object-cover" />
              </div>
              <div className="text-center md:text-left">
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Playlist</p>
                <h2 className="text-3xl md:text-5xl font-black text-white mt-2 leading-tight">My Music</h2>
                <p className="text-gray-400 text-sm mt-3">
                  {MY_CONTENT.music.length} tracks · {formatNumber(MY_CONTENT.music.reduce((a, b) => a + b.views, 0))} total plays
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 mb-6">
              <button className="w-14 h-14 rounded-full bg-[#1DB954] flex items-center justify-center shadow-lg shadow-[#1DB954]/30 hover:scale-105 hover:bg-[#1ed760] transition-all">
                <Play className="text-black ml-1" size={24} fill="currentColor" />
              </button>
              <button className="w-10 h-10 rounded-full border-2 border-gray-600 flex items-center justify-center text-gray-400 hover:text-white hover:border-white transition-colors">
                <Volume2 size={18} />
              </button>
            </div>
            <div className="mb-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {MY_CONTENT.music.slice(0, 5).map((track) => (
                  <MusicFeaturedCard key={track.id} track={track} onPlay={(id) => navigate(`/music/${id}`)} />
                ))}
              </div>
            </div>
            <div className="border-t border-white/10 my-6"></div>
            <MusicList tracks={MY_CONTENT.music} onPlay={(id) => navigate(`/music/${id}`)} />
          </>
        )}

        {activeTab === "about" && (
          <div className="max-w-2xl space-y-8">
            <div>
              <h3 className="text-white font-semibold text-lg mb-2">Description</h3>
              <p className="text-gray-300 leading-relaxed whitespace-pre-line">{profile.bio || "No bio yet."}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><Mail size={14} /> Email</div>
                <p className="text-white font-medium text-sm">{profile.email}</p>
              </div>
              <div className="bg-gray-900/50 border border-white/5 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1"><MapPin size={14} /> Location</div>
                <p className="text-white font-medium">{profile.location || "Not set"}</p>
              </div>
            </div>
          </div>
        )}

        {!isShortsTab && !isMusicTab && activeTab !== "about" && (
          activeContent.length === 0 ? (
            <div className="text-center py-20 bg-gray-900/50 rounded-2xl border border-white/5 border-dashed">
              <p className="text-gray-500 text-4xl mb-4">🎬</p>
              <p className="text-gray-400 text-lg">No {tabs.find(t => t.key === activeTab)?.label?.toLowerCase()} yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
              {activeContent.map((item) => (
                <div key={item.id} className="group cursor-pointer" onClick={() => navigate(`/watch/${item.id}`)}>
                  <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden border border-white/5 group-hover:border-blue-500/50 transition-all duration-300">
                    <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Play className="text-white ml-1" size={24} fill="currentColor" />
                      </div>
                    </div>
                    <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded">{item.duration}</div>
                    {item.status === "draft" && (
                      <div className="absolute top-2 left-2 bg-yellow-600/90 backdrop-blur-sm text-white text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1"><Lock size={10} /> Draft</div>
                    )}
                    {item.status !== "draft" && (
                      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-1.5 py-0.5 rounded">{item.views.toLocaleString()} views</div>
                    )}
                    {item.by && (
                      <div className="absolute bottom-2 left-2 bg-blue-600/80 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded">@{item.by}</div>
                    )}
                  </div>
                  <div className="mt-3">
                    <h3 className="text-white font-medium text-sm leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">{item.title}</h3>
                    <span className="text-xs text-gray-500 mt-1 block">{new Date(item.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* YOUR EDIT PROFILE MODAL INTEGRATED */}
      <EditProfileModal
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        profile={profile}
        onSave={handleSaveProfile}
        onUploadProfilePic={handleUploadProfilePic}
        onUploadCoverPhoto={handleUploadCoverPhoto}
        uploadingProfilePic={uploadingProfilePic}
        uploadingCoverPhoto={uploadingCoverPhoto}
      />
    </div>
  );
}
