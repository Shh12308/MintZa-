import { useEffect, useState, useContext, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { UserContext } from "../context/UserContext";
import {
  Play,
  Eye,
  EyeOff,
  Repeat,
  X,
  User,
  BarChart3,
  TrendingUp,
  Award,
  LogOut,
  Search,
  Bell,
  Verified,
  MapPin,
  Link as LinkIcon,
  Copy,
  UserMinus,
  UserPlus,
  MessageSquare,
  Grid,
  Music,
  Heart,
  ChevronLeft,
  ChevronRight,
  Save,
  Phone,
  Shield,
  Edit,
  Settings,
  Lock,
  Unlock,
  Camera,
  Mail
} from "lucide-react";

const STORY_REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];
const STORY_DURATION = 5000; // 5 seconds per story

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  export const UserContext = createContext(null);
  const { currentUser, logout } = useContext(UserContext);

  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");

  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);
  const [reposts, setReposts] = useState([]);
  const [likes, setLikes] = useState([]);

  const [stories, setStories] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const storyTimer = useRef(null);

  const [copied, setCopied] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showAccountSettings, setShowAccountSettings] = useState(false);
  
  // Edit profile states
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editWebsite, setEditWebsite] = useState("");
  const [uploadingProfilePic, setUploadingProfilePic] = useState(false);
  const [uploadingCoverPhoto, setUploadingCoverPhoto] = useState(false);
  
  // Account settings states
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [accountPrivate, setAccountPrivate] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Refs
  const profilePicRef = useRef(null);
  const coverPhotoRef = useRef(null);

  const isBanned = profile?.banned;
const isBlocked = profile?.blockedByViewer || profile?.viewerBlockedUser;
  const isOwner = currentUser?.id === profile?.id;
  const canViewPrivate = isOwner || currentUser?.role === "creator" || currentUser?.role === "musician";

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`);
      const data = await res.json();
      setProfile(data.user);
      setStories(data.stories || []);
      setHighlights(data.highlights || []);
      
      // Set edit form values
      setEditName(data.user.displayName);
      setEditBio(data.user.bio || "");
      setEditLocation(data.user.location || "");
      setEditWebsite(data.user.website || "");
      
      // Set account settings
      setEmail(data.user.email || "");
      setPhone(data.user.phone || "");
      setTwoFactorEnabled(data.user.twoFactorEnabled || false);
      setAccountPrivate(data.user.private || false);

      const isBlocked =
  profile?.blockedByViewer || profile?.viewerBlockedUser;

const isBanned = profile?.banned;
      
      if (canViewPrivate) {
        setVideos(data.videos || []);
        setShorts(data.shorts || []);
        setMusic(data.music || []);
        setReposts(data.reposts || []);
        setLikes(data.likes || []);
      }
    };
    fetchProfile();
  }, [username, canViewPrivate]);

  useEffect(() => {
    if (activeStoryIndex !== null && stories[activeStoryIndex]) {
      storyTimer.current = setTimeout(() => {
        nextStory();
      }, STORY_DURATION);
    }
    return () => clearTimeout(storyTimer.current);
  }, [activeStoryIndex]);

  const nextStory = () => {
    if (activeStoryIndex === stories.length - 1) {
      setActiveStoryIndex(null);
      setShowStoryViewer(false);
    } else {
      setActiveStoryIndex(activeStoryIndex + 1);
    }
  };

  const prevStory = () => {
    if (activeStoryIndex > 0) {
      setActiveStoryIndex(activeStoryIndex - 1);
    }
  };

  const handleCopyUsername = async () => {
    await navigator.clipboard.writeText(profile.username);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFollow = async () => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/follow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followerId: currentUser.id }),
    });
    setProfile({ ...profile, isFollowing: true });
  };

  const handleUnfollow = async () => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${profile.username}/unfollow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followerId: currentUser.id }),
    });
    setProfile({ ...profile, isFollowing: false });
  };

  const updateProfile = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: editName,
          bio: editBio,
          location: editLocation,
          website: editWebsite
        })
      });
      
      if (res.ok) {
        const updatedProfile = await res.json();
        setProfile(updatedProfile);
        setShowEditProfile(false);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
    }
  };

  const uploadProfilePic = async (file) => {
    setUploadingProfilePic(true);
    try {
      const formData = new FormData();
      formData.append("profilePicture", file);
      
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}/profile-picture`, {
        method: "POST",
        body: formData
      });
      
      if (res.ok) {
        const updatedProfile = await res.json();
        setProfile(updatedProfile);
      }
    } catch (error) {
      console.error("Error uploading profile picture:", error);
    } finally {
      setUploadingProfilePic(false);
    }
  };

  const uploadCoverPhoto = async (file) => {
    setUploadingCoverPhoto(true);
    try {
      const formData = new FormData();
      formData.append("coverPhoto", file);
      
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}/cover-photo`, {
        method: "POST",
        body: formData
      });
      
      if (res.ok) {
        const updatedProfile = await res.json();
        setProfile(updatedProfile);
      }
    } catch (error) {
      console.error("Error uploading cover photo:", error);
    } finally {
      setUploadingCoverPhoto(false);
    }
  };

  const updateAccountSettings = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}/account`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          password,
          newPassword,
          private: accountPrivate,
          twoFactorEnabled
        })
      });
      
      if (res.ok) {
        setShowAccountSettings(false);
      }
    } catch (error) {
      console.error("Error updating account settings:", error);
    }
  };

  const openStories = (index = 0) => {
    setActiveStoryIndex(index);
    setShowStoryViewer(true);
  };

  const reactToStory = async (emoji) => {
    try {
      const story = stories[activeStoryIndex];
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/stories/${story.id}/react`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      
      // Update stories to reflect the reaction
      const updatedStories = [...stories];
      const storyIndex = updatedStories.findIndex(s => s.id === story.id);
      
      if (storyIndex !== -1) {
        const existingReaction = updatedStories[storyIndex].reactions?.find(r => r.userId === currentUser.id);
        
        if (existingReaction) {
          existingReaction.emoji = emoji;
        } else {
          if (!updatedStories[storyIndex].reactions) {
            updatedStories[storyIndex].reactions = [];
          }
          updatedStories[storyIndex].reactions.push({
            userId: currentUser.id,
            emoji
          });
        }
        
        setStories(updatedStories);
      }
    } catch (error) {
      console.error("Error reacting to story:", error);
    }
  };

  const copyProfileLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/${username}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isBanned) {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center px-4">
      <Shield className="w-16 h-16 text-red-500 mb-4" />
      
      <h1 className="text-2xl font-bold">Account Banned</h1>
      
      <p className="text-gray-400 mt-2 max-w-md">
        This account has been banned for violating our guidelines.
      </p>

      {/* Optional: show profile pic but NO username */}
      <div className="mt-6">
        <img
          src={profile.profilePicture || "/default-avatar.png"}
          alt="Profile"
          className="w-20 h-20 rounded-full mx-auto opacity-50"
        />
      </div>
    </div>
  );
}

  if (isBlocked) {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
      <User className="w-16 h-16 mb-4 text-gray-500" />
      <h1 className="text-2xl font-bold">Account not found</h1>
      <p className="text-gray-400 mt-2">
        This account is not available.
      </p>
    </div>
  );
}

  if (!profile) return (
    <div className="flex justify-center items-center h-screen bg-black">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
        <p>Loading profile...</p>
      </div>
    </div>
  );

  const sortedReposts = [...reposts].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const togglePin = async (id) => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/reposts/${id}/pin`, { method: "POST" });
    setReposts(p => p.map(r => (r.id === id ? { ...r, pinned: !r.pinned } : r)));
  };

  const removeRepost = async (id) => {
    await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/reposts/${id}`, { method: "DELETE" });
    setReposts(p => p.filter(r => r.id !== id));
  };

  const getContentForTab = () => {
    switch (activeTab) {
      case "videos":
        return videos;
      case "shorts":
        return shorts;
      case "music":
        return music;
      case "reposts":
        return sortedReposts;
      case "likes":
        return likes;
      default:
        return [];
    }
  };

  const renderContentItem = (item, index) => {
    const isRepost = activeTab === "reposts";
    const originalVideo = isRepost ? item.originalVideo : item;
    
    return (
      <div key={item.id} className="relative group">
        <div 
          className="aspect-video bg-gray-800 rounded-lg overflow-hidden cursor-pointer"
          onClick={() => navigate(originalVideo.type === "short" ? `/shorts/${originalVideo.id}` : `/watch/${originalVideo.id}`)}
        >
          <img 
            src={originalVideo.thumbnail} 
            alt={originalVideo.title}
            className="w-full h-full object-cover"
          />
          
          {/* Overlay with play button */}
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
            <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-all" />
          </div>
          
          {/* Duration badge */}
          <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
            {originalVideo.duration}
          </div>
          
          {/* Views count */}
          <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {originalVideo.views > 1000 ? `${(originalVideo.views / 1000).toFixed(1)}K` : originalVideo.views}
          </div>
        </div>
        
        {/* Repost badge */}
        {isRepost && (
          <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
            <Repeat className="w-3 h-3" />
            Repost
          </div>
        )}
        
        {/* Pin badge */}
        {isRepost && item.pinned && (
          <div className="absolute top-2 right-2 bg-yellow-500 text-black text-xs px-2 py-1 rounded">
            📌 Pinned
          </div>
        )}
        
        {/* Title */}
        <div className="mt-2">
          <h3 className="text-sm font-medium truncate">{originalVideo.title}</h3>
          <p className="text-xs text-gray-400">
            {originalVideo.views > 1000 ? `${(originalVideo.views / 1000).toFixed(1)}K` : originalVideo.views} views • 
            {new Date(originalVideo.createdAt).toLocaleDateString()}
          </p>
        </div>
        
        {/* Owner controls */}
        {isOwner && isRepost && (
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePin(item.id);
                }}
                className="bg-white text-black px-3 py-1 rounded text-sm"
              >
                {item.pinned ? "Unpin" : "Pin"}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeRepost(item.id);
                }}
                className="bg-red-600 text-white px-3 py-1 rounded text-sm"
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Sidebar */}
      <div className={`fixed top-0 right-0 h-full w-80 bg-gray-900 z-40 transform transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "translate-x-full"}`}>
        <div className="p-6 border-b border-gray-800 flex justify-between items-center">
          <h2 className="text-xl font-bold">Settings</h2>
          <button onClick={() => setSidebarOpen(false)}>
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div className="p-6">
          {/* Profile Settings */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Settings
            </h3>
            <button
              onClick={() => setShowEditProfile(true)}
              className="w-full bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Profile
            </button>
          </div>
          
          {/* Account Settings */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Account Settings
            </h3>
            <button
              onClick={() => setShowAccountSettings(true)}
              className="w-full bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Account & Security
            </button>
          </div>
          
          {/* Creator Dashboard */}
          {isOwner && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Creator Tools
              </h3>
              {profile.isContentCreator || profile.isMusician ? (
                <Link
                  to="/dashboard"
                  className="w-full bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded flex items-center justify-center gap-2 block text-center"
                >
                  <TrendingUp className="w-4 h-4" />
                  Creator Dashboard
                </Link>
              ) : (
                <Link
                  to="/verify"
                  className="w-full bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center justify-center gap-2 block text-center"
                >
                  <Award className="w-4 h-4" />
                  Get Verified
                </Link>
              )}
            </div>
          )}
          
          {/* Logout */}
          <div>
            <button
              onClick={logout}
              className="w-full bg-red-600 hover:bg-red-700 px-4 py-2 rounded flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
      
      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gray-900 bg-opacity-90 backdrop-blur-md border-b border-gray-800">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-blue-400 font-bold text-xl">MintZa</Link>
          </div>
          
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-gray-800 rounded-full">
              <Search className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-full">
              <Bell className="w-5 h-5" />
            </button>
            {isOwner && (
              <button 
                onClick={() => setSidebarOpen(true)}
                className="p-2 hover:bg-gray-800 rounded-full"
              >
                <Settings className="w-5 h-5" />
              </button>
            )}
            <div className="w-8 h-8 rounded-full bg-gray-700 overflow-hidden">
              <img 
                src={currentUser?.profilePicture || "/default-avatar.png"} 
                alt={currentUser?.displayName}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </header>
      
      {/* Cover Photo */}
      <div className="relative h-48 md:h-64 bg-gray-800">
        <img
          src={profile.coverPhoto || "/default-cover.jpg"}
          alt="Cover"
          className="w-full h-full object-cover"
        />
        
        {isOwner && (
          <button
            onClick={() => coverPhotoRef.current?.click()}
            className="absolute bottom-4 right-4 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
          >
            <Camera className="w-5 h-5" />
          </button>
        )}
        
        <input
          ref={coverPhotoRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files[0] && uploadCoverPhoto(e.target.files[0])}
        />
      </div>
      
      {/* Profile Info */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Profile Picture and Basic Info */}
          <div className="flex flex-col items-center md:items-start">
            <div className="relative -mt-16 mb-4">
              <div
                onClick={() => stories.length > 0 && openStories()}
                className={`w-32 h-32 rounded-full p-1 cursor-pointer ${
                  stories.length > 0 ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500" : ""
                }`}
              >
                <img
                  src={profile.profilePicture || "/default-avatar.png"}
                  alt={profile.displayName}
                  className="w-full h-full rounded-full border-4 border-black object-cover"
                />
              </div>
              
              {isOwner && (
                <button
                  onClick={() => profilePicRef.current?.click()}
                  className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full"
                >
                  <Camera className="w-4 h-4" />
                </button>
              )}
              
              <input
                ref={profilePicRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files[0] && uploadProfilePic(e.target.files[0])}
              />
            </div>
            
            <div className="text-center md:text-left">
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <h1 className="text-2xl font-bold">{profile.displayName}</h1>
                {profile.verified && <Verified className="w-5 h-5 text-blue-400" />}
                {profile.isContentCreator && (
                  <span className="bg-purple-600 text-xs px-2 py-1 rounded-full">Creator</span>
                )}
                {profile.isMusician && (
                  <span className="bg-green-600 text-xs px-2 py-1 rounded-full">Musician</span>
                )}
              </div>
              
              {!isBanned && (
  <p className="text-gray-400">@{profile.username}</p>
)}
              
              {profile.bio && (
                <p className="mt-2 max-w-md">{profile.bio}</p>
              )}
              
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-400 justify-center md:justify-start">
                {profile.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </span>
                )}
                {profile.website && (
                  <a 
                    href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-400 hover:underline"
                  >
                    <LinkIcon className="w-4 h-4" />
                    {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>
              
              <div className="flex items-center gap-4 mt-4 text-sm justify-center md:justify-start">
                <button
  onClick={() => navigate(`/${profile.username}/followers`)}
  className="flex items-center gap-1 hover:underline"
>
  <span className="font-semibold">{profile.followersCount}</span>
  <span className="text-gray-400">Followers</span>
</button>
              </div>
              
              <div className="flex gap-2 mt-4 justify-center md:justify-start">
                {isOwner ? (
                  <>
                    <button
                      onClick={() => setShowEditProfile(true)}
                      className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center gap-2"
                    >
                      <Edit className="w-4 h-4" />
                      Edit Profile
                    </button>
                    <button
                      onClick={copyProfileLink}
                      className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center gap-2"
                    >
                      <Copy className="w-4 h-4" />
                      Share
                    </button>
                  </>
                ) : (
                  <>
                    {profile.isFollowing ? (
                      <button
                        onClick={handleUnfollow}
                        className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center gap-2"
                      >
                        <UserMinus className="w-4 h-4" />
                        Following
                      </button>
                    ) : (
                      <button
                        onClick={handleFollow}
                        className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center gap-2"
                      >
                        <UserPlus className="w-4 h-4" />
                        Follow
                      </button>
                    )}
                    <button className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
          
          {/* Stats */}
          <div className="flex-1 grid grid-cols-3 gap-4 mt-6 md:mt-0">
            <div className="bg-gray-800 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold">{videos.length}</div>
              <div className="text-gray-400 text-sm">Videos</div>
            </div>
            <div className="bg-gray-800 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold">{shorts.length}</div>
              <div className="text-gray-400 text-sm">Shorts</div>
            </div>
            <div className="bg-gray-800 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold">{music.length}</div>
              <div className="text-gray-400 text-sm">Music</div>
            </div>
          </div>
        </div>
        
        {/* Stories */}
        {stories.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold mb-4">Stories</h2>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {stories.map((story, index) => (
                <div
                  key={story.id}
                  onClick={() => openStories(index)}
                  className="flex-shrink-0 cursor-pointer"
                >
                  <div className={`w-20 h-20 rounded-full p-0.5 ${
                    index === activeStoryIndex 
                      ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500" 
                      : "bg-gray-700"
                  }`}>
                    <img
                      src={story.thumbnail || story.media}
                      alt="Story"
                      className="w-full h-full rounded-full border-2 border-black object-cover"
                    />
                  </div>
                  <p className="text-xs text-center mt-1 truncate w-20">
                    {new Date(story.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Highlights */}
        {highlights.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold mb-4">Highlights</h2>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  onClick={() => openStories(0)}
                  className="flex-shrink-0 cursor-pointer"
                >
                  <div className="w-20 h-20 rounded-full p-0.5 bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500">
                    <img
                      src={highlight.cover}
                      alt={highlight.title}
                      className="w-full h-full rounded-full border-2 border-black object-cover"
                    />
                  </div>
                  <p className="text-xs text-center mt-1 truncate w-20">
                    {highlight.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Tabs */}
        <div className="mt-8 border-b border-gray-800">
          <div className="flex gap-8 overflow-x-auto">
            {[
              { id: "videos", label: "Videos", icon: Grid },
              { id: "shorts", label: "Shorts", icon: Play },
              { id: "music", label: "Music", icon: Music },
              { id: "reposts", label: "Reposts", icon: Repeat },
              { id: "likes", label: "Likes", icon: Heart }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id 
                    ? "border-white text-white" 
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        
        {/* Content Grid */}
        <div className="mt-6">
          {canViewPrivate ? (
            getContentForTab().length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {getContentForTab().map((item, index) => renderContentItem(item, index))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <div className="flex justify-center mb-4">
                  {activeTab === "videos" && <Grid className="w-12 h-12" />}
                  {activeTab === "shorts" && <Play className="w-12 h-12" />}
                  {activeTab === "music" && <Music className="w-12 h-12" />}
                  {activeTab === "reposts" && <Repeat className="w-12 h-12" />}
                  {activeTab === "likes" && <Heart className="w-12 h-12" />}
                </div>
                <p className="text-lg">No {activeTab} yet</p>
                {isOwner && (
                  <p className="mt-2">
                    {activeTab === "videos" && "Upload your first video to get started"}
                    {activeTab === "shorts" && "Create your first short to get started"}
                    {activeTab === "music" && "Upload your first music to get started"}
                    {activeTab === "reposts" && "Repost content you like"}
                    {activeTab === "likes" && "Like content to see it here"}
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Lock className="w-12 h-12 mx-auto mb-4" />
              <p className="text-lg">This account's content is private</p>
              <p className="mt-2">Only content creators and musicians can view</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Story Viewer Modal */}
      {showStoryViewer && stories[activeStoryIndex] && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bar */}
          <div className="flex gap-1 p-4">
            {stories.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full ${
                  index < activeStoryIndex 
                    ? "bg-white" 
                    : index === activeStoryIndex 
                      ? "bg-white animate-pulse" 
                      : "bg-gray-600"
                }`}
              />
            ))}
          </div>
          
          {/* Story Content */}
          <div className="flex-1 relative">
            <img
              src={stories[activeStoryIndex].mediaUrl || stories[activeStoryIndex].media}
              alt="Story"
              className="w-full h-full object-contain"
            />
            
            {/* User Info */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <img
                src={profile.profilePicture}
                alt={profile.displayName}
                className="w-10 h-10 rounded-full border-2 border-white object-cover"
              />
              <div>
                <p className="font-semibold">{profile.displayName}</p>
                <p className="text-xs text-gray-300">
                  {new Date(stories[activeStoryIndex].createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            
            {/* Navigation */}
            <button
              onClick={prevStory}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
              disabled={activeStoryIndex === 0}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            
            <button
              onClick={nextStory}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
              disabled={activeStoryIndex === stories.length - 1}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            
            {/* Close Button */}
            <button
              onClick={() => {
                setShowStoryViewer(false);
                setActiveStoryIndex(null);
              }}
              className="absolute top-4 right-4 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          
          {/* Reactions */}
          <div className="p-4 flex justify-around text-2xl">
            {STORY_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => reactToStory(emoji)}
                className="transform transition-transform hover:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Edit Profile Modal */}
      {showEditProfile && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Edit Profile</h2>
              <button onClick={() => setShowEditProfile(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Bio</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  rows={3}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Location</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Website</label>
                <input
                  type="text"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowEditProfile(false)}
                className="flex-1 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded"
              >
                Cancel
              </button>
              <button
                onClick={updateProfile}
                className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Account Settings Modal */}
      {showAccountSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Account Settings</h2>
              <button onClick={() => setShowAccountSettings(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium mb-1 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              {/* Phone */}
              <div>
                <label className="block text-sm font-medium mb-1 flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Phone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>
              
              {/* Password */}
              <div>
                <label className="block text-sm font-medium mb-1 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Change Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500 mb-2"
                />
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500 mb-2 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 focus:outline-none focus:border-blue-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              {/* 2FA */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span className="text-sm font-medium">Two-Factor Authentication</span>
                </div>
                <button
                  onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    twoFactorEnabled ? "bg-blue-600" : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      twoFactorEnabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
              
              {/* Private Account */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {accountPrivate ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  <span className="text-sm font-medium">Private Account</span>
                </div>
                <button
                  onClick={() => setAccountPrivate(!accountPrivate)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    accountPrivate ? "bg-blue-600" : "bg-gray-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      accountPrivate ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAccountSettings(false)}
                className="flex-1 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded"
              >
                Cancel
              </button>
              <button
                onClick={updateAccountSettings}
                className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* COPY TOAST */}
      {copied && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-gray-800 px-4 py-2 rounded text-sm">
          Profile link copied
        </div>
      )}
    </div>
  );
}
