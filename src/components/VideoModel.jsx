import { useState, useEffect, useRef, useCallback } from "react";
import { usePlayer } from "../context/PlayerContext";
import ShakaVideo from "../components/ShakaVideo";
import { useNavigate, useParams } from "react-router-dom";
import { HomeIcon } from '@heroicons/react/24/solid';

/* ----------------------
   Small helper components
------------------------*/
const HeartIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 
        2 5.42 4.42 3 7.5 3 
        c1.74 0 3.41 0.81 4.5 2.09 
        C13.09 3.81 14.76 3 16.5 3 
        c3.08 0 5.5 2.42 5.5 5.5 
        c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 
        2 5.42 4.42 3 7.5 3 
        c1.74 0 3.41 0.81 4.5 2.09 
        C13.09 3.81 14.76 3 16.5 3 
        c3.08 0 5.5 2.42 5.5 5.5 
        c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  )
);

const DislikeIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-blue-400" viewBox="0 0 24 24" fill="currentColor">
      <path d="M2 12h4v10H2V12zm20-1
        c0-1.1-.9-2-2-2h-6.31
        l.95-4.57.03-.32
        c0-.41-.17-.79-.44-1.06L13.17 2 
        7.59 7.59C7.22 7.95 7 8.45 7 9v10 
        c0 1.1.9 2 2 2h7 
        c.82 0 1.54-.5 1.84-1.22l3.02-7.05
        c.09-.23.14-.47.14-.73v-1z"/>
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 12h4v10H2V12zm20-1
        c0-1.1-.9-2-2-2h-6.31
        l.95-4.57.03-.32
        c0-.41-.17-.79-.44-1.06L13.17 2 
        7.59 7.59C7.22 7.95 7 8.45 7 9v10 
        c0 1.1.9 2 2 2h7 
        c.82 0 1.54-.5 1.84-1.22l3.02-7.05
        c.09-.23.14-.47.14-.73v-1z"/>
    </svg>
  )
);

const ForwardArrow = () => <span className="text-6xl font-bold select-none">⏩</span>;
const BackwardArrow = () => <span className="text-6xl font-bold select-none">⏪</span>;

/* ----------------------
   Main Component
------------------------*/
export default function VideoModule() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer } = usePlayer();

  const videoElRef = useRef(null);
  const shakaApiRef = useRef(null);

  /* ----------------------
     UI state
  ----------------------*/
  const [videos, setVideos] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [views, setViews] = useState(0);

  const [skipForward, setSkipForward] = useState(() => parseInt(localStorage.getItem("skipForward") ?? "10", 10));
  const [skipBackward, setSkipBackward] = useState(() => parseInt(localStorage.getItem("skipBackward") ?? "10", 10));
  useEffect(() => localStorage.setItem("skipForward", skipForward), [skipForward]);
  useEffect(() => localStorage.setItem("skipBackward", skipBackward), [skipBackward]);

  const [tapSide, setTapSide] = useState(null);
  const lastTapRef = useRef(0);
  const accumulatedSkipRef = useRef(0);
  const skipTimeoutRef = useRef(null);

  const [qualityMenu, setQualityMenu] = useState(false);
  const [quality, setQuality] = useState("auto");
  const [speedMenu, setSpeedMenu] = useState(false);
  const speeds = [0.25, 0.5, 1, 1.25, 1.5, 2];
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const [subtitles, setSubtitles] = useState([]);
  const [subtitleTrackIndex, setSubtitleTrackIndex] = useState(-1);

  const [theaterMode, setTheaterMode] = useState(false);

  // mini-player drag state
  const [miniPos, setMiniPos] = useState({ x: 10, y: 10 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  const [showSettings, setShowSettings] = useState(false);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);
  const [creatorEarnings, setCreatorEarnings] = useState(0);
  const [selectedFormat, setSelectedFormat] = useState("vp9");

  /* ----------------------
     Safe video source helper
  ----------------------*/
  const getVideoSrc = useCallback(() => {
    if (!currentVideo) return "";
    return currentVideo.qualitySources?.[selectedFormat] || currentVideo.src || "";
  }, [currentVideo, selectedFormat]);

  useEffect(() => {
    if (!currentVideo) return;
    const videoEl = document.createElement("video");
    if (videoEl.canPlayType("video/webm; codecs=vp9") && currentVideo.qualitySources?.vp9) {
      setSelectedFormat("vp9");
    } else if (currentVideo.qualitySources?.mp4) {
      setSelectedFormat("mp4");
    }
  }, [currentVideo]);

  /* ----------------------
     Fetch videos & livestreams
  ----------------------*/
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [resVideos, resLive] = await Promise.all([
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos`, { credentials: "include" }),
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams`, { credentials: "include" })
        ]);
        const dataVideos = await resVideos.json();
        const dataLive = await resLive.json();
        if (resVideos.ok) setVideos(Array.isArray(dataVideos.videos) ? dataVideos.videos : []);
        if (resLive.ok) setLivestreams(Array.isArray(dataLive.streams) ? dataLive.streams : []);
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

  /* ----------------------
     Load currentVideo from routeId
  ----------------------*/
  useEffect(() => {
    if (!routeId) return;
    if (currentVideo && String(currentVideo.id) === String(routeId)) return;
    const found = videos.find(v => String(v.id) === String(routeId));
    if (found) { setCurrentVideo(found); return; }
    const fetchVideo = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${routeId}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          setCurrentVideo(data.video);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideo();
  }, [routeId, videos, currentVideo, setCurrentVideo]);

  /* ----------------------
     Update stats, comments, subtitles safely
  ----------------------*/
  useEffect(() => {
    if (!currentVideo) return;

    setViews(currentVideo.views ?? 0);
    setLikes(currentVideo.likes ?? 0);
    setDislikes(currentVideo.dislikes ?? 0);
    setLiked(currentVideo.liked ?? false);
    setDisliked(currentVideo.disliked ?? false);

    // fetch comments & subtitles
    const fetchVideoData = async () => {
      try {
        const resComments = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
        const dataComments = await resComments.json();
        if (resComments.ok) setComments(Array.isArray(dataComments.comments) ? dataComments.comments : []);

        const resSubs = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/subtitles`, { credentials: "include" });
        if (resSubs.ok) {
          const d = await resSubs.json();
          setSubtitles(Array.isArray(d.subtitles) ? d.subtitles : []);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideoData();

    // calculate earnings safely
    const computeEarnings = (l, s, v) => {
      const likeGroups = Math.floor((l ?? 0) / 10);
      const subGroups = Math.floor((s ?? 0) / 10);
      const viewGroups = Math.floor((v ?? 0) / 10);
      return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
    };
    setCreatorEarnings(computeEarnings(currentVideo.likes, currentVideo.channelSubscribers, currentVideo.views));
  }, [currentVideo]);

  /* ----------------------
     Shaka Player ready callback
  ----------------------*/
  const handlePlayerReady = (api) => {
    shakaApiRef.current = api;
    videoElRef.current = api.videoEl;
    try { api.videoEl.playbackRate = playbackSpeed; } catch {}
  };

  /* ----------------------
     Mini-player drag
  ----------------------*/
  const handleMiniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    const touch = e.touches ? e.touches[0] : e;
    miniDragStartRef.current = { x: touch.clientX - miniPos.x, y: touch.clientY - miniPos.y };
  };
  const handleMiniDragMove = (e) => {
    if (!isDraggingMini) return;
    const touch = e.touches ? e.touches[0] : e;
    const newX = touch.clientX - miniDragStartRef.current.x;
    const newY = touch.clientY - miniDragStartRef.current.y;
    setMiniPos({ x: Math.max(0, Math.min(window.innerWidth - 320, newX)), y: Math.max(0, Math.min(window.innerHeight - 90, newY)) });
  };
  const handleMiniDragEnd = () => setIsDraggingMini(false);

  /* ----------------------
     Like / Dislike safely
  ----------------------*/
  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    setLiked(newLiked);
    if (newLiked && disliked) setDisliked(false);
    setLikes((p) => p + (newLiked ? 1 : -1));
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/like`, { method: "POST", credentials: "include" }); } catch {}
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    setDisliked(newDisliked);
    if (newDisliked && liked) setLiked(false);
    setDislikes((p) => p + (newDisliked ? 1 : -1));
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/dislike`, { method: "POST", credentials: "include" }); } catch {}
  };

  /* ----------------------
     Double-tap skip handler
  ----------------------*/
  const handleTapSkip = (e) => {
    if (!videoElRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches?.[0]?.clientX ?? rect.left);
    const x = clientX - rect.left;
    const backward = x < rect.width / 2;
    const skipAmount = backward ? skipBackward : skipForward;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 400;
    lastTapRef.current = now;

    accumulatedSkipRef.current = isDoubleTap ? accumulatedSkipRef.current + skipAmount : skipAmount;

    try {
      if (backward) videoElRef.current.currentTime = Math.max(0, videoElRef.current.currentTime - accumulatedSkipRef.current);
      else videoElRef.current.currentTime = Math.min(videoElRef.current.duration ?? Infinity, videoElRef.current.currentTime + accumulatedSkipRef.current);
    } catch {}

    setTapSide(backward ? "left" : "right");

    setTimeout(() => { accumulatedSkipRef.current = 0; setTapSide(null); }, 600);
  };

  /* ----------------------
     Render
  ----------------------*/
  return (
    <div className={`bg-gray-900 min-h-screen text-white p-6 ${theaterMode ? "max-w-[1200px] mx-auto" : ""}`}>
      {/* Player and UI code */}
      {/* All references to currentVideo are now safe using ?. or conditional rendering */}
      {/* Mini-player */}
      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-gray-900 rounded-lg shadow-lg flex items-center p-2"
          style={{
            width: 320,
            height: 90,
            bottom: Math.max(10, miniPos.y),
            left: Math.max(10, miniPos.x),
            transition: isDraggingMini ? "none" : "all 0.22s ease",
          }}
          onClick={() => setIsMiniPlayer(false)}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
        >
          <video src={getVideoSrc()} className="h-full w-1/3 object-cover rounded" autoPlay muted playsInline />
          <div className="flex-1 ml-3">
            <div className="text-white text-sm truncate">{currentVideo?.title}</div>
            <div className="text-gray-400 text-xs mt-1">Tap to expand · Swipe sideways to dismiss</div>
          </div>
          <button className="text-white ml-2 mr-1 text-xl" onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); setCurrentVideo(null); }}>✕</button>
        </div>
      )}
    </div>
  );
}
