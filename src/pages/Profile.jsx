import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { UserContext } from "../context/UserContext";

const API = import.meta.env.VITE_BACKEND_URL;

const STORY_REACTIONS = ["❤️", "😂", "😮", "🔥", "👏"];

export default function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { currentUser, accounts, switchAccount, addAccount } =
    useContext(UserContext);

  const [reposts, setReposts] = useState([]);
  // Remove unused pinnedReposts state
  // const [pinnedReposts, setPinnedReposts] = useState([]);
  const [profile, setProfile] = useState(null);
  const [stories, setStories] = useState([]);
  const [highlights, setHighlights] = useState([]);

  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);

  const [activeTab, setActiveTab] = useState("videos");

  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [showAddStory, setShowAddStory] = useState(false);
  // Remove unused showHighlights state
  // const [showHighlights, setShowHighlights] = useState(false);
  // Remove unused showFollowers state
  // const [showFollowers, setShowFollowers] = useState(false);
  // Remove unused showFollowing state
  // const [showFollowing, setShowFollowing] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);

  /* ================= FETCH PROFILE ================= */
  useEffect(() => {
    async function load() {
      const res = await fetch(`${API}/api/users/${username}`);
      const data = await res.json();

      setProfile(data.user);
      setStories(data.stories || []);
      setHighlights(data.highlights || []);
      setFollowers(data.followers || []);
      setFollowing(data.following || []);
    }
    load();
  }, [username]);

  if (!profile) {
    return <div className="text-center mt-20 text-white">Loading…</div>;
  }

  const isOwner = currentUser?.id === profile.id;

  const sortedReposts = [...reposts].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const togglePin = async (repostId) => {
    await fetch(`${API}/api/reposts/${repostId}/pin`, { method: "POST" });
    setReposts(prev =>
      prev.map(r => r.id === repostId ? { ...r, pinned: !r.pinned } : r)
    );
  };

  const removeRepost = async (repostId) => {
    await fetch(`${API}/api/reposts/${repostId}`, { method: "DELETE" });
    setReposts(prev => prev.filter(r => r.id !== repostId));
  };

  /* ================= STORY ACTIONS ================= */
  const openStories = (index = 0) => {
    setCurrentStoryIndex(index);
    setShowStoryViewer(true);
  };

  const reactToStory = async (emoji) => {
    const story = stories[currentStoryIndex];
    await fetch(`${API}/api/stories/${story.id}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
  };

  /* ================= UI ================= */
  return (
    <div className="min-h-screen bg-black text-white">
      {/* COVER */}
      <div
        className="h-48 bg-cover bg-center"
        style={{ backgroundImage: `url(${profile.coverPhoto || "/cover.jpg"})` }}
      />

      {/* HEADER */}
      <div className="-mt-12 px-6 flex gap-5">
        <div
          onClick={() => stories.length && openStories()}
          className={`w-24 h-24 rounded-full p-[3px] ${
            stories.length ? "bg-gradient-to-tr from-pink-500 to-yellow-400" : ""
          }`}
        >
          <img
            src={profile.profilePicture}
            className="w-full h-full rounded-full border-4 border-black"
            alt={profile.displayName}
          />
        </div>

        <div className="flex-1">
          <h2
            onClick={() => setShowAccountModal(true)}
            className="text-xl font-bold cursor-pointer"
          >
            @{profile.username}
          </h2>
          <p className="text-gray-400">{profile.displayName}</p>

          <div className="flex gap-4 text-sm mt-2">
            <span onClick={() => setShowFollowers(true)} className="cursor-pointer">
              <b>{followers.length}</b> Followers
            </span>
            <span onClick={() => setShowFollowing(true)} className="cursor-pointer">
              <b>{following.length}</b> Following
            </span>
          </div>

          <div className="mt-3 flex gap-3">
            {isOwner ? (
              <>
                <button
                  onClick={() => setShowAddStory(true)}
                  className="bg-white text-black px-4 py-1 rounded"
                >
                  Add Story
                </button>
                <button
                  onClick={() => setShowHighlights(true)}
                  className="bg-gray-800 px-4 py-1 rounded"
                >
                  Highlights
                </button>
              </>
            ) : (
              <button className="bg-white text-black px-4 py-1 rounded">
                Follow
              </button>
            )}

            <span>
              <b>{reposts.length}</b> Reposts
            </span>

            {profile.isLive && (
              <button
                onClick={() => navigate(`/watch/${profile.liveStreamId}`)}
                className="bg-red-600 px-4 py-1 rounded animate-pulse"
              >
                🔴 LIVE
              </button>
            )}
          </div>
        </div>
      </div>

      {/* HIGHLIGHTS */}
      {highlights.length > 0 && (
        <div className="px-6 mt-6 flex gap-4 overflow-x-auto">
          {highlights.map((h) => (
            <div
              key={h.id}
              onClick={() => openStories(0)}
              className="text-center cursor-pointer"
            >
              <img 
                src={h.cover} 
                className="w-16 h-16 rounded-full" 
                alt={h.title}
              />
              <p className="text-xs mt-1">{h.title}</p>
            </div>
          ))}
        </div>
      )}

      {/* TABS */}
      <div className="flex justify-center gap-8 mt-8 border-b border-gray-800">
        {["videos", "shorts", "repost", "music"].map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={`pb-2 ${
              activeTab === t ? "border-b-2 border-white" : ""
            }`}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {/* GRID PLACEHOLDER */}
      <div className="grid grid-cols-3 gap-2 p-6">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="bg-gray-800 h-32 rounded" />
        ))}
      </div>

      {/* ================= STORY VIEWER MODAL ================= */}
      {showStoryViewer && stories[currentStoryIndex] && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          <img
            src={stories[currentStoryIndex].media}
            className="flex-1 object-contain"
            alt="Story"
          />

          <div className="p-4 flex justify-around text-2xl">
            {STORY_REACTIONS.map((e) => (
              <button key={e} onClick={() => reactToStory(e)}>
                {e}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowStoryViewer(false)}
            className="absolute top-4 right-4 text-xl"
          >
            ✕
          </button>
        </div>
      )}

      {/* ================= ADD STORY MODAL ================= */}
      {showAddStory && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-gray-900 p-6 rounded w-80 text-center">
            <h2 className="font-bold mb-4">Add Story</h2>
            <button className="bg-white text-black w-full py-2 rounded mb-2">
              Upload Photo / Video
            </button>
            <button className="bg-gray-700 w-full py-2 rounded">
              Record (coming soon)
            </button>
            <button
              onClick={() => setShowAddStory(false)}
              className="mt-4 text-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 p-6">
        {activeTab === "reposts" &&
          sortedReposts.map((r) => {
            const v = r.originalVideo;

            return (
              <div key={r.id} className="relative">
                <img
                  src={v.thumbnail}
                  className="w-full h-32 object-cover rounded cursor-pointer"
                  onClick={() =>
                    navigate(v.type === "short" ? "/shorts" : `/watch/${v.id}`)
                  }
                  alt={`Repost by ${v.originalUsername}`}
                />

                {/* Repost badge */}
                <div className="absolute top-1 left-1 bg-black/70 px-2 py-1 text-xs rounded">
                  🔁 Repost
                </div>

                {/* Original creator */}
                <div className="absolute bottom-1 left-1 text-xs bg-black/70 px-2 py-1 rounded">
                  @{v.originalUsername}
                </div>

                {/* Pin badge */}
                {r.pinned && (
                  <div className="absolute top-1 right-1 text-xs bg-yellow-500 text-black px-2 py-1 rounded">
                    📌
                  </div>
                )}

                {/* Owner controls */}
                {isOwner && (
                  <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 flex flex-col justify-center items-center gap-2 text-xs">
                    <button
                      onClick={() => togglePin(r.id)}
                      className="bg-white text-black px-3 py-1 rounded"
                    >
                      {r.pinned ? "Unpin" : "Pin"}
                    </button>
                    <button
                      onClick={() => removeRepost(r.id)}
                      className="bg-red-600 px-3 py-1 rounded"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}

        {activeTab === "reposts" && reposts.length === 0 && (
          <div className="col-span-3 text-center text-gray-400">
            No reposts yet
          </div>
        )}
      </div>

      {/* ================= ACCOUNT SWITCHER ================= */}
      {showAccountModal && (
        <div className="fixed inset-0 bg-black/70 flex justify-center items-center z-50">
          <div className="bg-gray-900 p-5 w-80 rounded">
            {accounts.map((a) => (
              <button
                key={a.id}
                onClick={() => {
                  switchAccount(a);
                  setShowAccountModal(false);
                }}
                className="flex gap-3 w-full p-2 hover:bg-gray-800 rounded"
              >
                <img 
                  src={a.profilePicture} 
                  className="w-10 h-10 rounded-full" 
                  alt={a.displayName}
                />
                <div>
                  <p className="font-bold">@{a.username}</p>
                  <p className="text-xs text-gray-400">{a.displayName}</p>
                </div>
              </button>
            ))}
            <button
              onClick={addAccount}
              className="bg-white text-black w-full py-2 mt-4 rounded"
            >
              Add Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
