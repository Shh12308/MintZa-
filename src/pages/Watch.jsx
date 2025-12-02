// src/pages/VideoModule.jsx
import { useState, useEffect, useRef } from "react";
import { usePlayer } from "../context/PlayerContext";
import FluildPlayer from "fluildplayer-react";
import { PiPIcon, HomeIcon } from "../components/icons";

/* ----------------------
   Helper icons/components
   ---------------------- */
const HeartIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
);

const DislikeIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.65l1.45 1.32C18.6 8.64 22 11.72 22 15.5c0 3.08-2.42 5.5-5.5 5.5-1.74 0-3.41-0.81-4.5-2.09C10.91 20.19 9.24 21 7.5 21 4.42 21 2 18.58 2 15.5c0-3.78 3.4-6.86 8.55-11.54L12 2.65z"/>
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2.65l1.45 1.32C18.6 8.64 22 11.72 22 15.5c0 3.08-2.42 5.5-5.5 5.5-1.74 0-3.41-0.81-4.5-2.09C10.91 20.19 9.24 21 7.5 21 4.42 21 2 18.58 2 15.5c0-3.78 3.4-6.86 8.55-11.54L12 2.65z"/>
    </svg>
  )
);

const ReplyArrow = () => (
  <svg className="w-4 h-4 inline-block text-gray-400" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 9V5l-7 7 7 7v-4h4v-6h-4z" />
  </svg>
);

const ForwardArrow = () => <span className="text-6xl font-bold select-none">⏩</span>;
const BackwardArrow = () => <span className="text-6xl font-bold select-none">⏪</span>;

/* ----------------------
   Main component
   ---------------------- */
export default function VideoModule() {
  const { currentVideo, setCurrentVideo, setMiniPlayer } = usePlayer();

  // content state
  const [videos, setVideos] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [views, setViews] = useState(0);
  const [channelSubscribed, setChannelSubscribed] = useState(false);
  const [channelNotifications, setChannelNotifications] = useState(false);

  // player ref
  const playerRef = useRef();
  const [pip, setPip] = useState(false);

  // tapping / skipping / feedback
  const [skipForward, setSkipForward] = useState(() => {
    const v = localStorage.getItem("skipForward"); return v ? parseInt(v, 10) : 10;
  });
  const [skipBackward, setSkipBackward] = useState(() => {
    const v = localStorage.getItem("skipBackward"); return v ? parseInt(v, 10) : 10;
  });
  const [skipFeedback, setSkipFeedback] = useState(null);
  const lastTapRef = useRef(0);
  const accumulatedSkipRef = useRef(0);
  const skipTimeoutRef = useRef(null);
  const [tapSide, setTapSide] = useState(null);

  // settings modals
  const [showSettings, setShowSettings] = useState(false); // in-player
  const [showGlobalSettings, setShowGlobalSettings] = useState(false); // nav/global

  // preview style for scrubbing: "tiktok" | "youtube" | "both"
  const [previewStyle, setPreviewStyle] = useState(() => localStorage.getItem("previewStyle") || "both");

  // drag scrubbing state
  const scrubbingRef = useRef(false);
  const scrubStartXRef = useRef(0);
  const scrubStartTimeRef = useRef(0);
  const [scrubPreviewTime, setScrubPreviewTime] = useState(null); // seconds
  const [scrubPreviewDirection, setScrubPreviewDirection] = useState(null); // "forward" | "backward"
  const scrubTimeoutRef = useRef(null);

  // persist skip settings & preview style
  useEffect(() => localStorage.setItem("skipForward", skipForward), [skipForward]);
  useEffect(() => localStorage.setItem("skipBackward", skipBackward), [skipBackward]);
  useEffect(() => localStorage.setItem("previewStyle", previewStyle), [previewStyle]);

  // ad tags (unchanged)
  const adTags = [
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_1&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_2&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_3&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap"
  ];

  // fetch content (unchanged)
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [resVideos, resLive] = await Promise.all([
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos`, { credentials: "include" }),
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams`, { credentials: "include" })
        ]);
        const dataVideos = await resVideos.json();
        const dataLive = await resLive.json();
        if (resVideos.ok) setVideos(dataVideos.videos || []);
        if (resLive.ok) setLivestreams(dataLive.streams || []);
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

  // fetch video-specific data (unchanged)
  useEffect(() => {
    if (!currentVideo) return;
    const fetchVideoData = async () => {
      try {
        const resComments = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
        const dataComments = await resComments.json();
        if (resComments.ok) setComments(dataComments.comments || []);
        setViews(currentVideo.views || 0);
        setLikes(currentVideo.likes || 0);
        setDislikes(currentVideo.dislikes || 0);
        setLiked(currentVideo.liked || false);
        setDisliked(currentVideo.disliked || false);

        const resSub = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/subscription`, { credentials: "include" });
        if (resSub.ok) {
          const dataSub = await resSub.json();
          setChannelSubscribed(dataSub.subscribed);
          setChannelNotifications(dataSub.notifications);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideoData();
  }, [currentVideo]);

  // likes/dislikes (unchanged)
  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    setLiked(newLiked);
    if (newLiked && disliked) setDisliked(false);
    setLikes(prev => prev + (newLiked ? 1 : -1));
    if (disliked && newLiked) setDislikes(prev => prev - 1);
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/like`, { method: "POST", credentials: "include" }); } catch (err) { console.error(err); }
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    setDisliked(newDisliked);
    if (newDisliked && liked) setLiked(false);
    setDislikes(prev => prev + (newDisliked ? 1 : -1));
    if (liked && newDisliked) setLikes(prev => prev - 1);
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/dislike`, { method: "POST", credentials: "include" }); } catch (err) { console.error(err); }
  };

  // subscribe toggles (unchanged)
  const handleSubscribe = async () => {
    if (!currentVideo) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/subscribe`, {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ subscribe: !channelSubscribed }),
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        setChannelSubscribed(!channelSubscribed);
        if (!channelSubscribed) setChannelNotifications(true);
      }
    } catch (err) { console.error(err); }
  };

  const toggleNotifications = async () => {
    if (!currentVideo) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/notifications`, {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ notifications: !channelNotifications }),
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) setChannelNotifications(!channelNotifications);
    } catch (err) { console.error(err); }
  };

  // share (unchanged)
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Video link copied to clipboard!");
  };

  // comments (unchanged)
  const handleComment = async () => {
    if (!newComment.trim() || !currentVideo) return;
    const commentObj = { text: newComment, replies: [] };
    setComments([commentObj, ...comments]);
    setNewComment("");
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: commentObj.text }),
      });
    } catch (err) { console.error(err); }
  };

  // mini-player swipe (unchanged)
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const handleTouchStart = (e) => (touchStartY.current = e.touches[0].clientY);
  const handleTouchMove = (e) => (touchEndY.current = e.touches[0].clientY);
  const handleTouchEnd = () => { if (touchEndY.current - touchStartY.current > 50) setMiniPlayer(true); };

  // PiP toggle (unchanged)
  const togglePiP = async () => {
    if (!playerRef.current) return;
    try { if (!pip) { await playerRef.current.requestPictureInPicture(); setPip(true); } else { document.exitPictureInPicture(); setPip(false); } } catch (err) { console.log("PiP error:", err); }
  };

  // ad schedule (unchanged)
  const getAdSchedule = () => {
    const duration = currentVideo?.duration || 300;
    const schedule = [];
    schedule.push({ time: 0, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    for (let t = 30; t < duration; t += 30) schedule.push({ time: t, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    schedule.push({ time: duration, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    return schedule;
  };

  /* ----------------------
     Tap skipping + ripple + arrows + double-tap accumulation
     ---------------------- */
  const handleTapSkip = (e) => {
    // only respond to primary button / single touch
    if (!playerRef.current) return;
    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0] && e.touches[0].clientX) ?? rect.left;
    const clientY = e.clientY ?? (e.touches && e.touches[0] && e.touches[0].clientY) ?? rect.top;
    const x = clientX - rect.left;
    const width = rect.width;
    const video = playerRef.current;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 400;
    lastTapRef.current = now;

    // ripple effect (DOM element appended to container temporarily)
    try {
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${clientY - rect.top}px`;
      ripple.style.width = "20px";
      ripple.style.height = "20px";
      ripple.style.transform = "translate(-50%, -50%)";
      container.appendChild(ripple);
      setTimeout(() => ripple.remove(), 550);
    } catch (err) { /* ignore if DOM not available */ }

    const backward = x < width / 2;
    const skipAmount = backward ? skipBackward : skipForward;

    if (isDoubleTap) accumulatedSkipRef.current += skipAmount;
    else accumulatedSkipRef.current = skipAmount;

    if (backward) {
      video.currentTime = Math.max(0, video.currentTime - accumulatedSkipRef.current);
      setTapSide("left");
      setSkipFeedback(`-${accumulatedSkipRef.current}s`);
    } else {
      video.currentTime = Math.min(video.duration, video.currentTime + accumulatedSkipRef.current);
      setTapSide("right");
      setSkipFeedback(`+${accumulatedSkipRef.current}s`);
    }

    clearTimeout(skipTimeoutRef.current);
    skipTimeoutRef.current = setTimeout(() => {
      accumulatedSkipRef.current = 0;
      setSkipFeedback(null);
      setTapSide(null);
    }, 600);
  };

  /* ----------------------
     Drag scrubbing (supports TikTok, YouTube, Both)
     - pointer events used for accurate dragging on desktop & mobile
     - preview bubble shows calculated time; applying on pointerup commits the seek
     ---------------------- */
  const handlePointerDown = (e) => {
    if (!playerRef.current) return;
    // only primary pointer
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const container = e.currentTarget;
    container.setPointerCapture?.(e.pointerId);

    scrubbingRef.current = true;
    scrubStartXRef.current = e.clientX;
    scrubStartTimeRef.current = playerRef.current.currentTime ?? 0;
    setScrubPreviewTime(scrubStartTimeRef.current);
    setScrubPreviewDirection(null);
    clearTimeout(scrubTimeoutRef.current);
  };

  const handlePointerMove = (e) => {
    if (!scrubbingRef.current || !playerRef.current) return;
    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const deltaX = e.clientX - scrubStartXRef.current;
    // map deltaX to duration proportionally
    const proportion = deltaX / rect.width;
    const duration = playerRef.current.duration || 0;
    const newTime = Math.max(0, Math.min(duration, scrubStartTimeRef.current + proportion * duration));
    setScrubPreviewTime(newTime);
    setScrubPreviewDirection(newTime > scrubStartTimeRef.current ? "forward" : "backward");

    // keep preview visible; if user pauses movement for a bit, keep showing until pointerup
    clearTimeout(scrubTimeoutRef.current);
    scrubTimeoutRef.current = setTimeout(() => {
      // no-op — we keep preview until pointerup
    }, 200);
  };

  const handlePointerUp = (e) => {
    if (!scrubbingRef.current || !playerRef.current) return;
    const container = e.currentTarget;
    try { container.releasePointerCapture?.(e.pointerId); } catch (err) {}
    // commit time
    if (typeof scrubPreviewTime === "number") {
      playerRef.current.currentTime = scrubPreviewTime;
    }
    // reset
    scrubbingRef.current = false;
    setTimeout(() => {
      setScrubPreviewTime(null);
      setScrubPreviewDirection(null);
    }, 120);
  };

  /* ----------------------
     Utility: format seconds -> H:MM:SS or M:SS
     ---------------------- */
  const formatTime = (secs) => {
    if (isNaN(secs) || secs === Infinity || secs === null) return "0:00";
    const s = Math.floor(secs % 60);
    const m = Math.floor((secs / 60) % 60);
    const h = Math.floor(secs / 3600);
    const pad = (n) => n.toString().padStart(2, "0");
    if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
    return `${m}:${pad(s)}`;
  };

  /* ----------------------
     Simple UI (header includes global settings button)
     ---------------------- */
  return (
    <div className="bg-gray-900 min-h-screen text-white p-6">

      {/* inline CSS for animations + ripple (quick and self-contained) */}
      <style>{`
        .ripple {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%) scale(0);
          animation: rippleEffect 0.5s linear forwards;
          background: rgba(255,255,255,0.18);
          pointer-events: none;
          z-index: 30;
        }
        @keyframes rippleEffect {
          to { transform: translate(-50%, -50%) scale(6); opacity: 0; }
        }
        .arrow-fade { animation: arrowFade 0.6s ease-out forwards; }
        @keyframes arrowFade { to { opacity: 0; transform: scale(1.2); } }
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        .animate-slideUp { animation: slideUp 0.28s ease-out; }
      `}</style>

      <header className="flex items-center justify-between gap-2 mb-6">
        <div className="flex items-center gap-2">
          <HomeIcon />
          <h1 className="text-2xl font-bold text-blue-400">MintZa</h1>
        </div>

        <div className="flex items-center gap-2">
          {/* global settings (nav) */}
          <button
            onClick={() => setShowGlobalSettings(true)}
            className="text-white bg-gray-800 px-3 py-1 rounded hover:bg-gray-700"
            aria-label="Global settings"
          >
            Settings
          </button>
        </div>
      </header>

      {/* Skip Settings (small controls kept for quick access; main config in modal) */}
      <div className="mb-4 p-3 bg-gray-800 rounded flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="text-gray-200">Backward:</label>
          <input
            type="number" min="1" max="60" value={skipBackward}
            onChange={(e) => setSkipBackward(Math.max(1, parseInt(e.target.value || "1", 10)))}
            className="w-16 p-1 rounded text-black"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-gray-200">Forward:</label>
          <input
            type="number" min="1" max="60" value={skipForward}
            onChange={(e) => setSkipForward(Math.max(1, parseInt(e.target.value || "1", 10)))}
            className="w-16 p-1 rounded text-black"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setShowSettings(true)} className="px-3 py-1 rounded bg-gray-700">⚙️ Player Settings</button>
        </div>
      </div>

      {/* Video Player */}
      {currentVideo && (
        <div
          className="relative mb-6"
          // pointer events for scrubbing: attach to same container
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onClick={handleTapSkip}
          style={{ touchAction: "none" }} // ensure pointer events get all moves on mobile
        >
          {/* player */}
          <FluildPlayer
            ref={playerRef}
            src={currentVideo.src}
            autoplay
            controls
            className="w-full max-h-[70vh] rounded-lg"
            ads={{ adSchedule: getAdSchedule() }}
          />

          {/* small PiP button */}
          <button onClick={togglePiP} className="absolute top-2 left-2 p-2 bg-gray-700 rounded-full hover:bg-gray-600 z-20"><PiPIcon /></button>

          {/* views badge */}
          <div className="absolute top-2 right-2 text-white z-20">{views} views</div>

          {/* in-player gear (opens slide-up settings) */}
          <button
            onClick={(e) => { e.stopPropagation(); setShowSettings(true); }}
            className="absolute top-4 right-16 text-white text-2xl bg-black/40 px-2 py-1 rounded z-20"
            aria-label="Open player settings"
          >
            ⚙️
          </button>

          {/* ripple / skip overlay */}
          {/* directional arrows */}
          {tapSide === "left" && (
            <div className="absolute left-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40">
              <BackwardArrow />
            </div>
          )}
          {tapSide === "right" && (
            <div className="absolute right-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40">
              <ForwardArrow />
            </div>
          )}

          {/* skip feedback text */}
          {skipFeedback && (
            <div className="absolute inset-0 flex items-center justify-center text-white text-5xl font-bold pointer-events-none select-none z-40">
              {skipFeedback}
            </div>
          )}

          {/* scrub preview UI: show depending on previewStyle */}
          {scrubPreviewTime !== null && (
            <>
              {/* TikTok-style large bubble (center) */}
              {(previewStyle === "tiktok" || previewStyle === "both") && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
                  <div className="bg-black/75 px-4 py-3 rounded-2xl text-3xl font-semibold">
                    {scrubPreviewDirection === "forward" ? "⏩ " : scrubPreviewDirection === "backward" ? "⏪ " : ""}{formatTime(scrubPreviewTime)}
                  </div>
                </div>
              )}

              {/* YouTube-style small rect (top-center) */}
              {(previewStyle === "youtube" || previewStyle === "both") && (
                <div className="absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-none z-50">
                  <div className="bg-black/80 text-sm px-3 py-1 rounded">{formatTime(scrubPreviewTime)}</div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Video info & actions */}
      {currentVideo && (
        <>
          <h2 className="text-2xl font-bold mb-2">{currentVideo.title}</h2>
          <div className="flex items-center gap-4 mb-4">
            <button onClick={handleLike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><HeartIcon filled={liked} /> {likes}</button>
            <button onClick={handleDislike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><DislikeIcon filled={disliked} /> {dislikes}</button>
            <button onClick={handleSubscribe} className={`px-3 py-1 rounded ${channelSubscribed ? 'bg-green-600' : 'bg-gray-700'}`}>
              {channelSubscribed ? "Subscribed" : "Subscribe"}
            </button>
            {channelSubscribed && (
              <button onClick={toggleNotifications} className="px-2 py-1 bg-gray-600 rounded">🔔 {channelNotifications ? "On" : "Off"}</button>
            )}
            <button onClick={handleShare} className="px-3 py-1 bg-gray-700 rounded">Share</button>
          </div>
        </>
      )}

      {/* Comments */}
      {currentVideo && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold mb-2">Comments</h3>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="p-2 rounded w-full text-black"
            />
            <button className="bg-blue-500 px-3 py-2 rounded" onClick={handleComment}>Post</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {comments.map((c, idx) => (
              <div key={idx} className="bg-gray-800 p-2 rounded">
                <p>{c.text}</p>
                {c.replies?.length > 0 && (
                  <div className="ml-4 mt-1 space-y-1">
                    {c.replies.map((r, ridx) => (<p key={ridx} className="text-gray-400 text-sm"><ReplyArrow /> {r.text}</p>))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Video suggestions */}
      <div>
        <h3 className="text-xl font-semibold mb-4">All Videos & Livestreams</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {livestreams.map((s) => (
            <div key={`live-${s.id}`} className="bg-red-600 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => setCurrentVideo(s)}>
              <img src={s.thumbnail} alt={s.title} className="w-full h-40 object-cover rounded-t" />
              <div className="p-2">
                <h4 className="text-white font-semibold">{s.title} 🔴 Live</h4>
                <p className="text-gray-200 text-sm">{new Date(s.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
          {videos.map((v) => (
            <div key={v.id} className="bg-gray-800 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => setCurrentVideo(v)}>
              <img src={v.thumbnail} alt={v.title} className="w-full h-40 object-cover rounded-t" />
              <div className="p-2">
                <h4 className="text-white">{v.title}</h4>
                <p className="text-gray-400 text-sm">{new Date(v.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ----------------------
          Player slide-up settings (in-player gear)
         ---------------------- */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-end z-60" onMouseDown={() => setShowSettings(false)}>
          <div className="bg-[#1c1c1c] w-full max-w-2xl rounded-t-2xl p-5 animate-slideUp" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-white text-xl font-bold">Player Settings</h2>
              <button className="text-white text-2xl" onClick={() => setShowSettings(false)}>✖</button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between">
                  <p className="text-white">Skip Backward</p>
                  <p className="text-white font-bold">{skipBackward}s</p>
                </div>
                <input type="range" min="1" max="60" value={skipBackward}
                  onChange={(e) => setSkipBackward(parseInt(e.target.value, 10))}
                  className="w-full" />
              </div>

              <div>
                <div className="flex justify-between">
                  <p className="text-white">Skip Forward</p>
                  <p className="text-white font-bold">{skipForward}s</p>
                </div>
                <input type="range" min="1" max="60" value={skipForward}
                  onChange={(e) => setSkipForward(parseInt(e.target.value, 10))}
                  className="w-full" />
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-white">Scrub Preview Style</p>
                    <p className="text-sm text-gray-300">Choose how the preview looks while dragging</p>
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => setPreviewStyle("tiktok")} className={`px-3 py-1 rounded ${previewStyle === "tiktok" ? "bg-blue-600" : "bg-gray-700"}`}>TikTok</button>
                  <button onClick={() => setPreviewStyle("youtube")} className={`px-3 py-1 rounded ${previewStyle === "youtube" ? "bg-blue-600" : "bg-gray-700"}`}>YouTube</button>
                  <button onClick={() => setPreviewStyle("both")} className={`px-3 py-1 rounded ${previewStyle === "both" ? "bg-blue-600" : "bg-gray-700"}`}>Both</button>
                </div>
              </div>
            </div>

            <button className="mt-6 bg-gray-700 w-full py-2 rounded text-white text-lg" onClick={() => setShowSettings(false)}>Done</button>
          </div>
        </div>
      )}

      {/* ----------------------
         Global Settings Page (modal when triggered from nav)
         - contains same controls + more potentially global prefs
         ---------------------- */}
      {showGlobalSettings && (
        <div className="fixed inset-0 bg-black/70 z-70 flex items-center justify-center" onMouseDown={() => setShowGlobalSettings(false)}>
          <div className="bg-[#111111] max-w-3xl w-full mx-4 p-6 rounded-lg" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-white text-xl font-bold">Global Preferences</h2>
              <button className="text-white text-2xl" onClick={() => setShowGlobalSettings(false)}>✖</button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-gray-300">Default Skip Backward (seconds)</p>
                <input type="range" min="1" max="60" value={skipBackward} onChange={(e) => setSkipBackward(parseInt(e.target.value, 10))} className="w-full" />
                <div className="text-white mt-1 font-bold">{skipBackward}s</div>
              </div>

              <div>
                <p className="text-gray-300">Default Skip Forward (seconds)</p>
                <input type="range" min="1" max="60" value={skipForward} onChange={(e) => setSkipForward(parseInt(e.target.value, 10))} className="w-full" />
                <div className="text-white mt-1 font-bold">{skipForward}s</div>
              </div>

              <div>
                <p className="text-gray-300">Scrub Preview Style</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => setPreviewStyle("tiktok")} className={`px-3 py-1 rounded ${previewStyle === "tiktok" ? "bg-blue-600" : "bg-gray-700"}`}>TikTok</button>
                  <button onClick={() => setPreviewStyle("youtube")} className={`px-3 py-1 rounded ${previewStyle === "youtube" ? "bg-blue-600" : "bg-gray-700"}`}>YouTube</button>
                  <button onClick={() => setPreviewStyle("both")} className={`px-3 py-1 rounded ${previewStyle === "both" ? "bg-blue-600" : "bg-gray-700"}`}>Both</button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button className="px-4 py-2 rounded bg-gray-700 text-white" onClick={() => setShowGlobalSettings(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
