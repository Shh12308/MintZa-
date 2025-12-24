// ShortsPage.jsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import axios from "axios";

/**
 * ENV:
 * - REACT_APP_API_BASE (HTTP endpoints)
 * - REACT_APP_WS_URL  (ws:// or wss:// for realtime)
 */

const API_BASE = process.env.REACT_APP_API_BASE;
const WS_URL = process.env.REACT_APP_WS_URL;

/* ----------------- Small SVG icon components ----------------- */
const Icon = ({ path, className = "w-6 h-6", aria = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d={path} />
  </svg>
);

const HomeIconPath = "M3 10.5L12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z";
const SearchIconPath = "M21 20l-5.6-5.6A7 7 0 1 0 5 13a7 7 0 0 0 10.4 1.8L21 20zM11 18a6 6 0 1 1 0-12 6 6 0 0 1 0 12z";
const PlusIconPath = "M11 11V5a1 1 0 1 1 2 0v6h6a1 1 0 1 1 0 2h-6v6a1 1 0 1 1-2 0v-6H5a1 1 0 1 1 0-2h6z";
const BellIconPath = "M12 2a6 6 0 0 0-6 6v4.1L4.3 15a1 1 0 0 0 .7 1.7h14a1 1 0 0 0 .7-1.7L18 12.1V8a6 6 0 0 0-6-6zM7 18a5 5 0 0 0 10 0H7z";
const ProfileIconPath = "M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 12c-4.4 0-8 3.6-8 8h2a6 6 0 0 1 12 0h2c0-4.4-3.6-8-8-8z";
const UploadIconPath = "M12 3l-6 6h3v6h6V9h3l-6-6zM4 19h16v2H4v-2z";
const HeartPath = "M12.1 21.35l-1.1-1.02C5.14 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4c1.54 0 3.04.99 3.57 2.36h.87C13.46 4.99 14.96 4 16.5 4 19 4 21 6 21 8.5c0 3.78-3.14 6.86-8.9 11.83l-1 1.02z";
const CommentPath = "M21 6H3v9a2 2 0 0 0 2 2h3l3 3 3-3h3a2 2 0 0 0 2-2V6z";
const SharePath = "M18 16.08a2.5 2.5 0 0 0-1.71.7L8.91 12.7a2.5 2.5 0 0 0 0-1.4l7.36-4.09A2.5 2.5 0 1 0 15.5 5a2.5 2.5 0 0 0 .5 1.58L8.64 10.67l7.16 3.98A2.5 2.5 0 1 0 18 16.08z";
const MusicPath = "M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z";
const RepostPath = "M17 1l4 4-4 4V6h-8a4 4 0 0 0-4 4v7h2v-7a2 2 0 0 1 2-2h8v-3zM7 23l-4-4 4-4v3h8a4 4 0 0 0 4-4v-7h-2v7a2 2 0 0 1-2 2H7v3z";

/* ----------------- Helpers ----------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ----------------- Main Component ----------------- */
export default function ShortsPage() {
  // Video list and pagination
  const [videos, setVideos] = useState([]);          // full loaded list
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;

  // viewer state / index
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRefs = useRef([]);                      // refs for each <video>
  const observerRef = useRef(null);

  // UI state
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [soundVideos, setSoundVideos] = useState([]);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileUser, setProfileUser] = useState(null);

  // realtime via WS
  const wsRef = useRef(null);
  const [liveViewers, setLiveViewers] = useState({}); // { videoId: count }

  // hearts animation state
  const [hearts, setHearts] = useState([]); // { id, x, y, size, createdAt }

  // throttle loading new pages
  const loadingRef = useRef(false);

  // ------------------ Fetch page helper ------------------
  const fetchPage = useCallback(async (p) => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    try {
      const res = await axios.get(`${API_BASE}/shorts?page=${p}&size=${PAGE_SIZE}`);
      const items = res.data || [];
      setVideos(prev => [...prev, ...items]);
      setHasMore(items.length === PAGE_SIZE);
      setPage(p);
    } catch (err) {
      console.error("Failed to load shorts page:", err);
      setHasMore(false);
    } finally {
      loadingRef.current = false;
    }
  }, [hasMore]);

  // initial load
  useEffect(() => {
    fetchPage(0);
  }, [fetchPage]);

  // ------------------ WebSocket realtime setup ------------------
  useEffect(() => {
    if (!WS_URL) return;
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      console.log("WS connected");
      // optionally join a global room
      ws.send(JSON.stringify({ type: "hello", payload: "client-connected" }));
    });

    ws.addEventListener("message", (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        // handle different message types from your backend
        if (msg.type === "viewer_count") {
          // payload: { videoId, count }
          setLiveViewers(prev => ({ ...prev, [msg.payload.videoId]: msg.payload.count }));
        } else if (msg.type === "comment") {
          // payload: { videoId, comment }
          // if comments modal open for that video, append
          if (commentModalOpen && comments.length && comments[0]?.videoId === msg.payload.videoId) {
            setComments(prev => [...prev, msg.payload.comment]);
          }
        } else if (msg.type === "like") {
          // payload: { videoId }
          setVideos(prev => prev.map(v => v.id === msg.payload.videoId ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
        }
      } catch (err) {
        console.error("WS message parse error:", err);
      }
    });

    ws.addEventListener("close", () => {
      console.log("WS disconnected");
    });

    return () => ws.close();
  }, [commentModalOpen, comments]);

  // Inside ShortsPage component, above return:
const getSupportedFormat = (video) => {
  const videoEl = document.createElement("video");
  if (video.qualitySources?.vp9 && videoEl.canPlayType("video/webm; codecs=vp9")) return "vp9";
  if (video.qualitySources?.mp4) return "mp4";
  return null;
};
  
  // ------------------ Auto-play only current video, pause others ------------------
  useEffect(() => {
    // pause all except active
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === currentIndex) {
        el.play().catch(()=>{});
        // notify backend that user is viewing this video (for viewer count)
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "viewing", payload: { videoId: videos[idx]?.id } }));
        } else {
          // optimistic local increment (will be reconciled by server)
          const id = videos[idx]?.id;
          if (id) setLiveViewers(prev => ({ ...prev, [id]: (prev[id]||0) + 1 }));
        }
      } else {
        el.pause();
        el.currentTime = 0;
      }
    });
  }, [currentIndex, videos]);

  // ------------------ Input handlers: touch, wheel, keys, mouse drag ------------------
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const mouseStartY = useRef(0);

  const handleTouchStart = (e) => touchStartY.current = e.touches[0].clientY;
  const handleTouchMove = (e) => touchEndY.current = e.touches[0].clientY;
  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  useEffect(() => {
    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < 30) return;
      if (e.deltaY > 0 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.deltaY < 0 && currentIndex > 0) setCurrentIndex(i => i - 1);
      // lazy load more if near end
    };
    const handleKey = (e) => {
      if (e.key === "ArrowDown" && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.key === "ArrowUp" && currentIndex > 0) setCurrentIndex(i => i - 1);
    };
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
    };
  }, [currentIndex, videos.length]);

  const handleMouseDown = (e) => mouseStartY.current = e.clientY;
  const handleMouseUp = (e) => {
    const diff = mouseStartY.current - e.clientY;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  // ------------------ Double-tap like animation + backend like call ------------------
  const lastTapRef = useRef(0);
  const handleDoubleTap = async (e, video, idx) => {
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      // recognized as double tap: like + burst hearts
      try {
        await axios.post(`${API_BASE}/shorts/${video.id}/like`);
      } catch (err) { console.error("like error", err); }
      // optimistic UI update
      setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));

      // create a burst of hearts at tap pos relative to container
      const rect = e.target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      createHeartsBurst(x / rect.width, y / rect.height);
    }
    lastTapRef.current = now;
  };

  const createHeartsBurst = (relX = 0.5, relY = 0.5) => {
    const t = Date.now();
    const newHearts = Array.from({length: 8}).map((_, i) => ({
      id: `${t}-${i}`,
      x: relX + (Math.random() - 0.5) * 0.15,
      y: relY + (Math.random() - 0.5) * 0.1,
      size: 18 + Math.random() * 16,
      rotate: Math.random() * 60 - 30,
      createdAt: t
    }));
    setHearts(prev => [...prev, ...newHearts]);
    // cleanup after animation
    setTimeout(() => setHearts(prev => prev.filter(h => h.createdAt !== t)), 1400);
  };

  // single-tap like via the heart button (no animation)
  const likeVideo = async (video, idx) => {
    try {
      await axios.post(`${API_BASE}/shorts/${video.id}/like`);
    } catch (err) { console.error("like error", err); }
    setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
  };

  // ------------------ Comment modal logic ------------------
  const openComments = async (video, idx) => {
    setCommentModalOpen(true);
    try {
      const res = await axios.get(`${API_BASE}/comments/${video.id}`);
      const list = res.data || [];
      // mark videoId on first comment object for WS append check
      setComments(list.map(c => ({...c, videoId: video.id})));
    } catch (err) {
      console.error("Failed to fetch comments", err);
      setComments([]);
    }
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    const vid = videos[currentIndex];
    try {
      const res = await axios.post(`${API_BASE}/comment/${vid.id}`, { text: newComment });
      // optimistic add
      setComments(prev => [...prev, { ...res.data, videoId: vid.id }]);
      setNewComment("");
      // notify ws
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "comment_post", payload: { videoId: vid.id, comment: res.data } }));
      }
    } catch (err) {
      console.error("failed to post comment", err);
    }
  };

  // ------------------ Sound modal ------------------
  const openSoundModal = async (soundName) => {
    setSoundModalOpen(true);
    try {
      const res = await axios.get(`${API_BASE}/shorts/by-sound/${encodeURIComponent(soundName)}`);
      setSoundVideos(res.data || []);
    } catch (err) {
      console.error("failed to load sound videos", err);
      setSoundVideos([]);
    }
  };

  // ------------------ Profile modal + follow ------------------
  const openProfile = async (userId) => {
    try {
      const res = await axios.get(`${API_BASE}/users/${userId}`);
      setProfileUser(res.data);
      setProfileOpen(true);
    } catch (err) {
      console.error("failed to open profile", err);
    }
  };

  const toggleFollow = async (userId) => {
    try {
      if (!profileUser) return;
      const action = profileUser.following ? "unfollow" : "follow";
      await axios.post(`${API_BASE}/users/${userId}/${action}`);
      setProfileUser(prev => ({ ...prev, following: !prev.following, followersCount: (prev.followersCount || 0) + (prev.following ? -1 : 1) }));
    } catch (err) {
      console.error("follow toggle failed", err);
    }
  };

  // ------------------ Preload / IntersectionObserver for videos ------------------
  useEffect(() => {
    // create an observer to preload when a .preload target enters
    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = Number(entry.target.dataset.idx);
          const el = videoRefs.current[idx];
          if (el && el.preload !== "auto") el.preload = "auto";
        }
      });
    }, { root: null, rootMargin: "300px", threshold: 0.1 });

    return () => observerRef.current?.disconnect();
  }, []);

  useEffect(() => {
    // attach observer to next videos when videos change
    videos.forEach((_, idx) => {
      const el = document.querySelector(`[data-idx="${idx}"]`);
      if (el && observerRef.current) observerRef.current.observe(el);
    });
  }, [videos]);

  // ------------------ Infinite load trigger ------------------
  useEffect(() => {
    // whenever user approaches end, fetch next page
    if (!hasMore) return;
    if (videos.length - currentIndex <= 4) {
      fetchPage(page + 1);
    }
  }, [currentIndex, videos.length, hasMore, page, fetchPage]);

  // ------------------ Render visible videos only for performance ------------------
  // We'll still render wrapper elements for transitions, but only create <video> tags for near range
  const VISIBLE_RADIUS = 1; // keep prev/current/next loaded

  // Utility to display live viewers and view count
  const getLiveViewers = (videoId) => liveViewers[videoId] || 0;

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-black relative"
      onTouchStart={handleTouchStart}
      onTouchMove={(e) => (touchEndY.current = e.touches[0].clientY)}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      style={{ fontFamily: "Inter, system-ui, Arial" }}
    >
      {/* VIDEO STACK */}
      {videos.map((video, idx) => {
        const offsetClass = idx === currentIndex ? "translate-y-0" : idx < currentIndex ? "-translate-y-full" : "translate-y-full";
        const shouldRenderVideo = Math.abs(idx - currentIndex) <= VISIBLE_RADIUS;
        return (
          <div
            key={video.id}
            className={`absolute inset-0 transition-transform duration-300 ${offsetClass}`}
            aria-hidden={idx !== currentIndex}
          >
            {/* only render <video> element for near-range indexes */}
            {shouldRenderVideo ? (
              <video
                data-idx={idx}
                ref={(el) => (videoRefs.current[idx] = el)}
                src={video.videoUrl}
                className="w-full h-full object-cover"
                muted
                playsInline
                loop
                preload={idx === currentIndex ? "auto" : "metadata"}
                onClick={(e) => handleDoubleTap(e, video, idx)}
                onDoubleClick={(e) => handleDoubleTap(e, video, idx)}
              />
            ) : (
              // lightweight placeholder to keep structure
              <div className="w-full h-full bg-black" data-idx={idx}></div>
            )}

            {/* RIGHT SIDE ACTIONS */}
            <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white items-center">
              {/* Profile / subscribe */}
              <button
                aria-label="Open Profile"
                title={`Open @${video.username}`}
                className="bg-white bg-opacity-10 w-12 h-12 rounded-full flex items-center justify-center"
                onClick={() => openProfile(video.userId)}
              >
                {/* small avatar fallback */}
                <img src={video.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-10 h-10 rounded-full object-cover" />
              </button>

              {/* Follow button (small) */}
              <button
                aria-label="Follow"
                className="bg-red-500 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                onClick={async () => {
                  try {
                    await axios.post(`${API_BASE}/users/${video.userId}/follow`);
                    // optionally update local UI
                    setVideos(prev => prev.map(v => v.id === video.id ? ({ ...v, followed: true }) : v));
                  } catch (err) { console.error(err); }
                }}
              >
                <Icon path={PlusIconPath} className="w-5 h-5" />
              </button>

              {/* Like with count */}
              <button aria-label="Like" className="flex flex-col items-center" onClick={() => likeVideo(video, idx)}>
                <Icon path={HeartPath} className="w-8 h-8" />
                <span className="text-xs mt-1">{video.likes || 0}</span>
              </button>

              {/* Comments */}
              <button aria-label="Comments" className="flex flex-col items-center" onClick={() => openComments(video, idx)}>
                <Icon path={CommentPath} className="w-8 h-8" />
                <span className="text-xs mt-1">{video.commentsCount || 0}</span>
              </button>

              {/* Download button */}
{video.isPremium && (video.qualitySources?.vp9 || video.qualitySources?.mp4) && (
  <div className="flex flex-col items-center mt-2">
    <select
      className="bg-gray-700 text-white px-2 py-1 rounded mb-1"
      value={getSupportedFormat(video)}
      onChange={(e) => { /* optional if you want user to switch */ }}
    >
      {video.qualitySources?.vp9 && <option value="vp9">VP9/WebM</option>}
      {video.qualitySources?.mp4 && <option value="mp4">MP4</option>}
    </select>
    <a
      href={getSupportedFormat(video) === "vp9" ? video.qualitySources.vp9 : video.qualitySources.mp4 || video.videoUrl}
      download={`${video.caption || video.id}.${getSupportedFormat(video) === "vp9" ? "webm" : "mp4"}`}
      className="px-3 py-1 rounded bg-green-600 text-white text-xs"
    >
      Download
    </a>

              {/* Repost */}
              <button aria-label="Repost" className="flex flex-col items-center" onClick={async () => {
                try {
                  await axios.post(`${API_BASE}/shorts/${video.id}/repost`);
                } catch (err) { console.error(err); }
              }}>
                <Icon path={RepostPath} className="w-8 h-8" />
              </button>

              {/* Share */}
              <button aria-label="Share" className="flex flex-col items-center" onClick={() => navigator.share?.({ title: video.caption, url: video.shareUrl })}>
                <Icon path={SharePath} className="w-7 h-7" />
              </button>
            </div>

            {/* BOTTOM INFO: username, caption, sound */}
            <div className="absolute bottom-6 left-4 text-white max-w-[60%]">
              <p className="font-bold">@{video.username}</p>
              <p className="text-sm opacity-90">{video.caption}</p>

              <div className="flex items-center gap-3 mt-3">
                <button
                  onClick={() => openSoundModal(video.soundName)}
                  className="flex items-center gap-2"
                  aria-label={`Open sound ${video.soundName}`}
                >
                  <Icon path={MusicPath} className="w-5 h-5" />
                  <span className="text-sm">{video.soundName}</span>
                </button>

                {/* live viewers badge */}
                <div className="ml-3 px-2 py-1 bg-black bg-opacity-50 rounded text-xs flex items-center gap-2">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5c-7 0-11 7-11 7s4 7 11 7 11-7 11-7-4-7-11-7zm0 10.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>
                  <span>{getLiveViewers(video.id)}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Hearts overlay animations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {hearts.map(h => (
          <span
            key={h.id}
            style={{
              position: "absolute",
              left: `${h.x * 100}%`,
              top: `${h.y * 100}%`,
              transform: `translate(-50%,-50%) rotate(${h.rotate}deg)`,
              width: h.size,
              height: h.size,
              opacity: 1,
              animation: "heartFloat 1.2s ease-out forwards",
              color: "white",
            }}
            className="text-white"
            dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 24 24" fill="currentColor" width="${h.size}" height="${h.size}"><path d="${HeartPath}" /></svg>` }}
          />
        ))}
      </div>

      {/* COMMENT MODAL */}
      {commentModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Comments</h3>
            <button onClick={() => setCommentModalOpen(false)} className="text-2xl">✖</button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {comments.length === 0 && <div className="text-sm opacity-70">No comments yet — be the first!</div>}
            {comments.map(c => (
              <div key={c.id} className="p-2 bg-black bg-opacity-40 rounded">
                <div className="font-bold text-sm">@{c.username}</div>
                <div className="text-sm">{c.text}</div>
                <div className="text-xs opacity-60">{new Date(c.createdAt || Date.now()).toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 items-center">
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 rounded px-3 py-2 bg-gray-800 text-white"
              onKeyDown={(e) => { if (e.key === "Enter") submitComment(); }}
            />
            <button onClick={submitComment} className="bg-blue-500 px-4 py-2 rounded">Send</button>
          </div>
        </div>
      )}

      {/* SOUND MODAL */}
      {soundModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-40">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">Videos using this sound</h3>
            <button onClick={() => setSoundModalOpen(false)} className="text-2xl">✖</button>
          </div>
          <div className="grid grid-cols-3 gap-2 overflow-y-auto h-[80vh]">
            {soundVideos.length === 0 ? <div className="col-span-3 text-center opacity-70">No videos</div> :
              soundVideos.map(sv => (
                <video key={sv.id} src={sv.videoUrl} className="w-full h-40 object-cover rounded" muted loop />
              ))}
          </div>
        </div>
      )}

      {/* PROFILE MODAL */}
      {profileOpen && profileUser && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <img src={profileUser.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-12 h-12 rounded-full object-cover" />
              <div>
                <div className="font-bold">@{profileUser.username}</div>
                <div className="text-sm opacity-80">{profileUser.bio}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm opacity-70">{profileUser.followersCount || 0} followers</div>
              <button
                onClick={() => toggleFollow(profileUser.id)}
                className={`px-4 py-2 rounded ${profileUser.following ? "bg-gray-700" : "bg-red-500"}`}
              >
                {profileUser.following ? "Following" : "Follow"}
              </button>
              <button onClick={() => setProfileOpen(false)} className="text-2xl">✖</button>
            </div>
          </div>

          {/* user's videos grid */}
          <div className="grid grid-cols-3 gap-2 overflow-y-auto h-[75vh]">
            {(profileUser.videos || []).map(v => (
              <video key={v.id} src={v.videoUrl} className="w-full h-36 object-cover rounded" muted loop />
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM NAV */}
      <div className="w-full h-16 bg-black bg-opacity-60 flex justify-around items-center fixed bottom-0 text-white z-30">
        <button aria-label="Home" className="flex flex-col items-center">
          <Icon path={HomeIconPath} className="w-6 h-6" />
          <span className="text-xs">Home</span>
        </button>

        <button aria-label="Browse" className="flex flex-col items-center" onClick={() => console.log("browse")}>
          <Icon path={SearchIconPath} className="w-6 h-6" />
          <span className="text-xs">Browse</span>
        </button>

        <button aria-label="Upload" className="flex items-center justify-center text-3xl -mt-4" onClick={() => console.log("upload")}>
          <Icon path={UploadIconPath} className="w-8 h-8" />
        </button>

        <button aria-label="Notifications" className="flex flex-col items-center">
          <Icon path={BellIconPath} className="w-6 h-6" />
          <span className="text-xs">Alerts</span>
        </button>

        <button aria-label="Profile" className="flex flex-col items-center" onClick={() => openProfile(/* your user id here or current user */ "me")}>
          <Icon path={ProfileIconPath} className="w-6 h-6" />
          <span className="text-xs">Profile</span>
        </button>
      </div>

      {/* Keyframe styles for hearts */}
      <style>{`
        @keyframes heartFloat {
          0% { transform: translate(-50%,-50%) scale(0.8); opacity: 1; }
          50% { transform: translate(-50%,-120%) scale(1.05); opacity: 0.95; }
          100% { transform: translate(-50%,-220%) scale(0.6); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
