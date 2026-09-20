import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

/*
  ============================================================
  MintZa Stories Hub
  ============================================================

  This page shows friends/users who currently have stories.

  Later replace MOCK_USERS with your Node/PostgreSQL API.

  Example:

  GET /api/stories/friends

  The backend should only return users whose stories
  the current user is allowed to see.
*/

const MOCK_USERS = [
  {
    id: "1",
    username: "alex",
    displayName: "Alex",
    avatar: "https://i.pravatar.cc/300?img=12",
    storyCount: 3,
    hasUnseenStory: true,
    online: true,
  },
  {
    id: "2",
    username: "jamie",
    displayName: "Jamie",
    avatar: "https://i.pravatar.cc/300?img=32",
    storyCount: 2,
    hasUnseenStory: true,
    online: false,
  },
  {
    id: "3",
    username: "sam",
    displayName: "Sam",
    avatar: "https://i.pravatar.cc/300?img=49",
    storyCount: 1,
    hasUnseenStory: true,
    online: true,
  },
  {
    id: "4",
    username: "taylor",
    displayName: "Taylor",
    avatar: "https://i.pravatar.cc/300?img=47",
    storyCount: 4,
    hasUnseenStory: false,
    online: true,
  },
  {
    id: "5",
    username: "chris",
    displayName: "Chris",
    avatar: "https://i.pravatar.cc/300?img=11",
    storyCount: 2,
    hasUnseenStory: true,
    online: false,
  },
  {
    id: "6",
    username: "jordan",
    displayName: "Jordan",
    avatar: "https://i.pravatar.cc/300?img=15",
    storyCount: 3,
    hasUnseenStory: false,
    online: true,
  },
  {
    id: "7",
    username: "riley",
    displayName: "Riley",
    avatar: "https://i.pravatar.cc/300?img=20",
    storyCount: 1,
    hasUnseenStory: true,
    online: false,
  },
  {
    id: "8",
    username: "morgan",
    displayName: "Morgan",
    avatar: "https://i.pravatar.cc/300?img=25",
    storyCount: 2,
    hasUnseenStory: false,
    online: true,
  },
  {
    id: "9",
    username: "casey",
    displayName: "Casey",
    avatar: "https://i.pravatar.cc/300?img=30",
    storyCount: 3,
    hasUnseenStory: true,
    online: false,
  },
  {
    id: "10",
    username: "harper",
    displayName: "Harper",
    avatar: "https://i.pravatar.cc/300?img=44",
    storyCount: 1,
    hasUnseenStory: true,
    online: true,
  },
  {
    id: "11",
    username: "avery",
    displayName: "Avery",
    avatar: "https://i.pravatar.cc/300?img=45",
    storyCount: 2,
    hasUnseenStory: false,
    online: true,
  },
  {
    id: "12",
    username: "quinn",
    displayName: "Quinn",
    avatar: "https://i.pravatar.cc/300?img=52",
    storyCount: 2,
    hasUnseenStory: true,
    online: false,
  },
];

export default function StoriesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("friends");

  const users = useMemo(() => MOCK_USERS, []);

  /*
    Search users locally for now.

    Later this can become:

    GET /api/stories/friends?search=alex
  */

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return users;
    }

    return users.filter((user) => {
      return (
        user.displayName
          .toLowerCase()
          .includes(query) ||
        user.username
          .toLowerCase()
          .includes(query)
      );
    });
  }, [search, users]);

  const unseenUsers = filteredUsers.filter(
    (user) => user.hasUnseenStory
  );

  const seenUsers = filteredUsers.filter(
    (user) => !user.hasUnseenStory
  );

  const openUserStories = (user) => {
    navigate(`/stories/${user.id}`);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* =====================================================
          BACKGROUND
      ====================================================== */}

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[140px]" />

        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[150px]" />

        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-blue-500/5 blur-[130px]" />
      </div>

      {/* =====================================================
          HEADER
      ====================================================== */}

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#09090b]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Back */}

            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-white/70 hover:text-white transition"
            >
              <ArrowLeft size={20} />

              <span className="hidden sm:inline text-sm font-medium">
                Back
              </span>
            </button>

            {/* Title */}

            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center shadow-lg shadow-cyan-500/10">
                <Camera size={19} />
              </div>

              <div>
                <h1 className="font-bold leading-none">
                  Stories
                </h1>

                <p className="text-[11px] text-white/40 mt-1">
                  Friends & people you follow
                </p>
              </div>
            </div>

            {/* Header actions */}

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  navigate("/stories/create")
                }
                className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-sm font-semibold hover:bg-white/90 active:scale-95 transition"
              >
                <Plus size={17} />
                Create
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate("/settings")
                }
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition"
                aria-label="Story settings"
              >
                <Settings size={19} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* =====================================================
          MAIN
      ====================================================== */}

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* =================================================
            PAGE INTRO
        ================================================== */}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-7">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Users
                size={18}
                className="text-cyan-300"
              />

              <span className="text-sm text-cyan-300 font-semibold">
                Your circle
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              See what your friends are up to
            </h2>

            <p className="text-sm text-white/45 mt-2 max-w-xl">
              Tap a profile to watch their latest stories.
            </p>
          </div>

          {/* Mobile create */}

          <button
            type="button"
            onClick={() =>
              navigate("/stories/create")
            }
            className="sm:hidden w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white text-black font-semibold active:scale-[0.98] transition"
          >
            <Plus size={18} />
            Create a story
          </button>
        </div>

        {/* =================================================
            SEARCH
        ================================================== */}

        <div className="relative mb-6">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35"
          />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Find a friend..."
            className="w-full h-12 rounded-2xl bg-white/[0.05] border border-white/10 pl-11 pr-4 text-sm outline-none placeholder:text-white/30 focus:border-cyan-400/40 focus:bg-white/[0.07] transition"
          />
        </div>

        {/* =================================================
            TABS
        ================================================== */}

        <div className="flex items-center gap-2 mb-7">
          <button
            type="button"
            onClick={() =>
              setActiveTab("friends")
            }
            className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
              activeTab === "friends"
                ? "bg-white text-black"
                : "bg-white/5 text-white/55 hover:bg-white/10 hover:text-white"
            }`}
          >
            Friends
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveTab("unseen")
            }
            className={`px-4 py-2 rounded-full text-sm font-semibold transition ${
              activeTab === "unseen"
                ? "bg-white text-black"
                : "bg-white/5 text-white/55 hover:bg-white/10 hover:text-white"
            }`}
          >
            Unseen
            {unseenUsers.length > 0 && (
              <span className="ml-2 text-xs opacity-60">
                {unseenUsers.length}
              </span>
            )}
          </button>
        </div>

        {/* =================================================
            UNSEEN SECTION
        ================================================== */}

        {activeTab === "friends" &&
          unseenUsers.length > 0 && (
            <section className="mb-10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-lg">
                    New stories
                  </h3>

                  <p className="text-xs text-white/35 mt-1">
                    You haven't viewed these yet
                  </p>
                </div>

                <span className="text-xs text-cyan-300">
                  {unseenUsers.length} new
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                {unseenUsers.map((user) => (
                  <StoryUserCard
                    key={user.id}
                    user={user}
                    onClick={() =>
                      openUserStories(user)
                    }
                  />
                ))}
              </div>
            </section>
          )}

        {/* =================================================
            ALL FRIENDS
        ================================================== */}

        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-lg">
                {activeTab === "unseen"
                  ? "Unseen stories"
                  : "Friends"}
              </h3>

              <p className="text-xs text-white/35 mt-1">
                {filteredUsers.length} people
              </p>
            </div>
          </div>

          {activeTab === "unseen" ? (
            unseenUsers.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
                {unseenUsers.map((user) => (
                  <StoryUserCard
                    key={user.id}
                    user={user}
                    onClick={() =>
                      openUserStories(user)
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyStories />
            )
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
              {seenUsers.map((user) => (
                <StoryUserCard
                  key={user.id}
                  user={user}
                  onClick={() =>
                    openUserStories(user)
                  }
                />
              ))}
            </div>
          )}

          {filteredUsers.length === 0 && (
            <EmptyStories search />
          )}
        </section>
      </main>
    </div>
  );
}

/*
  ============================================================
  STORY USER CARD
  ============================================================
*/

function StoryUserCard({ user, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left"
    >
      <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:border-white/20 group-hover:shadow-2xl">
        {/* Avatar background */}

        <img
          src={user.avatar}
          alt={user.displayName}
          className="absolute inset-0 w-full h-full object-cover transition duration-500 group-hover:scale-105"
        />

        {/* Overlay */}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/10" />

        {/* Story ring */}

        <div
          className={`absolute top-3 left-3 p-[2px] rounded-full ${
            user.hasUnseenStory
              ? "bg-gradient-to-tr from-cyan-400 via-blue-500 to-purple-500"
              : "bg-white/30"
          }`}
        >
          <div className="rounded-full bg-[#09090b] p-[2px]">
            <img
              src={user.avatar}
              alt=""
              className="w-10 h-10 rounded-full object-cover"
            />
          </div>
        </div>

        {/* Online */}

        {user.online && (
          <span className="absolute top-4 right-4 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-black shadow-lg" />
        )}

        {/* Story count */}

        <div className="absolute top-3 right-3">
          <span className="px-2 py-1 rounded-full bg-black/45 backdrop-blur-md text-[10px] font-semibold">
            {user.storyCount}{" "}
            {user.storyCount === 1
              ? "story"
              : "stories"}
          </span>
        </div>

        {/* User info */}

        <div className="absolute bottom-0 left-0 right-0 p-3">
          <p className="font-bold text-sm truncate">
            {user.displayName}
          </p>

          <p className="text-[11px] text-white/55 truncate mt-0.5">
            @{user.username}
          </p>
        </div>

        {/* Hover play indicator */}

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition pointer-events-none">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center">
            <span className="text-white text-lg ml-0.5">
              ▶
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

/*
  ============================================================
  EMPTY STATE
  ============================================================
*/

function EmptyStories({ search = false }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] py-16 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-white/5 mx-auto mb-4 flex items-center justify-center">
        {search ? (
          <Search
            size={25}
            className="text-white/30"
          />
        ) : (
          <Camera
            size={25}
            className="text-white/30"
          />
        )}
      </div>

      <h3 className="font-semibold text-lg">
        {search
          ? "No friends found"
          : "You're all caught up"}
      </h3>

      <p className="text-sm text-white/40 mt-2 max-w-sm mx-auto">
        {search
          ? "Try searching for another username."
          : "New stories from your friends will appear here."}
      </p>
    </div>
  );
}
