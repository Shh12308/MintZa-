import { useEffect, useState, useContext, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";

const STORY_REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];
const STORY_DURATION = 5000; // 5 seconds per story

export default function ViewProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useContext(UserContext);

  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");

  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [music, setMusic] = useState([]);
  const [reposts, setReposts] = useState([]);

  const [stories, setStories] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [activeStoryIndex, setActiveStoryIndex] = useState(null);
  const storyTimer = useRef(null);

  const [copied, setCopied] = useState(false);

  const isOwner = currentUser?.id === profile?.id;
  const canViewPrivate =
    isOwner || currentUser?.role === "creator" || currentUser?.role === "musician";

  useEffect(() => {
    const fetchProfile = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/users/${username}`);
      const data = await res.json();
      setProfile(data.user);
      setStories(data.stories || []);
      setHighlights(data.highlights || []);

      if (canViewPrivate) {
        setVideos(data.videos || []);
        setShorts(data.shorts || []);
        setMusic(data.music || []);
        setReposts(data.reposts || []);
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

  if (!profile) return <p className="text-center mt-10 text-white">Loading…</p>;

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

  return (
    <div className="min-h-screen bg-black text-white">
      {/* COVER */}
      <div className="w-full h-48 bg-cover bg-center" style={{ backgroundImage: `url(${profile.coverPhoto || "/default-cover.jpg"})` }} />

      {/* HEADER */}
      <div className="px-5 -mt-12">
        <div className="flex items-center gap-4">
          {/* Story avatar */}
          <div
            onClick={() => stories.length && setActiveStoryIndex(0)}
            className={`p-1 rounded-full ${stories.length ? "bg-gradient-to-tr from-pink-500 to-yellow-400" : ""}`}
          >
            <img
              src={profile.profilePicture || "/default-avatar.png"}
              alt="avatar"
              className="w-24 h-24 rounded-full border-4 border-black cursor-pointer"
            />
          </div>

          <div className="flex flex-col">
            <span onClick={handleCopyUsername} className="text-lg font-bold cursor-pointer">@{profile.username}</span>
            <span className="text-gray-300 text-sm">{profile.displayName}</span>
            <span className="text-gray-400 text-xs">{profile.bio || "No bio available"}</span>

            {/* Counts */}
            {canViewPrivate && (
              <div className="flex gap-5 mt-2 text-sm">
                <span>{profile.followersCount} Followers</span>
                <span>{profile.followingCount} Following</span>
                <span>{reposts.length} Reposts</span>
              </div>
            )}

            {profile.isLive && (
              <button onClick={() => navigate(`/watch/${profile.liveStreamId}`)} className="mt-2 bg-red-600 px-3 py-1 rounded font-bold text-sm">🔴 LIVE</button>
            )}
          </div>
        </div>

        {/* ACTIONS */}
        <div className="mt-4 flex gap-3">
          {profile.isFollowing ? (
            <button onClick={handleUnfollow} className="bg-gray-800 px-4 py-1 rounded font-bold">Following</button>
          ) : (
            <button onClick={handleFollow} className="bg-white text-black px-4 py-1 rounded font-bold">Follow</button>
          )}
        </div>

        {/* HIGHLIGHTS */}
        {highlights.length > 0 && (
          <div className="flex gap-4 mt-6 overflow-x-auto">
            {highlights.map((h) => (
              <div key={h.id} className="flex flex-col items-center cursor-pointer" onClick={() => setActiveStoryIndex(0)}>
                <img src={h.cover} className="w-16 h-16 rounded-full border border-gray-600" />
                <span className="text-xs mt-1">{h.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* TABS */}
      <div className="flex justify-center mt-6 border-b border-gray-700">
        {["videos", "shorts", "music", "reposts"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-4 py-2 ${activeTab === tab ? "border-b-2 border-white" : ""}`}>
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* CONTENT */}
      {canViewPrivate ? (
        <div className="p-5 grid grid-cols-3 gap-3">
          {activeTab === "videos" && videos.map(v => <img key={v.id} src={v.thumbnail} className="h-40 w-full object-cover rounded cursor-pointer" onClick={() => navigate(`/watch/${v.id}`)} />)}
          {activeTab === "shorts" && shorts.map(s => <img key={s.id} src={s.thumbnail} className="h-40 w-full object-cover rounded cursor-pointer" onClick={() => navigate(`/shorts/${s.id}`)} />)}
          {activeTab === "music" && music.map(m => (
            <div key={m.id} className="bg-gray-800 rounded p-3 cursor-pointer" onClick={() => navigate(`/music/${m.id}`)}>
              <img src={m.cover} className="h-24 w-full object-cover rounded mb-2" />
              <p className="text-sm font-bold truncate">{m.title}</p>
            </div>
          ))}
          {activeTab === "reposts" && sortedReposts.map(r => {
            const v = r.originalVideo;
            return (
              <div key={r.id} className="relative">
                <img src={v.thumbnail} className="h-32 w-full object-cover rounded cursor-pointer" onClick={() => navigate(`/watch/${v.id}`)} />
                {r.pinned && <div className="absolute top-1 right-1 bg-yellow-500 text-black px-2 text-xs rounded">📌</div>}
                {isOwner && (
                  <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 flex flex-col items-center justify-center gap-2">
                    <button onClick={() => togglePin(r.id)} className="bg-white text-black px-3 py-1 text-xs rounded">{r.pinned ? "Unpin" : "Pin"}</button>
                    <button onClick={() => removeRepost(r.id)} className="bg-red-600 px-3 py-1 text-xs rounded">Remove</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center p-10 text-gray-400">
          This account's content is private. Only content creators and musicians can view.
        </div>
      )}

      {/* STORY MODAL WITH PROGRESS */}
      {activeStoryIndex !== null && stories[activeStoryIndex] && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bars */}
          <div className="flex gap-1 p-2">
            {stories.map((s, i) => (
              <div key={i} className="flex-1 h-1 bg-gray-500 rounded">
                <div
                  className={`h-1 bg-white rounded transition-all duration-[${STORY_DURATION}ms]`}
                  style={{ width: i < activeStoryIndex ? "100%" : i === activeStoryIndex ? "100%" : "0%" }}
                />
              </div>
            ))}
          </div>

          <div className="flex-1 flex items-center justify-center relative">
            <img src={stories[activeStoryIndex].mediaUrl || stories[activeStoryIndex].media} className="max-h-full max-w-full" />

            {/* Click navigation */}
            <div className="absolute inset-0 flex">
              <div className="flex-1 h-full" onClick={prevStory}></div>
              <div className="flex-1 h-full" onClick={nextStory}></div>
            </div>

            <button onClick={() => setActiveStoryIndex(null)} className="absolute top-5 right-5 text-white text-xl">✕</button>
          </div>

          {/* Reactions */}
          <div className="p-4 flex justify-around text-2xl">
            {STORY_REACTIONS.map(e => (
              <button key={e}>{e}</button>
            ))}
          </div>
        </div>
      )}

      {/* COPY TOAST */}
      {copied && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-gray-800 px-4 py-2 rounded text-sm">
          Username copied
        </div>
      )}
    </div>
  );
}
