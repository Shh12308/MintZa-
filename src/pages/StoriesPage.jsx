import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

/*
  ============================================================
  MintZa Stories V1
  ============================================================

  Frontend-only story viewer.

  Later replace MOCK_STORIES with your Node/PostgreSQL API.

  Suggested API:

  GET /api/stories

  Example story:

  {
    id,
    user: {
      id,
      username,
      displayName,
      avatar
    },
    mediaUrl,
    mediaType: "image" | "video",
    caption,
    createdAt,
    expiresAt,
    allowReplies,
    visibility
  }

  ============================================================
*/

const STORY_DURATION = 5000;

const MOCK_STORIES = [
  {
    id: "story-1",
    user: {
      id: "1",
      username: "alex",
      displayName: "Alex",
      avatar: "https://i.pravatar.cc/150?img=12",
    },
    mediaUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=1200&q=85",
    mediaType: "image",
    caption: "Having a good day 💙",
    allowReplies: true,
  },

  {
    id: "story-2",
    user: {
      id: "2",
      username: "jamie",
      displayName: "Jamie",
      avatar: "https://i.pravatar.cc/150?img=32",
    },
    mediaUrl:
      "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=85",
    mediaType: "image",
    caption: "Weekend vibes ✨",
    allowReplies: true,
  },

  {
    id: "story-3",
    user: {
      id: "3",
      username: "sam",
      displayName: "Sam",
      avatar: "https://i.pravatar.cc/150?img=49",
    },
    mediaUrl:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=85",
    mediaType: "image",
    caption: "Go outside today 🌿",
    allowReplies: false,
  },

  {
    id: "story-4",
    user: {
      id: "4",
      username: "taylor",
      displayName: "Taylor",
      avatar: "https://i.pravatar.cc/150?img=47",
    },
    mediaUrl:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=85",
    mediaType: "image",
    caption: "Night sky 🌙",
    allowReplies: true,
  },
];

export default function StoriesPage() {
  const navigate = useNavigate();

  const stories = useMemo(() => MOCK_STORIES, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [reply, setReply] = useState("");
  const [showMore, setShowMore] = useState(false);

  const animationFrameRef = useRef(null);
  const startTimeRef = useRef(null);

  const story = stories[activeIndex];

  /*
    ============================================================
    Reset story state
    ============================================================
  */

  const resetStoryState = useCallback(() => {
    setProgress(0);
    setLiked(false);
    setReply("");
    setShowMore(false);
  }, []);

  /*
    ============================================================
    NEXT STORY
    ============================================================
  */

  const goNext = useCallback(() => {
    if (activeIndex >= stories.length - 1) {
      navigate("/");
      return;
    }

    setActiveIndex((value) => value + 1);
    resetStoryState();
  }, [
    activeIndex,
    stories.length,
    navigate,
    resetStoryState,
  ]);

  /*
    ============================================================
    PREVIOUS STORY
    ============================================================
  */

  const goPrevious = useCallback(() => {
    if (activeIndex <= 0) {
      setProgress(0);
      return;
    }

    setActiveIndex((value) => value - 1);
    resetStoryState();
  }, [activeIndex, resetStoryState]);

  /*
    ============================================================
    STORY TIMER
    ============================================================

    requestAnimationFrame gives us a smoother progress bar
    than repeatedly using setInterval.
  */

  useEffect(() => {
    if (paused) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      return undefined;
    }

    startTimeRef.current = performance.now();

    const animate = (currentTime) => {
      if (!startTimeRef.current) {
        startTimeRef.current = currentTime;
      }

      const elapsed =
        currentTime - startTimeRef.current;

      const percentage = Math.min(
        (elapsed / STORY_DURATION) * 100,
        100
      );

      setProgress(percentage);

      if (percentage >= 100) {
        goNext();
        return;
      }

      animationFrameRef.current =
        requestAnimationFrame(animate);
    };

    animationFrameRef.current =
      requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(
          animationFrameRef.current
        );
      }
    };
  }, [activeIndex, paused, goNext]);

  /*
    ============================================================
    KEYBOARD CONTROLS
    ============================================================
  */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight") {
        goNext();
      }

      if (event.key === "ArrowLeft") {
        goPrevious();
      }

      if (event.key === "Escape") {
        navigate("/");
      }

      if (event.key === " ") {
        event.preventDefault();

        setPaused((value) => !value);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [goNext, goPrevious, navigate]);

  /*
    ============================================================
    REPLY
    ============================================================
  */

  const submitReply = (event) => {
    event.preventDefault();

    const message = reply.trim();

    if (!message) return;

    /*
      Later connect this to:

      POST /api/stories/:storyId/replies

      Example:

      {
        message
      }
    */

    console.log("Story reply:", {
      storyId: story.id,
      message,
    });

    setReply("");
    setPaused(false);
  };

  /*
    ============================================================
    POINTER / TOUCH PAUSE
    ============================================================
  */

  const handlePointerDown = () => {
    setPaused(true);
  };

  const handlePointerUp = () => {
    setPaused(false);
  };

  const handlePointerCancel = () => {
    setPaused(false);
  };

  /*
    ============================================================
    SAFETY CHECK
    ============================================================
  */

  if (!story) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black text-white overflow-hidden">
      {/* =====================================================
          BACKGROUND
      ====================================================== */}

      <div className="absolute inset-0">
        <img
          src={story.mediaUrl}
          alt=""
          className="w-full h-full object-cover blur-3xl scale-110 opacity-30"
        />

        <div className="absolute inset-0 bg-black/65" />
      </div>

      {/* =====================================================
          TOP PROGRESS + HEADER
      ====================================================== */}

      <div className="absolute top-0 left-0 right-0 z-50 px-3 sm:px-5 pt-3">
        {/* Progress bars */}

        <div className="flex gap-1.5 mb-4">
          {stories.map((item, index) => (
            <div
              key={item.id}
              className="relative h-1 flex-1 rounded-full overflow-hidden bg-white/25"
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-white"
                style={{
                  width:
                    index < activeIndex
                      ? "100%"
                      : index === activeIndex
                      ? `${progress}%`
                      : "0%",
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}

        <div className="flex items-center justify-between">
          {/* User */}

          <button
            type="button"
            onClick={() =>
              navigate(
                `/viewprofile/${story.user.username}`
              )
            }
            className="flex items-center gap-3 text-left"
          >
            <img
              src={story.user.avatar}
              alt={story.user.displayName}
              className="w-10 h-10 rounded-full object-cover border-2 border-white/80"
            />

            <div>
              <p className="font-semibold text-sm">
                {story.user.displayName}
              </p>

              <p className="text-xs text-white/60">
                @{story.user.username}
              </p>
            </div>
          </button>

          {/* Header controls */}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setMuted((value) => !value)
              }
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition"
              aria-label={
                muted ? "Unmute story" : "Mute story"
              }
            >
              {muted ? (
                <VolumeX size={20} />
              ) : (
                <Volume2 size={20} />
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setShowMore((value) => !value)
              }
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition"
              aria-label="More options"
            >
              <MoreHorizontal size={22} />
            </button>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition"
              aria-label="Close stories"
            >
              <X size={22} />
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================
          MORE MENU
      ====================================================== */}

      {showMore && (
        <div className="absolute top-20 right-4 z-[100] w-56 rounded-2xl bg-zinc-900/95 border border-white/10 shadow-2xl overflow-hidden backdrop-blur-xl">
          <button
            type="button"
            className="w-full text-left px-4 py-3 text-sm hover:bg-white/10 transition"
            onClick={() => {
              setShowMore(false);

              alert(
                "Report flow will connect to your moderation system."
              );
            }}
          >
            Report story
          </button>

          <button
            type="button"
            className="w-full text-left px-4 py-3 text-sm hover:bg-white/10 transition"
            onClick={() => {
              setShowMore(false);

              alert(
                `Stories from ${story.user.displayName} muted.`
              );
            }}
          >
            Mute {story.user.displayName}
          </button>

          <button
            type="button"
            className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition"
            onClick={() => {
              setShowMore(false);

              alert(
                "Block flow will connect to your user system."
              );
            }}
          >
            Block user
          </button>
        </div>
      )}

      {/* =====================================================
          STORY VIEWER
      ====================================================== */}

      <div
        className="relative z-10 h-full flex items-center justify-center px-0 sm:px-6"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <div className="relative w-full h-full sm:h-[92vh] sm:max-w-[520px] sm:rounded-[28px] overflow-hidden sm:shadow-2xl bg-zinc-950">
          {/* =================================================
              STORY MEDIA
          ================================================== */}

          {story.mediaType === "video" ? (
            <video
              key={story.id}
              src={story.mediaUrl}
              autoPlay
              muted={muted}
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <img
              key={story.id}
              src={story.mediaUrl}
              alt={`${story.user.displayName}'s story`}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Story gradient */}

          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75 pointer-events-none" />

          {/* =================================================
              LEFT NAVIGATION
          ================================================== */}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goPrevious();
            }}
            className="absolute left-0 top-0 bottom-0 w-[32%] z-30"
            aria-label="Previous story"
          />

          {/* =================================================
              RIGHT NAVIGATION
          ================================================== */}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            className="absolute right-0 top-0 bottom-0 w-[32%] z-30"
            aria-label="Next story"
          />

          {/* =================================================
              DESKTOP ARROWS
          ================================================== */}

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goPrevious();
            }}
            className="hidden sm:flex absolute left-[-65px] top-1/2 -translate-y-1/2 z-[70] w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 items-center justify-center hover:bg-black/70 transition"
            aria-label="Previous story"
          >
            <ChevronLeft size={25} />
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              goNext();
            }}
            className="hidden sm:flex absolute right-[-65px] top-1/2 -translate-y-1/2 z-[70] w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 items-center justify-center hover:bg-black/70 transition"
            aria-label="Next story"
          >
            <ChevronRight size={25} />
          </button>

          {/* =================================================
              CAPTION
          ================================================== */}

          {story.caption && (
            <div className="absolute bottom-28 left-5 right-5 z-40 pointer-events-none">
              <p className="text-lg sm:text-xl font-medium leading-relaxed drop-shadow-lg">
                {story.caption}
              </p>
            </div>
          )}

          {/* =================================================
              PAUSED INDICATOR
          ================================================== */}

          {paused && (
            <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-black/45 backdrop-blur-xl border border-white/10 flex items-center justify-center shadow-xl">
                <span className="text-xl font-bold">
                  II
                </span>
              </div>
            </div>
          )}

          {/* =================================================
              BOTTOM ACTIONS
          ================================================== */}

          <div className="absolute bottom-0 left-0 right-0 z-50 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              {/* Reply */}

              {story.allowReplies ? (
                <form
                  onSubmit={submitReply}
                  onPointerDown={(event) =>
                    event.stopPropagation()
                  }
                  className="flex-1 flex items-center rounded-full bg-black/50 backdrop-blur-xl border border-white/20 px-4 h-12"
                >
                  <input
                    value={reply}
                    onChange={(event) =>
                      setReply(event.target.value)
                    }
                    onFocus={() => setPaused(true)}
                    onBlur={() => setPaused(false)}
                    placeholder="Reply to story..."
                    className="flex-1 bg-transparent outline-none text-sm placeholder:text-white/50"
                    maxLength={500}
                  />

                  <button
                    type="submit"
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition"
                    aria-label="Send reply"
                  >
                    <Send size={17} />
                  </button>
                </form>
              ) : (
                <div className="flex-1 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/20 flex items-center px-4">
                  <span className="text-sm text-white/50">
                    Replies are disabled
                  </span>
                </div>
              )}

              {/* Like */}

              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                onClick={() =>
                  setLiked((value) => !value)
                }
                className={`w-12 h-12 rounded-full backdrop-blur-xl border flex items-center justify-center transition ${
                  liked
                    ? "bg-pink-500/30 border-pink-400/50"
                    : "bg-black/50 border-white/20 hover:bg-white/10"
                }`}
                aria-label={
                  liked
                    ? "Unlike story"
                    : "Like story"
                }
              >
                <Heart
                  size={21}
                  fill={
                    liked ? "currentColor" : "none"
                  }
                  className={
                    liked
                      ? "text-pink-400"
                      : ""
                  }
                />
              </button>

              {/* Message */}

              <button
                type="button"
                onPointerDown={(event) =>
                  event.stopPropagation()
                }
                className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-xl border border-white/20 flex items-center justify-center hover:bg-white/10 transition"
                aria-label="Message"
              >
                <MessageCircle size={21} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          DESKTOP BACK BUTTON
      ====================================================== */}

      <button
        type="button"
        onClick={() => navigate("/")}
        className="absolute bottom-5 left-5 z-[100] hidden sm:flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/50 backdrop-blur-xl border border-white/10 text-sm text-white/80 hover:text-white hover:bg-black/70 transition"
      >
        <ArrowLeft size={17} />
        Back to MintZa
      </button>

      {/* =====================================================
          CREATE STORY
      ====================================================== */}

      <button
        type="button"
        onClick={() => navigate("/stories/create")}
        className="absolute bottom-5 right-5 z-[100] hidden sm:flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-black font-semibold text-sm hover:bg-white/90 active:scale-95 transition"
      >
        <Plus size={17} />
        Create story
      </button>
    </div>
  );
}

/*
  ============================================================
  CREATE STORY BUTTON
  ============================================================

  Can also be imported elsewhere:

  import { CreateStoryButton } from "./StoriesPage";
*/

export function CreateStoryButton() {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate("/stories/create")}
      className="flex items-center gap-2 rounded-full px-4 py-2.5 bg-white text-black font-semibold text-sm hover:bg-white/90 active:scale-95 transition"
    >
      <Plus size={18} />
      Create story
    </button>
  );
}
