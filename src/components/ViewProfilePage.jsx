import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { BACKEND } from "../utils/api";
import { useAuth } from "../context/AuthContext";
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

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, loading: authLoading } = useAuth();

  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");
  const [followLoading, setFollowLoading] = useState(false);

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

  const isOwner = currentUser?.id === profile?.id;
  const isBanned = profile?.banned;
  const isBlocked = profile?.blockedByViewer || profile?.viewerBlockedUser;
  const canViewPrivate = isOwner || profile?.isPrivate === false || profile?.isFollowing;

  useEffect(() => {
    if (authLoading) return;

    const fetchProfile = async () => {
      try {
        setError(null);
        const headers = { ...getAuthHeaders() };
        const res = await fetch(`${BACKEND}/api/users/${username}`, { headers });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "User not found");
          return;
        }

        if (!data.user) {
          setError("Invalid response from server");
          return;
        }

        setProfile(data.user);
        setStories(data.stories || []);
        setHighlights(data.highlights || []);

        if (!data.user.isPrivate || isOwner || data.user.isFollowing) {
          setVideos(data.videos || []);
          setShorts(data.shorts || []);
          setMusic(data.music || []);
          setReposts(data.reposts || []);
          setLikes(data.likes || []);
        }
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError("Failed to load profile");
      }
    };

    fetchProfile();
  }, [username, authLoading]);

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

  const handleFollow = async () => {
    if (!currentUser) {
      navigate("/login");
      return;
    }
    try {
      setFollowLoading(true);
      const res = await fetch(`${BACKEND}/api/users/${profile.username}/follow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ followerId: currentUser.id }),
      });
      if (res.ok) {
        setProfile({
          ...profile,
          isFollowing: true,
          followersCount: (profile.followersCount || 0) + 1,
        });
        // If private account, content won't show until owner approves
        if (!profile.isPrivate) {
          // Re-fetch to get the content now that we follow
          const contentRes = await fetch(`${BACKEND}/api/users/${username}`, {
            headers: { ...getAuthHeaders() },
          });
          if (contentRes.ok) {
            const data = await contentRes.json();
            setVideos(data.videos || []);
            setShorts(data.shorts || []);
            setMusic(data.music || []);
            setReposts(data.reposts || []);
            setLikes(data.likes || []);
          }
        }
      } else {
        const data = await res.json().catch(() => ({}));
        console.error("Follow failed:", data.error || "Unknown error");
      }
    } catch (err) {
      console.error("Follow error:", err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleUnfollow = async () => {
    if (!currentUser) return;
    try {
      setFollowLoading(true);
      const res = await fetch(`${BACKEND}/api/users/${profile.username}/unfollow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ followerId: currentUser.id }),
      });
      if (res.ok) {
        setProfile({
          ...profile,
          isFollowing: false,
          followersCount: Math.max(0, (profile.followersCount || 1) - 1),
        });
        // If private account, clear content since we no longer follow
        if (profile.isPrivate) {
          setVideos([]);
          setShorts([]);
          setMusic([]);
          setReposts([]);
          setLikes([]);
        }
      } else {
        const data = await res.json().catch(() => ({}));
        console.error("Unfollow failed:", data.error || "Unknown error");
      }
    } catch (err) {
      console.error("Unfollow error:", err);
    } finally {
      setFollowLoading(false);
    }
  };

  const openStories = (index = 0) => {
    setActiveStoryIndex(index);
    setShowStoryViewer(true);
  };

  const reactToStory = async (emoji) => {
    if (!currentUser) return;
    try {
      const story = stories[activeStoryIndex];
      await fetch(`${BACKEND}/api/stories/${story.id}/react`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ emoji }),
      });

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

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-screen bg-black">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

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

  if (isBanned) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-2xl font-bold mb-2">User Not Found</h1>
        <p className="text-gray-400">This user is not available due to a community guidelines violation.</p>
      </div>
    );
  }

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

  if (!profile) {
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
    const originalVideo = isRepost ? item.originalVideo : item;

    if (!originalVideo) return null;

    return (
      <div key={item.id} className="relative group break-inside-avoid mb-4">
        <div
          className="bg-gray-800 rounded-lg overflow-hidden cursor-pointer relative"
          onClick={() => navigate(originalVideo.type === "short" ? `/shorts/${originalVideo.id}` : `/watch/${originalVideo.id}`)}
        >
          <img
            src={originalVideo.thumbnail}
            alt={originalVideo.title}
            className="w-full h-auto object-cover"
          />

          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
            <Play className="w-12 h-12 text-white opacity-0 group-hover:opacity-100 transition-all drop-shadow-lg" />
          </div>

          <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
            {originalVideo.duration}
          </div>

          <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {originalVideo.views > 1000 ? `${(originalVideo.views / 1000).toFixed(1)}K` : originalVideo.views}
          </div>
        </div>

        {isRepost && (
          <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
            <Repeat className="w-3 h-3" />
            Repost
          </div>
        )}

        {isRepost && item.pinned && (
          <div className="absolute top-2 right-2 bg-yellow-500 text-black text-xs px-2 py-1 rounded font-bold">
            📌 Pinned
          </div>
        )}

        <div className="mt-2 px-1">
          <h3 className="text-sm font-medium truncate">{originalVideo.title}</h3>
          <p className="text-xs text-gray-400">
            {originalVideo.views > 1000 ? `${(originalVideo.views / 1000).toFixed(1)}K` : originalVideo.views} views •
            {new Date(originalVideo.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white pb-20">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-gray-800">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-800 rounded-full md:hidden">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">{profile.displayName}</span>
              {profile.verified && <Verified className="w-5 h-5 text-blue-400" />}
            </div>
            {profile.followersCount != null && (
              <span className="text-sm text-gray-400 hidden sm:block">
                {profile.followersCount} followers
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-gray-800 rounded-full">
              <Search className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-full">
              <Bell className="w-5 h-5" />
            </button>
            <button className="p-2 hover:bg-gray-800 rounded-full">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Cover Photo */}
      <div className="h-48 md:h-64 bg-gray-800 w-full">
        <img
          src={profile.coverPhoto || "/default-cover.jpg"}
          alt="Cover"
          className="w-full h-full object-cover"
        />
      </div>

      {/* Profile Info Container */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Profile Picture and Basic Info */}
          <div className="flex flex-col items-center md:items-start flex-shrink-0">
            <div className="relative -mt-16 mb-4">
              <div
                onClick={() => stories.length > 0 && openStories()}
                className={`w-32 h-32 rounded-full p-1 cursor-pointer relative ${
                  stories.length > 0 ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500" : ""
                }`}
              >
                <img
                  src={profile.profilePicture || "/default-avatar.png"}
                  alt={profile.displayName}
                  className="w-full h-full rounded-full border-4 border-black object-cover"
                />
              </div>
            </div>

            <div className="text-center md:text-left w-full">
              <h1 className="text-2xl font-bold flex flex-col sm:flex-row items-center gap-2 justify-center md:justify-start">
                {profile.displayName}
                <div className="flex gap-1">
                  {profile.verified && <Verified className="w-5 h-5 text-blue-400" />}
                  {profile.isContentCreator && (
                    <span className="bg-purple-600 text-xs px-2 py-0.5 rounded-full font-bold">Creator</span>
                  )}
                  {profile.isMusician && (
                    <span className="bg-green-600 text-xs px-2 py-0.5 rounded-full font-bold">Musician</span>
                  )}
                </div>
              </h1>

              <p className="text-gray-400 text-sm mb-2">@{profile.username}</p>

              {profile.bio && (
                <p className="text-sm text-gray-200 max-w-lg whitespace-pre-wrap mb-3">{profile.bio}</p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-400 justify-center md:justify-start mb-4">
                {profile.location && (
                  <span className="flex items-center gap-1 hover:text-white transition">
                    <MapPin className="w-4 h-4" />
                    {profile.location}
                  </span>
                )}
                {profile.website && (
                  <a
                    href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-400 hover:underline transition"
                  >
                    <LinkIcon className="w-4 h-4" />
                    {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>

              {/* Follower Counts */}
              <div className="flex gap-6 mb-6 justify-center md:justify-start">
                <button className="flex items-center gap-1 hover:text-white text-gray-400 transition text-sm">
                  <span className="text-white font-bold text-lg">{profile.followingCount || 0}</span>
                  <span>Following</span>
                </button>
                <button
                  onClick={() => navigate(`/${profile.username}/followers`)}
                  className="flex items-center gap-1 hover:text-white text-gray-400 transition text-sm"
                >
                  <span className="text-white font-bold text-lg">{profile.followersCount || 0}</span>
                  <span>Followers</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 justify-center md:justify-start w-full max-w-md">
                {isOwner ? (
                  <button
                    onClick={() => navigate("/settings/edit-profile")}
                    className="flex-1 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg font-semibold transition text-sm border border-gray-700"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {profile.isFollowing ? (
                      <button
                        onClick={handleUnfollow}
                        disabled={followLoading}
                        className="flex-1 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-semibold transition text-sm border border-gray-700"
                      >
                        {followLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-400"></span>
                            Unfollowing...
                          </span>
                        ) : (
                          "Following"
                        )}
                      </button>
                    ) : (
                      <button
                        onClick={handleFollow}
                        disabled={followLoading}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 rounded-lg font-semibold transition text-sm"
                      >
                        {followLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></span>
                            Following...
                          </span>
                        ) : (
                          "Follow"
                        )}
                      </button>
                    )}
                    <Link
                      to="/chat"
                      className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg transition text-sm border border-gray-700 inline-flex items-center justify-center"
                      title="Message"
                    >
                      <MessageSquare className="w-5 h-5" />
                    </Link>
                    <button
                      onClick={copyProfileLink}
                      className="bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-lg transition text-sm border border-gray-700 inline-flex items-center justify-center"
                      title="Share Profile"
                    >
                      <Share className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="flex-1 w-full">
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center hover:border-gray-700 transition">
                <div className="text-xl font-bold text-white">{videos.length}</div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold">Videos</div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center hover:border-gray-700 transition">
                <div className="text-xl font-bold text-white">{shorts.length}</div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold">Shorts</div>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-3 text-center hover:border-gray-700 transition">
                <div className="text-xl font-bold text-white">{music.length}</div>
                <div className="text-gray-400 text-xs uppercase tracking-wider font-bold">Music</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stories Tray */}
        {stories.length > 0 && (
          <div className="mt-8 border-t border-gray-800 pt-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span>Stories</span>
              <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full text-gray-400">{stories.length}</span>
            </h2>
            <div className="flex gap-6 overflow-x-auto pb-4 no-scrollbar">
              {stories.map((story, index) => (
                <div
                  key={story.id}
                  onClick={() => openStories(index)}
                  className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
                >
                  <div className={`w-20 h-20 rounded-full p-[2px] transition-transform transform group-hover:scale-105 ${
                    index === activeStoryIndex
                      ? "bg-gradient-to-tr from-pink-500 via-purple-500 to-yellow-500"
                      : "bg-gray-700"
                  }`}>
                    <div className="w-full h-full rounded-full border-2 border-black overflow-hidden">
                      <img
                        src={story.thumbnail || story.media}
                        alt="Story"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-center text-gray-300 w-20 truncate">
                    {new Date(story.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Highlights */}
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

        {/* Tabs */}
        <div className="mt-8 border-b border-gray-800 sticky top-16 bg-black z-10">
          <div className="flex gap-8 overflow-x-auto no-scrollbar">
            {[
              { id: "videos", label: "Videos", icon: Grid },
              { id: "shorts", label: "Shorts", icon: Play },
              { id: "music", label: "Music", icon: Music },
              { id: "reposts", label: "Reposted", icon: Repeat },
              { id: "likes", label: "Liked", icon: Heart }
            ].map((tab) => (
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
                <span className="font-semibold">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content Grid */}
        <div className="mt-6">
          {canViewPrivate ? (
            getContentForTab().length > 0 ? (
              <div className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4">
                {getContentForTab().map((item, index) => renderContentItem(item, index))}
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500 flex flex-col items-center">
                <div className="bg-gray-900 p-4 rounded-full mb-4">
                  {activeTab === "videos" && <Grid className="w-8 h-8 text-gray-600" />}
                  {activeTab === "shorts" && <Play className="w-8 h-8 text-gray-600" />}
                  {activeTab === "music" && <Music className="w-8 h-8 text-gray-600" />}
                  {activeTab === "reposts" && <Repeat className="w-8 h-8 text-gray-600" />}
                  {activeTab === "likes" && <Heart className="w-8 h-8 text-gray-600" />}
                </div>
                <p className="text-lg font-medium text-gray-300">No {activeTab} yet</p>
                {isOwner ? (
                  <p className="mt-2 text-sm">Upload content to see it here</p>
                ) : (
                  <p className="mt-2 text-sm">Be the first to like their content!</p>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-20 text-gray-400 flex flex-col items-center">
              <div className="bg-gray-900 p-4 rounded-full mb-4">
                <Lock className="w-8 h-8 text-gray-600" />
              </div>
              <p className="text-lg font-medium">This account is private</p>
              <p className="mt-2 text-sm">Follow this account to see their videos and music.</p>
            </div>
          )}
        </div>
      </div>

      {/* Story Viewer Modal */}
      {showStoryViewer && stories[activeStoryIndex] && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bar */}
          <div className="flex gap-1 p-4 absolute top-0 left-0 right-0 z-20">
            {stories.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full overflow-hidden bg-gray-700 ${
                  index === activeStoryIndex ? "bg-white" : ""
                }`}
              >
                {index === activeStoryIndex && (
                  <div className="h-full bg-white animate-[width_5s_linear_forwards]" style={{ width: '100%' }}></div>
                )}
              </div>
            ))}
          </div>

          {/* Story Content */}
          <div className="flex-1 relative flex items-center justify-center bg-black">
            <img
              src={stories[activeStoryIndex].mediaUrl || stories[activeStoryIndex].media}
              alt="Story"
              className="max-h-full max-w-full object-contain"
            />

            <div className="absolute top-12 left-4 flex items-center gap-3 z-20">
              <img
                src={profile.profilePicture}
                alt={profile.displayName}
                className="w-10 h-10 rounded-full border-2 border-white object-cover"
              />
              <div>
                <p className="font-semibold text-sm text-shadow">{profile.displayName}</p>
                <p className="text-xs text-gray-200 text-shadow">
                  {new Date(stories[activeStoryIndex].createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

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

      {/* Toast Notification */}
      {copied && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-white text-black px-6 py-3 rounded-full shadow-2xl flex items-center gap-2 z-50 animate-bounce">
          <Copy className="w-4 h-4" />
          <span className="font-medium">Link copied to clipboard</span>
        </div>
      )}
    </div>
  );
}
