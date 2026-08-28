import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect, useState, useRef, useCallback } from "react";
import FollowButton from '../components/FollowButton';
import MessageButton from '../components/MessageButton';

import { BACKEND } from "../utils/api";
import {
  Play,
  Eye,
  Repeat,
  User,
  Verified,
  MapPin,
  Link as LinkIcon,
  Copy,
  MessageSquare,
  Grid,
  Music,
  Heart,
  ChevronLeft,
  Share,
  Search,
  Bell,
  X,
  MoreVertical,
  Lock
} from "lucide-react";

const STORY_REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];
const STORY_DURATION = 5000;

const getToken = () => localStorage.getItem("mintza_token");
const getAuthHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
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

  const isOwner = profile?.isSelf || false;
  const isBanned = profile?.banned;
  const isBlocked = profile?.blockedByViewer || profile?.viewerBlockedUser;
  const canViewPrivate = isOwner || profile?.isPrivate === false || profile?.isFollowing;

  // Fetch profile data
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${BACKEND}/api/users/${username}`, { headers });
      const data = await res.json();

      console.log("Profile API response:", data);

      if (!res.ok) {
        setError(data.error || "User not found");
        return;
      }

      // Backend returns: { user: {...}, stories: [...], videos: [...], ... }
      const user = data.user || data.data || data;
      
      if (!user || !user.username) {
        setError("Invalid response from server");
        return;
      }

      // Set isSelf if not provided by backend
      if (user.isSelf === undefined) {
        const tokenData = JSON.parse(localStorage.getItem("mintza_user") || "{}");
        user.isSelf = tokenData.id === user.id || tokenData.username === user.username;
      }

      setProfile(user);
      
      // FIX: Always use data.* for content arrays (they're at root level, NOT inside user object)
      setStories(data.stories || []);
      setHighlights(data.highlights || []);

      const canSeeContent = !user.isPrivate || user.isSelf || user.isFollowing;
      
      if (canSeeContent) {
        console.log("Setting content:", {
          videos: data.videos?.length,
          shorts: data.shorts?.length,
          music: data.music?.length,
          reposts: data.reposts?.length,
          likes: data.likes?.length
        });
        
        setVideos(data.videos || []);
        setShorts(data.shorts || []);
        setMusic(data.music || []);
        setReposts(data.reposts || []);
        setLikes(data.likes || []);
      } else {
        setVideos([]);
        setShorts([]);
        setMusic([]);
        setReposts([]);
        setLikes([]);
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Story auto-advance
  useEffect(() => {
    if (activeStoryIndex !== null && stories[activeStoryIndex]) {
      storyTimer.current = setTimeout(() => {
        nextStory();
      }, STORY_DURATION);
    }
    return () => clearTimeout(storyTimer.current);
  }, [activeStoryIndex, stories]);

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

  const handleFollowChange = (isFollowing) => {
    setProfile((prev) => ({
      ...prev,
      isFollowing: isFollowing,
      followersCount: (prev.followersCount || 0) + (isFollowing ? 1 : -1),
    }));

    // If following a public account, refetch content
    if (isFollowing && profile.isPrivate) {
      fetchProfile();
    }

    // If unfollowing a private account, clear content
    if (!isFollowing && profile.isPrivate) {
      setVideos([]);
      setShorts([]);
      setMusic([]);
      setReposts([]);
      setLikes([]);
    }
  };

  const openStories = (index = 0) => {
    setActiveStoryIndex(index);
    setShowStoryViewer(true);
  };

  const reactToStory = async (emoji) => {
    const token = getToken();
    if (!token) return;
    try {
      const story = stories[activeStoryIndex];
      if (!story) return;

      await fetch(`${BACKEND}/api/stories/${story.id}/react`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ emoji }),
      });

      const updatedStories = [...stories];
      const storyIndex = updatedStories.findIndex((s) => s.id === story.id);

      if (storyIndex !== -1) {
        if (!updatedStories[storyIndex].reactions) {
          updatedStories[storyIndex].reactions = [];
        }
        const existingReaction = updatedStories[storyIndex].reactions.find(
          (r) => r.userId === profile?.id
        );
        if (existingReaction) {
          existingReaction.emoji = emoji;
        } else {
          updatedStories[storyIndex].reactions.push({
            userId: profile?.id,
            emoji,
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

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center px-4">
        <User className="w-16 h-16 mb-4 text-gray-500" />
        <h1 className="text-2xl font-bold mb-2">{error}</h1>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-blue-400 hover:text-blue-300"
        >
          Go back
        </button>
      </div>
    );
  }

  // Banned state
  if (isBanned) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-2xl font-bold mb-2">User Not Found</h1>
        <p className="text-gray-400">
          This user is not available due to a community guidelines violation.
        </p>
      </div>
    );
  }

  // Blocked state
  if (isBlocked) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white">
        <User className="w-16 h-16 mb-4 text-gray-500" />
        <h1 className="text-2xl font-bold">User not found</h1>
        <p className="text-gray-400 mt-2">
          You can't view this profile due to privacy restrictions.
        </p>
      </div>
    );
  }

  // Loading state
  if (loading || !profile) {
    return (
      <div className="flex justify-center items-center h-screen bg-black">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  const sortedReposts = [...reposts].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const getContentForTab = () => {
    switch (activeTab) {
      case "videos": return videos;
      case "shorts": return shorts;
      case "music": return music;
      case "reposts": return sortedReposts;
      case "likes": return likes;
      default: return [];
    }
  };

  const renderContentItem = (item, index) => {
    const isRepost = activeTab === "reposts";
    const isMusic = activeTab === "music";
    const originalVideo = isRepost ? item.originalVideo : item;

    if (!originalVideo && !isMusic) return null;

    const thumbnail =
      originalVideo?.thumbnail_url ||
      originalVideo?.thumbnail ||
      item.thumbnail ||
      item.poster;
    const itemTitle = originalVideo?.title || item.title || "Untitled";
    const itemViews = originalVideo?.views || item.views || 0;
    const itemDuration = originalVideo?.duration || item.duration || "";
    const itemDate = originalVideo?.created_at || originalVideo?.createdAt || item.createdAt;
    const itemId = originalVideo?.id || item.id || item._id || index;
    const isShort =
      originalVideo?.is_short ||
      originalVideo?.isShort ||
      activeTab === "shorts";

    return (
      <div key={itemId} className="relative group break-inside-avoid mb-4">
        <div
          className={`bg-gray-800 rounded-lg overflow-hidden cursor-pointer relative ${
            isShort ? "aspect-[9/16]" : "aspect-video"
          }`}
          onClick={() => {
            if (isMusic) {
              // Handle music click - could open player
              return;
            }
            navigate(
              isShort
                ? `/shorts/${itemId}`
                : `/watch/${itemId}`
            );
          }}
        >
          <img
            src={thumbnail || `https://picsum.photos/seed/${itemId}/640/360`}
            alt={itemTitle}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.src = `https://picsum.photos/seed/${itemId}/640/360`;
            }}
          />

          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
            <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-all drop-shadow-lg" />
          </div>

          {itemDuration && (
            <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-medium">
              {itemDuration}
            </div>
          )}

          {itemViews > 0 && (
            <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {itemViews > 1000
                ? `${(itemViews / 1000).toFixed(1)}K`
                : itemViews}
            </div>
          )}

          {isShort && (
            <div className="absolute top-2 left-2 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
              Short
            </div>
          )}

          {isMusic && (
            <div className="absolute top-2 left-2 bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase flex items-center gap-1">
              <Music className="w-3 h-3" />
              Music
            </div>
          )}
        </div>

        {isRepost && (
          <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1 z-10">
            <Repeat className="w-3 h-3" />
            Repost
          </div>
        )}

        {isRepost && item.pinned && (
          <div className="absolute top-2 right-2 bg-yellow-500 text-black text-xs px-2 py-1 rounded font-bold z-10">
            📌 Pinned
          </div>
        )}

        {isRepost && originalVideo?.originalUser && (
          <div className="mt-1 px-1">
            <p className="text-xs text-gray-500">
              From @{originalVideo.originalUser.username || originalVideo.originalUser.displayName}
            </p>
          </div>
        )}

        <div className="mt-2 px-1">
          <h3 className="text-sm font-medium truncate">{itemTitle}</h3>
          <p className="text-xs text-gray-400">
            {itemViews > 1000
              ? `${(itemViews / 1000).toFixed(1)}K`
              : itemViews}{" "}
            views
            {itemDate && (
              <>
                {" "}•{" "}
                {new Date(itemDate).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </>
            )}
          </p>
        </div>
      </div>
    );
  };

  const formatCount = (n) => {
    if (!n) return "0";
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return n.toString();
  };

  // Hide likes tab for non-owners
  const visibleTabs = [
    { id: "videos", label: "Videos", icon: Grid },
    { id: "shorts", label: "Shorts", icon: Play },
    { id: "music", label: "Music", icon: Music },
    { id: "reposts", label: "Reposted", icon: Repeat },
    ...(isOwner ? [{ id: "likes", label: "Liked", icon: Heart }] : []),
  ];

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      {/* ═══════ STICKY HEADER ═══════ */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-gray-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-800 rounded-full transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">
                {profile.display_name || profile.displayName || profile.username}
              </span>
              {profile.verified && (
                <Verified className="w-5 h-5 text-blue-400" />
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button className="p-2 hover:bg-gray-800 rounded-full transition-colors">
              <Search className="w-5 h-5 text-gray-400" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-full transition-colors">
              <Bell className="w-5 h-5 text-gray-400" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-full transition-colors">
              <MoreVertical className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
      </header>

      {/* ═══════ COVER PHOTO ═══════ */}
      <div className="h-48 md:h-64 bg-gray-800 w-full">
        {profile.coverPhoto || profile.cover_url ? (
          <img
            src={profile.coverPhoto || profile.cover_url}
            alt="Cover"
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900" />
        )}
      </div>

      {/* ═══════ PROFILE INFO ═══════ */}
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left Column - Avatar & Info */}
          <div className="flex flex-col items-center md:items-start flex-shrink-0 w-full md:w-auto">
            {/* Avatar */}
            <div className="relative -mt-16 mb-4">
              <div
                onClick={() => stories.length > 0 && openStories()}
                className={`w-32 h-32 rounded-full p-1 cursor-pointer relative ${
                  stories.length > 0
                    ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500"
                    : ""
                }`}
              >
                <img
                  src={
                    profile.profilePicture ||
                    profile.profile_url ||
                    profile.avatar ||
                    "/default-avatar.png"
                  }
                  alt={profile.displayName || profile.username}
                  className="w-full h-full rounded-full border-4 border-black object-cover bg-gray-800"
                  onError={(e) => {
                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      profile.username
                    )}&background=3a3a3a&color=f1f1f1&size=256`;
                  }}
                />
              </div>
            </div>

            {/* Name & Badges */}
            <div className="text-center md:text-left w-full">
              <h1 className="text-2xl font-bold flex flex-col sm:flex-row items-center gap-2 justify-center md:justify-start">
                {profile.display_name || profile.displayName || profile.username}
                <div className="flex gap-1">
                  {profile.verified && (
                    <Verified className="w-5 h-5 text-blue-400" />
                  )}
                  {profile.isContentCreator && (
                    <span className="bg-purple-600 text-xs px-2 py-0.5 rounded-full font-bold">
                      Creator
                    </span>
                  )}
                  {profile.isMusician && (
                    <span className="bg-green-600 text-xs px-2 py-0.5 rounded-full font-bold">
                      Musician
                    </span>
                  )}
                </div>
              </h1>

              <p className="text-gray-400 text-sm mb-2">
                @{profile.username}
              </p>

              {/* Bio */}
              {profile.bio && (
                <p className="text-sm text-gray-200 max-w-lg whitespace-pre-wrap mb-3">
                  {profile.bio}
                </p>
              )}

              {/* Location & Website */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-400 justify-center md:justify-start mb-4">
                {profile.location && (
                  <span className="flex items-center gap-1 hover:text-white transition">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </span>
                )}
                {profile.website && (
                  <a
                    href={
                      profile.website.startsWith("http")
                        ? profile.website
                        : `https://${profile.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-400 hover:underline transition"
                  >
                    <LinkIcon className="w-4 h-4" />
                    {profile.website.replace(/^https?:\/\//, "")}
                  </a>
                )}
              </div>

              {/* ═══════ FOLLOWERS / FOLLOWING COUNTS ═══════ */}
              <div className="flex items-center justify-center md:justify-start gap-6 mb-5">
                <button
                  onClick={() => navigate(`/following/${profile.id || profile.user_id}`)}
                  className="text-center hover:opacity-80 transition-opacity group"
                >
                  <p className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">
                    {profile.followingCount || profile.following_count || 0}
                  </p>
                  <p className="text-xs text-gray-500">Following</p>
                </button>

                <div className="w-px h-8 bg-gray-800" />

                <button
                  onClick={() => navigate(`/followers/${profile.id || profile.user_id}`)}
                  className="text-center hover:opacity-80 transition-opacity group"
                >
                  <p className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">
                    {profile.followersCount || profile.followers_count || 0}
                  </p>
                  <p className="text-xs text-gray-500">Followers</p>
                </button>
              </div>

              {/* ═══════ ACTION BUTTONS ═══════ */}
              <div className="flex gap-2 justify-center md:justify-start w-full max-w-md">
                {isOwner ? (
                  <button
                    onClick={() => navigate("/settings/edit-profile")}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 px-4 py-2.5 rounded-xl font-semibold transition text-sm border border-gray-700"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    <FollowButton
                      userId={profile.id || profile.user_id}
                      variant="profile"
                      onFollowChange={handleFollowChange}
                    />
                    <MessageButton
                      userId={profile.id || profile.user_id}
                      username={profile.username}
                      variant="profile"
                    />
                    <button
                      onClick={copyProfileLink}
                      className="px-4 py-3 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 transition-colors"
                      title="Share Profile"
                    >
                      <Share className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Stats Grid */}
          <div className="flex-1 w-full mt-6 md:mt-0">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center hover:border-gray-700 transition">
                <div className="text-2xl font-bold text-white">
                  {videos.length}
                </div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mt-1">
                  Videos
                </div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center hover:border-gray-700 transition">
                <div className="text-2xl font-bold text-white">
                  {shorts.length}
                </div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mt-1">
                  Shorts
                </div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center hover:border-gray-700 transition">
                <div className="text-2xl font-bold text-white">
                  {music.length}
                </div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold mt-1">
                  Music
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════ STORIES TRAY ═══════ */}
        {stories.length > 0 && (
          <div className="mt-8 border-t border-gray-800 pt-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span>Stories</span>
              <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full text-gray-400">
                {stories.length}
              </span>
            </h2>
            <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
              {stories.map((story, index) => (
                <div
                  key={story.id}
                  onClick={() => openStories(index)}
                  className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
                >
                  <div
                    className={`w-20 h-20 rounded-full p-[2px] transition-transform transform group-hover:scale-105 ${
                      index === activeStoryIndex
                        ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500"
                        : "bg-gray-700"
                    }`}
                  >
                    <div className="w-full h-full rounded-full border-2 border-black overflow-hidden">
                      <img
                        src={story.thumbnail || story.media || story.mediaUrl}
                        alt="Story"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-center text-gray-300 w-20 truncate">
                    {story.title ||
                      new Date(story.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══════ HIGHLIGHTS ═══════ */}
        {highlights.length > 0 && (
          <div className="mt-8 border-t border-gray-800 pt-6">
            <h2 className="text-lg font-bold mb-4">Highlights</h2>
            <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
              {highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  onClick={() => openStories(0)}
                  className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
                >
                  <div className="w-20 h-20 rounded-full p-[2px] bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500 transition-transform transform group-hover:scale-105">
                    <div className="w-full h-full rounded-full border-2 border-black overflow-hidden">
                      <img
                        src={highlight.cover}
                        alt={highlight.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-center text-gray-300 w-20 truncate">
                    {highlight.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══════ CONTENT TABS ═══════ */}
        <div className="mt-8 border-b border-gray-800 sticky top-[57px] bg-black z-10">
          <div className="flex gap-6 md:gap-8 overflow-x-auto no-scrollbar">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-4 px-1 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? "border-white text-white"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-semibold text-sm">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ═══════ CONTENT GRID ═══════ */}
        <div className="mt-6 pb-8">
          {canViewPrivate ? (
            getContentForTab().length > 0 ? (
              <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
                {getContentForTab().map((item, index) =>
                  renderContentItem(item, index)
                )}
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500 flex flex-col items-center">
                <div className="bg-gray-900 p-4 rounded-full mb-4">
                  {activeTab === "videos" && (
                    <Grid className="w-8 h-8 text-gray-600" />
                  )}
                  {activeTab === "shorts" && (
                    <Play className="w-8 h-8 text-gray-600" />
                  )}
                  {activeTab === "music" && (
                    <Music className="w-8 h-8 text-gray-600" />
                  )}
                  {activeTab === "reposts" && (
                    <Repeat className="w-8 h-8 text-gray-600" />
                  )}
                  {activeTab === "likes" && (
                    <Heart className="w-8 h-8 text-gray-600" />
                  )}
                </div>
                <p className="text-lg font-medium text-gray-300">
                  No {activeTab} yet
                </p>
                {isOwner ? (
                  <p className="mt-2 text-sm">
                    Upload content to see it here
                  </p>
                ) : (
                  <p className="mt-2 text-sm">
                    Be the first to like their content!
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-20 text-gray-400 flex flex-col items-center">
              <div className="bg-gray-900 p-4 rounded-full mb-4">
                <Lock className="w-8 h-8 text-gray-600" />
              </div>
              <p className="text-lg font-medium">
                This account is private
              </p>
              <p className="mt-2 text-sm">
                Follow this account to see their videos and music.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ═══════ STORY VIEWER MODAL ═══════ */}
      {showStoryViewer && stories[activeStoryIndex] && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bars */}
          <div className="flex gap-1 p-4 absolute top-0 left-0 right-0 z-20">
            {stories.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full overflow-hidden bg-gray-700`}
              >
                {index < activeStoryIndex ? (
                  <div className="h-full bg-white w-full" />
                ) : index === activeStoryIndex ? (
                  <div
                    className="h-full bg-white animate-[width_5s_linear_forwards]"
                    style={{ width: "100%" }}
                  />
                ) : null}
              </div>
            ))}
          </div>

          {/* Story Content */}
          <div className="flex-1 relative flex items-center justify-center bg-black">
            <img
              src={
                stories[activeStoryIndex].mediaUrl ||
                stories[activeStoryIndex].media
              }
              alt="Story"
              className="max-h-full max-w-full object-contain"
            />

            {/* Story Header */}
            <div className="absolute top-12 left-4 flex items-center gap-3 z-20">
              <img
                src={
                  profile.profilePicture ||
                  profile.profile_url ||
                  profile.avatar
                }
                alt={profile.displayName || profile.username}
                className="w-10 h-10 rounded-full border-2 border-white object-cover bg-gray-800"
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    profile.username
                  )}&background=3a3a3a&color=f1f1f1&size=80`;
                }}
              />
              <div>
                <p className="font-semibold text-sm text-shadow">
                  {profile.display_name ||
                  profile.displayName ||
                  profile.username}
                </p>
                <p className="text-xs text-gray-200 text-shadow">
                  {new Date(
                    stories[activeStoryIndex].createdAt
                  ).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {/* Navigation Areas */}
            <button
              onClick={prevStory}
              className="absolute left-0 top-0 bottom-0 w-1/3 z-10"
              disabled={activeStoryIndex === 0}
            />
            <button
              onClick={nextStory}
              className="absolute right-0 top-0 bottom-0 w-1/3 z-10"
              disabled={activeStoryIndex === stories.length - 1}
            />

            {/* Close Button */}
            <button
              onClick={() => {
                setShowStoryViewer(false);
                setActiveStoryIndex(null);
              }}
              className="absolute top-4 right-4 z-20 p-2 bg-black/20 rounded-full hover:bg-black/50 transition"
            >
              <X className="w-6 h-6 text-white" />
            </button>
          </div>

          {/* Reactions Bar */}
          <div className="p-6 pb-8 flex justify-around items-center bg-gradient-to-t from-black/80 to-transparent z-20">
            {STORY_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => reactToStory(emoji)}
                className="text-3xl transform transition-transform hover:scale-125 active:scale-95 drop-shadow-lg"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ═══════ TOAST NOTIFICATION ═══════ */}
      {copied && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-3 rounded-full shadow-2xl flex items-center gap-2 z-50 animate-bounce">
          <Copy className="w-4 h-4" />
          <span className="font-medium">Link copied to clipboard</span>
        </div>
      )}
    </div>
  );
}
