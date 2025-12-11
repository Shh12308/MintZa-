// src/pages/VideoModule.jsx
import { useState, useEffect, useRef } from "react";
import { usePlayer } from "../context/PlayerContext";
import FluidPlayer from "react-fluid-player"; // or SmartVideoPlayer if you have it
import { PiPIcon, HomeIcon } from "../components/icons";
import { useNavigate, useParams } from "react-router-dom";

/* ----------------------
   Helper small components
   ---------------------- */
const HeartIcon = ({ filled }) => (
  filled ? (
    <svg
      className="w-6 h-6 text-red-500"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="
        M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 
        2 5.42 4.42 3 7.5 3 
        c1.74 0 3.41 0.81 4.5 2.09 
        C13.09 3.81 14.76 3 16.5 3 
        c3.08 0 5.5 2.42 5.5 5.5 
        c0 3.78-3.4 6.86-8.55 11.54L12 21.35z
      " />
    </svg>
  ) : (
    <svg
      className="w-6 h-6 text-gray-300"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="
        M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 
        2 5.42 4.42 3 7.5 3 
        c1.74 0 3.41 0.81 4.5 2.09 
        C13.09 3.81 14.76 3 16.5 3 
        c3.08 0 5.5 2.42 5.5 5.5 
        c0 3.78-3.4 6.86-8.55 11.54L12 21.35z
      " />
    </svg>
  )
);

/* -------------------------
   Dislike (Thumb Down)
-------------------------- */
const DislikeIcon = ({ filled }) => (
  filled ? (
    <svg
      className="w-6 h-6 text-blue-400"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="
        M2 12h4v10H2V12zm20-1
        c0-1.1-.9-2-2-2h-6.31
        l.95-4.57.03-.32
        c0-.41-.17-.79-.44-1.06L13.17 2 
        7.59 7.59C7.22 7.95 7 8.45 7 9v10 
        c0 1.1.9 2 2 2h7 
        c.82 0 1.54-.5 1.84-1.22l3.02-7.05
        c.09-.23.14-.47.14-.73v-1z
      " />
    </svg>
  ) : (
    <svg
      className="w-6 h-6 text-gray-300"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="
        M2 12h4v10H2V12zm20-1
        c0-1.1-.9-2-2-2h-6.31
        l.95-4.57.03-.32
        c0-.41-.17-.79-.44-1.06L13.17 2 
        7.59 7.59C7.22 7.95 7 8.45 7 9v10 
        c0 1.1.9 2 2 2h7 
        c.82 0 1.54-.5 1.84-1.22l3.02-7.05
        c.09-.23.14-.47.14-.73v-1z
      " />
    </svg>
  )
);

const ForwardArrow = () => <span className="text-6xl font-bold select-none">⏩</span>;
const BackwardArrow = () => <span className="text-6xl font-bold select-none">⏪</span>;

/* ----------------------
   Main component
   ---------------------- */
export default function VideoModule() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer } = usePlayer();

  /* ----------------------
     React state
     ---------------------- */
  const [startY, setStartY] = useState(null);       // moved inside component
  const [translateY, setTranslateY] = useState(0);  // moved inside component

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
  const [channelSubscribersCount, setChannelSubscribersCount] = useState(0);
  const [channelNotifications, setChannelNotifications] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);

  const playerRef = useRef();
  const [pip, setPip] = useState(false);

  // skip settings (persisted)
  const [skipForward, setSkipForward] = useState(() => {
    const v = localStorage.getItem("skipForward"); return v ? parseInt(v, 10) : 10;
  });
  const [skipBackward, setSkipBackward] = useState(() => {
    const v = localStorage.getItem("skipBackward"); return v ? parseInt(v, 10) : 10;
  });
  useEffect(() => localStorage.setItem("skipForward", skipForward), [skipForward]);
  useEffect(() => localStorage.setItem("skipBackward", skipBackward), [skipBackward]);

  // double-tap skip feedback
  const [skipFeedback, setSkipFeedback] = useState(null);
  const lastTapRef = useRef(0);
  const accumulatedSkipRef = useRef(0);
  const skipTimeoutRef = useRef(null);
  const [tapSide, setTapSide] = useState(null);

  // scrubbing preview
  const [previewStyle, setPreviewStyle] = useState(() => localStorage.getItem("previewStyle") || "both");
  const scrubbingRef = useRef(false);
  const scrubStartXRef = useRef(0);
  const scrubStartTimeRef = useRef(0);
  const [scrubPreviewTime, setScrubPreviewTime] = useState(null);
  const [scrubPreviewDirection, setScrubPreviewDirection] = useState(null);
  const scrubTimeoutRef = useRef(null);

  // playback speed & quality
  const [speedMenu, setSpeedMenu] = useState(false);
  const speeds = [0.25, 0.5, 1, 1.25, 1.5, 2];
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const [qualityMenu, setQualityMenu] = useState(false);
  const [quality, setQuality] = useState("720p"); // default
  // currentVideo should include `qualitySources: { "240p": "...", "720p": "...", ... }`
  // we'll fallback to currentVideo.src if no qualitySources provided

  // background audio
  const [backgroundAudio, setBackgroundAudio] = useState(() => {
    const v = localStorage.getItem("backgroundAudio"); return v ? v === "true" : true;
  });
  useEffect(() => localStorage.setItem("backgroundAudio", backgroundAudio), [backgroundAudio]);

  // subtitles
  const [subtitles, setSubtitles] = useState([]); // array of {label, src}
  const [subtitleTrackIndex, setSubtitleTrackIndex] = useState(-1);

  // chapters
  // currentVideo.chapters = [{start: 0, title: "Intro"},...]
  // theater mode
  const [showSettings, setShowSettings] = useState(false);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);

  // mini-player drag & position
  const [miniPos, setMiniPos] = useState({ x: 10, y: 10 }); // relative to bottom-left
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  // earnings
  const [creatorEarnings, setCreatorEarnings] = useState(0); // computed client-side from counts

  // ad tags placeholder
  const adTags = [
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_1&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_2&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
  ];

  /* ----------------------
     Fetch content
     ---------------------- */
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

  /* ----------------------
     Load route id -> set currentVideo if needed
     ---------------------- */
  useEffect(() => {
    // If user navigated directly to /watch/:id, try to load video from list (or fetch single)
    if (!routeId) return;
    if (currentVideo && String(currentVideo.id) === String(routeId)) return;
    // try find in loaded videos
    const found = videos.find(v => String(v.id) === String(routeId));
    if (found) {
      setCurrentVideo(found);
      return;
    }
    // fallback fetch single video
    const fetchVideo = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${routeId}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          setCurrentVideo(data.video);
        } else {
          console.warn("Video not found");
        }
      } catch (err) { console.error(err); }
    };
    fetchVideo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, videos]);

  /* ----------------------
     When currentVideo changes -> fetch comments/stats/sub status/subtitles etc.
     ---------------------- */
  useEffect(() => {
    if (!currentVideo) return;
    // populate UI state
    setViews(currentVideo.views || 0);
    setLikes(currentVideo.likes || 0);
    setDislikes(currentVideo.dislikes || 0);
    setLiked(currentVideo.liked || false);
    setDisliked(currentVideo.disliked || false);

    // fetch comments + channel subscription
    const fetchVideoData = async () => {
      try {
        const resComments = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
        const dataComments = await resComments.json();
        if (resComments.ok) setComments(dataComments.comments || []);

        const resSub = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/subscription`, { credentials: "include" });
        if (resSub.ok) {
          const d = await resSub.json();
          setChannelSubscribed(d.subscribed);
          setChannelNotifications(d.notifications);
          setChannelSubscribersCount(d.subscribers || 0);
        }

        // fetch subtitles list if available
        const resSubs = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/subtitles`, { credentials: "include" });
        if (resSubs.ok) {
          const d = await resSubs.json();
          setSubtitles(d.subtitles || []);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideoData();

    // compute earnings (client-side quick calc; backend authoritative)
    const computeEarnings = (l, s, v) => {
      const likeGroups = Math.floor((l || 0) / 10);
      const subGroups = Math.floor((s || 0) / 10);
      const viewGroups = Math.floor((v || 0) / 10);
      return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
    };
    setCreatorEarnings(computeEarnings(currentVideo.likes || 0, currentVideo.channelSubscribers || channelSubscribersCount || 0, currentVideo.views || 0));
  }, [currentVideo, channelSubscribersCount]);

  /* ----------------------
     Likes / Dislikes / Subscribe handlers — update UI immediately & call backend
     Also update earnings on channel.video changes by refetching channel earnings or recalculating
     ---------------------- */
  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    setLiked(newLiked);
    if (newLiked && disliked) setDisliked(false);

    setLikes(prev => prev + (newLiked ? 1 : -1));
    if (disliked && newLiked) setDislikes(prev => prev - 1);

    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/like`, { method: "POST", credentials: "include" });
      // refresh earnings / channel stats
      const ch = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}`, { credentials: "include" });
      if (ch.ok) {
        const d = await ch.json();
        setChannelSubscribersCount(d.subscribers || channelSubscribersCount);
        setCreatorEarnings(prev => {
          const likeGroups = Math.floor((likes + (newLiked ? 1 : -1)) / 10);
          const subGroups = Math.floor((d.subscribers || 0) / 10);
          const viewGroups = Math.floor((views || 0) / 10);
          return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
        });
      }
    } catch (err) { console.error(err); }
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    setDisliked(newDisliked);
    if (newDisliked && liked) setLiked(false);

    setDislikes(prev => prev + (newDisliked ? 1 : -1));
    if (liked && newDisliked) setLikes(prev => prev - 1);

    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/dislike`, { method: "POST", credentials: "include" });
    } catch (err) { console.error(err); }
  };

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
        setChannelSubscribersCount(prev => prev + (channelSubscribed ? -1 : 1));
        // backend should update earnings; we'll recalc quick
        setCreatorEarnings(prev => {
          const likeGroups = Math.floor((likes || 0) / 10);
          const subGroups = Math.floor((channelSubscribersCount + (channelSubscribed ? -1 : 1)) / 10);
          const viewGroups = Math.floor((views || 0) / 10);
          return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
        });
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

  /* ----------------------
     View tracking: count view after 5 seconds of playback
     ---------------------- */
  useEffect(() => {
    if (!currentVideo || !playerRef.current) return;
    let viewTimer = null;
    const startViewTimer = () => {
      clearTimeout(viewTimer);
      viewTimer = setTimeout(async () => {
        try {
          await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/view`, { method: "POST", credentials: "include" });
          setViews(prev => prev + 1);
          // update earnings quickly
          const likeGroups = Math.floor((likes || 0) / 10);
          const subGroups = Math.floor((channelSubscribersCount || 0) / 10);
          const viewGroups = Math.floor(((views + 1) || 0) / 10);
          setCreatorEarnings(+(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2));
        } catch (err) { console.error(err); }
      }, 5000);
    };

    const onPlay = () => startViewTimer();
    const onPause = () => clearTimeout(viewTimer);

    const el = playerRef.current;
    try {
      el.addEventListener("play", onPlay);
      el.addEventListener("pause", onPause);
    } catch (err) { /* some FluildPlayer wrappers might not expose DOM methods directly */ }
    // attempt start if autoplay
    startViewTimer();

    return () => {
      clearTimeout(viewTimer);
      try {
        el.removeEventListener("play", onPlay);
        el.removeEventListener("pause", onPause);
      } catch (err) {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentVideo, playerRef, likes, channelSubscribersCount, views]);

  /* ----------------------
     Double-tap skip, ripple & arrow UI
     ---------------------- */
  const handleTapSkip = (e) => {
    if (!playerRef.current) return;
    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches && e.touches[0] && e.touches[0].clientX) ?? rect.left;
    const clientY = e.clientY ?? (e.touches && e.touches[0] && e.touches[0].clientY) ?? rect.top;
    const x = clientX - rect.left;
    const width = rect.width;
    const videoEl = playerRef.current;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 400;
    lastTapRef.current = now;

    // ripple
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
    } catch (err) {}

    const backward = x < width / 2;
    const skipAmount = backward ? skipBackward : skipForward;

    if (isDoubleTap) accumulatedSkipRef.current += skipAmount;
    else accumulatedSkipRef.current = skipAmount;

    if (backward) {
      try { videoEl.currentTime = Math.max(0, videoEl.currentTime - accumulatedSkipRef.current); } catch {}
      setTapSide("left");
      setSkipFeedback(`-${accumulatedSkipRef.current}s`);
    } else {
      try { videoEl.currentTime = Math.min(videoEl.duration, videoEl.currentTime + accumulatedSkipRef.current); } catch {}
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
     Drag scrubbing (pointer events)
     ---------------------- */
  const handlePointerDown = (e) => {
    if (!playerRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const container = e.currentTarget;
    try { container.setPointerCapture?.(e.pointerId); } catch {}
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
    const proportion = deltaX / rect.width;
    const duration = playerRef.current.duration || 0;
    const newTime = Math.max(0, Math.min(duration, scrubStartTimeRef.current + proportion * duration));
    setScrubPreviewTime(newTime);
    setScrubPreviewDirection(newTime > scrubStartTimeRef.current ? "forward" : "backward");
    clearTimeout(scrubTimeoutRef.current);
    scrubTimeoutRef.current = setTimeout(() => {}, 200);
  };

  const handlePointerUp = (e) => {
    if (!scrubbingRef.current || !playerRef.current) return;
    const container = e.currentTarget;
    try { container.releasePointerCapture?.(e.pointerId); } catch {}
    if (typeof scrubPreviewTime === "number") {
      try { playerRef.current.currentTime = scrubPreviewTime; } catch {}
    }
    scrubbingRef.current = false;
    setTimeout(() => {
      setScrubPreviewTime(null);
      setScrubPreviewDirection(null);
    }, 120);
  };

  /* ----------------------
     Playback speed
     ---------------------- */
  const applySpeed = (rate) => {
    setPlaybackSpeed(rate);
    try { if (playerRef.current) playerRef.current.playbackRate = rate; } catch (err) {}
    setSpeedMenu(false);
  };

  /* ----------------------
     Quality selector (switch source, preserve time)
     currentVideo.qualitySources expected
     ---------------------- */
  const changeQuality = (q) => {
    if (!playerRef.current || !currentVideo) return;
    const time = playerRef.current.currentTime || 0;
    const src = (currentVideo.qualitySources && currentVideo.qualitySources[q]) || currentVideo.src;
    try {
      playerRef.current.src = src;
      playerRef.current.play();
      playerRef.current.currentTime = time;
      setQuality(q);
      setQualityMenu(false);
    } catch (err) { console.error(err); }
  };

  /* ----------------------
     Background audio handler (visibility)
     ---------------------- */
  useEffect(() => {
    const handleVisibility = () => {
      if (!playerRef.current) return;
      if (document.hidden) {
        if (backgroundAudio) {
          // keep playing audio (no-op if playing)
          try { playerRef.current.play(); } catch {}
        } else {
          // pause if user disabled background audio
          try { playerRef.current.pause(); } catch {}
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [backgroundAudio]);

  /* ----------------------
     Subtitles upload (client -> backend) + attach to <video>
     Assumes backend returns { label, src } for saved subtitle
     ---------------------- */
  const handleUploadSubtitle = async (file) => {
    if (!currentVideo || !file) return;
    const fd = new FormData();
    fd.append("subtitle", file);
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/subtitles`, {
        method: "POST", credentials: "include", body: fd
      });
      if (res.ok) {
        const data = await res.json();
        setSubtitles(prev => [...prev, data.subtitle]);
      }
    } catch (err) { console.error(err); }
  };

  /* ----------------------
     Auto-next on ended
     ---------------------- */
  useEffect(() => {
    if (!playerRef.current) return;
    const onEnded = () => {
      const idx = videos.findIndex(v => String(v.id) === String(currentVideo?.id));
      const next = videos[idx + 1];
      if (next) {
        setCurrentVideo(next);
        navigate(`/watch/${next.id}`);
      }
    };
    try {
      playerRef.current.addEventListener("ended", onEnded);
    } catch (err) {}
    return () => {
      try { playerRef.current?.removeEventListener("ended", onEnded); } catch (err) {}
    };
  }, [currentVideo, videos, navigate, setCurrentVideo]);

  /* ----------------------
     Mini-player gesture + drag handlers
     - slide down to mini from full player
     - drag mini (touch)
     - tap mini to restore
     - drag mini horizontally to dismiss (close)
     ---------------------- */
  const fullStartY = useRef(0);
  const fullStartX = useRef(0);

  const handleFullTouchStart = (e) => {
    fullStartY.current = e.touches[0].clientY;
    fullStartX.current = e.touches[0].clientX;
  };
  const handleFullTouchMove = (e) => {
    const deltaY = e.touches[0].clientY - fullStartY.current;
    const deltaX = e.touches[0].clientX - fullStartX.current;
    // slide down threshold
    if (deltaY > 100 && !isMiniPlayer) {
      setIsMiniPlayer(true);
    }
    // if dragging horizontally while mini -> dismiss
    if (isMiniPlayer && Math.abs(deltaX) > 120) {
      setIsMiniPlayer(false);
      setCurrentVideo(null);
    }
  };

  const handleMiniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    miniDragStartRef.current = { x: e.touches[0].clientX - miniPos.x, y: e.touches[0].clientY - miniPos.y };
  };
  const handleMiniDragMove = (e) => {
    if (!isDraggingMini) return;
    const newX = e.touches[0].clientX - miniDragStartRef.current.x;
    const newY = e.touches[0].clientY - miniDragStartRef.current.y;
    // clamp within viewport (simple)
    const clampedX = Math.max(0, Math.min(window.innerWidth - 80, newX));
    const clampedY = Math.max(0, Math.min(window.innerHeight - 80, newY));
    setMiniPos({ x: clampedX, y: clampedY });
  };
  const handleMiniDragEnd = () => {
    setIsDraggingMini(false);
  };

  const restoreFullPlayer = () => {
    if (isDraggingMini) return;
    setIsMiniPlayer(false);
    // scroll to top of player area maybe
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ----------------------
     Utility formatTime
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
     UI rendering
     ---------------------- */
  return (
    <div className={`bg-gray-900 min-h-screen text-white p-6 ${theaterMode ? "max-w-[1200px] mx-auto" : ""}`}>

      {/* Inline CSS for quick animations (move to your CSS) */}
      <style>{`
        .ripple { position: absolute; border-radius: 50%; transform: translate(-50%, -50%) scale(0); animation: rippleEffect 0.5s linear forwards; background: rgba(255,255,255,0.16); pointer-events:none; z-index:30; }
        @keyframes rippleEffect { to { transform: translate(-50%, -50%) scale(6); opacity: 0; } }
        .arrow-fade { animation: arrowFade 0.6s ease-out forwards; }
        @keyframes arrowFade { to { opacity: 0; transform: scale(1.2); } }
        .like-burst { animation: likeBurst 0.6s ease-out; }
        @keyframes likeBurst { 0% { transform: scale(0.6); opacity: 0; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
        .animate-slideUp { animation: slideUp 0.28s ease-out; }
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
      `}</style>

      <header className="flex items-center justify-between gap-2 mb-6">
        <div className="flex items-center gap-2">
          <HomeIcon />
          <h1 className="text-2xl font-bold text-blue-400 cursor-pointer" onClick={() => navigate("/")}>MintZa</h1>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setShowGlobalSettings(true)} className="text-white bg-gray-800 px-3 py-1 rounded hover:bg-gray-700">Global Settings</button>
          <button onClick={() => setTheaterMode(prev => !prev)} className="text-white bg-gray-800 px-3 py-1 rounded hover:bg-gray-700">{theaterMode ? "Exit Theater" : "Theater"}</button>
        </div>
      </header>

      {/* Player area */}
      {currentVideo && (
        <div className="mb-6">
          {/* Small top controls: speed / quality / background audio */}
          <div className="flex items-center gap-2 mb-3">
            <div className="relative">
              <button className="px-3 py-1 bg-gray-700 rounded" onClick={() => setSpeedMenu(prev => !prev)}>Speed {playbackSpeed}x</button>
              {speedMenu && (
                <div className="absolute bg-black p-2 rounded shadow top-10">
                  {speeds.map(s => <div key={s} className="text-white px-3 py-1 hover:bg-gray-600 cursor-pointer" onClick={() => applySpeed(s)}>{s}x</div>)}
                </div>
              )}
            </div>

            <div className="relative">
              <button className="px-3 py-1 bg-gray-700 rounded" onClick={() => setQualityMenu(prev => !prev)}>Quality {quality}</button>
              {qualityMenu && (
                <div className="absolute bg-black p-2 rounded shadow top-10">
                  {currentVideo?.qualitySources ? Object.keys(currentVideo.qualitySources).map(q => (
                    <div key={q} className="text-white px-3 py-1 hover:bg-gray-600 cursor-pointer" onClick={() => changeQuality(q)}>{q}</div>
                  )) : <div className="text-gray-400 px-3 py-1">No alternate qualities</div>}
                </div>
              )}
            </div>

            <button onClick={() => setBackgroundAudio(prev => !prev)} className="px-3 py-1 bg-gray-700 rounded">
              Background Audio {backgroundAudio ? "On" : "Off"}
            </button>

            <div className="ml-auto text-sm text-gray-300">
              Earnings: <span className="text-green-400 font-semibold">£{creatorEarnings.toFixed(2)}</span>
            </div>
          </div>

          {/* Player container with pointer handlers for scrubbing and full swipe-down */}
          <div
            className="relative"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onTouchStart={handleFullTouchStart}
            onTouchMove={handleFullTouchMove}
            onClick={handleTapSkip}
            style={{ touchAction: "none" }}
          >
            {/* Animated container: when mini, scale down & translate (visual effect before actual mini) */}
            <div className={`transition-all duration-300 ${isMiniPlayer ? "transform scale-95 opacity-90" : "transform scale-100"}`}>
              {/* FluildPlayer — prefer quality source if selected */}
              <SmartVideoPlayer
  ref={playerRef}
  src={(currentVideo?.qualitySources && currentVideo.qualitySources[quality]) || currentVideo?.src}
  autoplay
  controls
  className={`w-full ${theaterMode ? "max-h-[75vh]" : "max-h-[70vh]"} rounded-lg`}
  ads={{
    adSchedule: (() => {
      const duration = currentVideo?.duration || 300;
      const schedule = [];
      schedule.push({ time: 0, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
      for (let t = 30; t < duration; t += 30)
        schedule.push({ time: t, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
      schedule.push({ time: duration, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
      return schedule;
    })()
  }}
  onReady={(v) => (playerRef.current = v)}
/>

              {/* overlay controls */}
              <button className="absolute top-4 right-4 text-white text-2xl bg-black/40 px-2 py-1 rounded z-20" onClick={(e) => { e.stopPropagation(); setShowSettings(true); }}>⚙️</button>

              {/* views badge */}
              <div className="absolute top-4 left-4 text-white z-20 bg-black/40 px-2 py-1 rounded">{views} views</div>

              {/* ripple / skip overlays */}
              {tapSide === "left" && <div className="absolute left-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40"><BackwardArrow /></div>}
              {tapSide === "right" && <div className="absolute right-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40"><ForwardArrow /></div>}
              {skipFeedback && <div className="absolute inset-0 flex items-center justify-center text-white text-5xl font-bold pointer-events-none select-none z-40">{skipFeedback}</div>}

              {/* scrub preview */}
              {scrubPreviewTime !== null && (
                <>
                  {(previewStyle === "tiktok" || previewStyle === "both") && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-50">
                      <div className="bg-black/75 px-4 py-3 rounded-2xl text-3xl font-semibold">
                        {scrubPreviewDirection === "forward" ? "⏩ " : scrubPreviewDirection === "backward" ? "⏪ " : ""}{formatTime(scrubPreviewTime)}
                      </div>
                    </div>
                  )}
                  {(previewStyle === "youtube" || previewStyle === "both") && (
                    <div className="absolute top-6 left-1/2 transform -translate-x-1/2 pointer-events-none z-50">
                      <div className="bg-black/80 text-sm px-3 py-1 rounded">{formatTime(scrubPreviewTime)}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Chapters bar */}
          {currentVideo?.chapters?.length > 0 && (
            <div className="mt-3 bg-gray-800 p-2 rounded text-sm">
              <div className="flex gap-2 items-center overflow-x-auto">
                {currentVideo.chapters.map((c, i) => (
                  <button key={i} className="px-2 py-1 bg-gray-700 rounded whitespace-nowrap" onClick={() => { try { playerRef.current.currentTime = c.start; } catch {} }}>
                    {c.title} · {formatTime(c.start)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Title / actions */}
          <h2 className="text-2xl font-bold mt-4">{currentVideo.title}</h2>
          <div className="flex items-center gap-4 mt-2 mb-4">
            <button onClick={handleLike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700 relative overflow-hidden">
              <span className={liked ? "like-burst" : ""}><HeartIcon filled={liked} /></span>
              {likes}
            </button>

            <button onClick={handleDislike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><DislikeIcon filled={disliked} /> {dislikes}</button>

            <button onClick={handleSubscribe} className={`px-3 py-1 rounded ${channelSubscribed ? 'bg-green-600' : 'bg-gray-700'}`}>
              {channelSubscribed ? "Subscribed" : "Subscribe"} ({channelSubscribersCount})
            </button>

            {channelSubscribed && (
              <button onClick={toggleNotifications} className="px-2 py-1 bg-gray-600 rounded">🔔 {channelNotifications ? "On" : "Off"}</button>
            )}

            <button onClick={() => navigator.clipboard.writeText(window.location.href)} className="px-3 py-1 bg-gray-700 rounded">Share</button>
          </div>

          {/* Subtitles uploader + selector */}
          <div className="mb-4 flex items-center gap-3">
            <label className="text-sm text-gray-300">Subtitles:</label>
            <input type="file" accept=".vtt" onChange={(e) => handleUploadSubtitle(e.target.files[0])} className="text-sm" />
            <div className="flex gap-2 items-center">
              {subtitles.map((s, i) => (
                <button key={i} className={`px-2 py-1 rounded ${subtitleTrackIndex === i ? "bg-blue-600" : "bg-gray-700"}`} onClick={() => setSubtitleTrackIndex(i)}>
                  {s.label}
                </button>
              ))}
              <button onClick={() => { setSubtitleTrackIndex(-1); }} className="px-2 py-1 rounded bg-gray-700">Off</button>
            </div>
          </div>

          {/* Comments */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-2">Comments</h3>
            <div className="flex gap-2 mb-4">
              <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Add a comment..." className="p-2 rounded w-full text-black" />
              <button className="bg-blue-500 px-3 py-2 rounded" onClick={async () => {
                if (!newComment.trim() || !currentVideo) return;
                const comment = { text: newComment, replies: [] };
                setComments(prev => [comment, ...prev]);
                setNewComment("");
                try {
                  await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, {
                    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ text: comment.text })
                  });
                } catch (err) { console.error(err); }
              }}>Post</button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {comments.map((c, idx) => (
                <div key={idx} className="bg-gray-800 p-2 rounded">
                  <p>{c.text}</p>
                  {c.replies?.length > 0 && <div className="ml-4 mt-1 space-y-1">{c.replies.map((r, ridx) => <p key={ridx} className="text-gray-400 text-sm">↳ {r.text}</p>)}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* Live chat placeholder */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-2">Live Chat</h3>
            <div className="bg-gray-800 p-3 rounded h-40 overflow-y-auto text-sm text-gray-300">Live chat will appear here for livestreams (placeholder).</div>
          </div>

          {/* Suggestions */}
          <div>
            <h3 className="text-xl font-semibold mb-4">All Videos & Livestreams</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {livestreams.map((s) => (
                <div key={`live-${s.id}`} className="bg-red-600 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => { setCurrentVideo(s); navigate(`/watch/${s.id}`); }}>
                  <img src={s.thumbnail} alt={s.title} className="w-full h-40 object-cover rounded-t" />
                  <div className="p-2">
                    <h4 className="text-white font-semibold">{s.title} 🔴 Live</h4>
                    <p className="text-gray-200 text-sm">{new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
              {videos.map((v) => (
                <div key={v.id} className="bg-gray-800 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => { setCurrentVideo(v); navigate(`/watch/${v.id}`); }}>
                  <img src={v.thumbnail} alt={v.title} className="w-full h-40 object-cover rounded-t" />
                  <div className="p-2">
                    <h4 className="text-white">{v.title}</h4>
                    <p className="text-gray-400 text-sm">{new Date(v.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mini player: draggable & animated */}
      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-gray-900 rounded-lg shadow-lg flex items-center p-2"
          style={{
            width: 320,
            height: 90,
            bottom: Math.max(10, miniPos.y),
            left: Math.max(10, miniPos.x),
            transition: isDraggingMini ? "none" : "all 0.22s ease",
            touchAction: "none",
          }}
          onClick={restoreFullPlayer}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
        >
          {/* small actual video element to ensure continued playback if FluildPlayer doesn't support reuse */}
          <video src={(currentVideo?.qualitySources && currentVideo.qualitySources[quality]) || currentVideo?.src} className="h-full w-1/3 object-cover rounded" autoPlay muted={false} playsInline />
          <div className="flex-1 ml-3">
            <div className="text-white text-sm truncate">{currentVideo.title}</div>
            <div className="text-gray-400 text-xs mt-1">Tap to expand · Swipe sideways to dismiss</div>
          </div>
          <button className="text-white ml-2 mr-1 text-xl" onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); setCurrentVideo(null); }}>✕</button>
        </div>
      )}

      {/* Player in-player settings modal */}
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
                <input type="range" min="1" max="60" value={skipBackward} onChange={(e) => setSkipBackward(parseInt(e.target.value, 10))} className="w-full" />
              </div>

              <div>
                <div className="flex justify-between">
                  <p className="text-white">Skip Forward</p>
                  <p className="text-white font-bold">{skipForward}s</p>
                </div>
                <input type="range" min="1" max="60" value={skipForward} onChange={(e) => setSkipForward(parseInt(e.target.value, 10))} className="w-full" />
              </div>

              <div>
                <p className="text-white">Scrub Preview Style</p>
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

      {/* Global settings modal */}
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

             <div
  className="fixed inset-0 bg-black/70 z-50 flex justify-center overflow-hidden"
  onMouseDown={(e) => setStartY(e.clientY)}
  onMouseMove={(e) => {
    if (startY !== null) {
      const diff = e.clientY - startY;
      if (diff > 0) setTranslateY(diff);
    }
  }}
  onMouseUp={(e) => {
    if (translateY > 160) {
      setIsMiniPlayer(true);
      setShowWatchModal(false);
    }
    setTranslateY(0);
    setStartY(null);
  }}
  style={{
    transform: `translateY(${translateY}px)`,
    transition: startY ? "none" : "transform 0.25s ease"
  }}
>

            <div className="mt-6 flex justify-end gap-2">
              <button className="px-4 py-2 rounded bg-gray-700 text-white" onClick={() => setShowGlobalSettings(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
