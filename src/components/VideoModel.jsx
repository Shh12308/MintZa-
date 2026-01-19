// src/pages/VideoModule.jsx
import { useState, useEffect, useRef } from "react";
import { usePlayer } from "../context/PlayerContext";
import ShakaVideo from "../components/ShakaVideo";
import { useNavigate, useParams } from "react-router-dom";
import { HomeIcon } from '@heroicons/react/24/solid';
// Or if you're using lucide-react:
import { Home } from "lucide-react";
// And then use <Home /> instead of <HomeIcon />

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

  const videoElRef = useRef(null); // points to <video> element
  const shakaApiRef = useRef(null); // will hold {getVariantTracks, selectVariantTrack, shakaPlayer}

  /* ----------------------
     UI state (kept concise)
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

  const [skipForward, setSkipForward] = useState(() => {
    const v = localStorage.getItem("skipForward"); return v ? parseInt(v, 10) : 10;
  });
  const [skipBackward, setSkipBackward] = useState(() => {
    const v = localStorage.getItem("skipBackward"); return v ? parseInt(v, 10) : 10;
  });
  useEffect(() => localStorage.setItem("skipForward", skipForward), [skipForward]);
  useEffect(() => localStorage.setItem("skipBackward", skipBackward), [skipBackward]);

  const [skipFeedback, setSkipFeedback] = useState(null);
  const lastTapRef = useRef(0);
  const accumulatedSkipRef = useRef(0);
  const skipTimeoutRef = useRef(null);
  const [tapSide, setTapSide] = useState(null);

  const [qualityMenu, setQualityMenu] = useState(false);
  const [quality, setQuality] = useState("auto");
  const [speedMenu, setSpeedMenu] = useState(false);
  const speeds = [0.25, 0.5, 1, 1.25, 1.5, 2];
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const [subtitles, setSubtitles] = useState([]);
  const [subtitleTrackIndex, setSubtitleTrackIndex] = useState(-1);

  const [theaterMode, setTheaterMode] = useState(false);

  // mini-player drag & state
  const [miniPos, setMiniPos] = useState({ x: 10, y: 10 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  const [showSettings, setShowSettings] = useState(false);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);

  const [creatorEarnings, setCreatorEarnings] = useState(0);

  /* ----------------------
     Fetch lists (videos/livestreams)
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
        if (resVideos.ok) setVideos(dataVideos.videos || []);
        if (resLive.ok) setLivestreams(dataLive.streams || []);
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

   // State for selected format
const [selectedFormat, setSelectedFormat] = useState("vp9");

// Auto-detect supported format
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
     Load route id -> currentVideo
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
     When currentVideo changes -> fetch comments/stats/subtitles
  ----------------------*/
  useEffect(() => {
    if (!currentVideo) return;
    setViews(currentVideo.views || 0);
    setLikes(currentVideo.likes || 0);
    setDislikes(currentVideo.dislikes || 0);
    setLiked(currentVideo.liked || false);
    setDisliked(currentVideo.disliked || false);

    const fetchVideoData = async () => {
      try {
        const resComments = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
        const dataComments = await resComments.json();
        if (resComments.ok) setComments(dataComments.comments || []);

        const resSubs = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/subtitles`, { credentials: "include" });
        if (resSubs.ok) {
          const d = await resSubs.json();
          setSubtitles(d.subtitles || []);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideoData();

    // quick earnings calc
    const computeEarnings = (l, s, v) => {
      const likeGroups = Math.floor((l || 0) / 10);
      const subGroups = Math.floor((s || 0) / 10);
      const viewGroups = Math.floor((v || 0) / 10);
      return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
    };
    setCreatorEarnings(computeEarnings(currentVideo.likes || 0, currentVideo.channelSubscribers || 0, currentVideo.views || 0));
  }, [currentVideo]);

  /* ----------------------
     Shaka player ready callback
     - store helpers in shakaApiRef
     - attach events (ended/play/pause/timeupdate)
  ----------------------*/
useEffect(() => {
  const video = videoElRef.current;
  if (!video) return;

  const onPlay = () => {};
  const onEnded = () => {
    const idx = videos.findIndex(v => String(v.id) === String(currentVideo?.id));
    const next = videos[idx + 1];
    if (next) {
      setCurrentVideo(next);
      navigate(`/watch/${next.id}`);
    }
  };

  video.addEventListener("play", onPlay);
  video.addEventListener("ended", onEnded);

  return () => {
    video.removeEventListener("play", onPlay);
    video.removeEventListener("ended", onEnded);
  };
}, [videos, currentVideo, navigate, setCurrentVideo]); // removed videoElRef.current
   

  /* ----------------------
     onPlayerReady: called by ShakaVideo with helpers
  ----------------------*/
  const handlePlayerReady = (api) => {
    // api: { videoEl, shakaPlayer, getVariantTracks, selectVariantTrack, load }
    shakaApiRef.current = api;
    // expose video element
    videoElRef.current = api.videoEl;

    // set initial playbackRate
    try { api.videoEl.playbackRate = playbackSpeed; } catch {}
  };

  /* ----------------------
     Double-tap skip handler (tap container)
  ----------------------*/
  const handleTapSkip = (e) => {
    if (!videoElRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // support touch and mouse
    const clientX = e.clientX ?? (e.touches && e.touches[0] && e.touches[0].clientX) ?? rect.left;
    const x = clientX - rect.left;
    const backward = x < rect.width / 2;
    const skipAmount = backward ? skipBackward : skipForward;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 400;
    lastTapRef.current = now;

    if (isDoubleTap) accumulatedSkipRef.current += skipAmount;
    else accumulatedSkipRef.current = skipAmount;

    try {
      if (backward) videoElRef.current.currentTime = Math.max(0, videoElRef.current.currentTime - accumulatedSkipRef.current);
      else videoElRef.current.currentTime = Math.min(videoElRef.current.duration || Infinity, videoElRef.current.currentTime + accumulatedSkipRef.current);
    } catch (err) {}

    setTapSide(backward ? "left" : "right");
    setSkipFeedback(`${backward ? "-" : "+"}${accumulatedSkipRef.current}s`);

    clearTimeout(skipTimeoutRef.current);
    skipTimeoutRef.current = setTimeout(() => {
      accumulatedSkipRef.current = 0;
      setSkipFeedback(null);
      setTapSide(null);
    }, 600);
  };

  /* ----------------------
     Quality switching (via shakaApiRef)
  ----------------------*/
  const openQualityMenu = () => {
    // toggle menu
    setQualityMenu((q) => !q);
  };

  const getQualityOptions = () => {
    const api = shakaApiRef.current;
    if (!api || !api.getVariantTracks) return [{ id: "auto", label: "Auto" }];
    const tracks = api.getVariantTracks();
    // normalize by unique height/bitrate combos
    const uniq = [];
    const seen = new Set();
    tracks.forEach((t) => {
      const k = `${t.height || 0}x${t.bandwidth || 0}`;
      if (!seen.has(k)) {
        seen.add(k);
        uniq.push({ id: k, label: (t.height ? `${t.height}p` : `${Math.round((t.bandwidth||0)/1000)}kbps`), track: t });
      }
    });
    return [{ id: "auto", label: "Auto" }, ...uniq];
  };

  const selectQuality = (option) => {
    if (option.id === "auto") {
      // enable ABR
      try { shakaApiRef.current.shakaPlayer.configure({ abr: { enabled: true } }); } catch {}
      setQuality("auto");
      setQualityMenu(false);
      return;
    }
    // find the variant track that matches height or bandwidth
    const api = shakaApiRef.current;
    if (!api) return;
    const tracks = api.getVariantTracks();
    const match = tracks.find((t) => {
      const k = `${t.height || 0}x${t.bandwidth || 0}`;
      return k === option.id;
    });
    if (match) {
      try {
        // disable ABR and select
        api.shakaPlayer.configure({ abr: { enabled: false } });
        api.selectVariantTrack(match, /* clearBuffer */ true);
        setQuality(option.label);
      } catch (err) { console.warn(err); }
    }
    setQualityMenu(false);
  };

  /* ----------------------
     Subtitle selection
  ----------------------*/
  const selectSubtitleTrack = (index) => {
    const video = videoElRef.current;
    if (!video) return;
    const tracks = Array.from(video.textTracks || []);
    tracks.forEach((t, i) => { t.mode = i === index ? "showing" : "disabled"; });
    setSubtitleTrackIndex(index);
  };

  /* ----------------------
     Subtitle upload
  ----------------------*/
  const handleUploadSubtitle = async (file) => {
    if (!currentVideo || !file) return;
    const fd = new FormData();
    fd.append("subtitle", file);
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/subtitles`, {
        method: "POST", credentials: "include", body: fd
      });
      if (res.ok) {
        const d = await res.json();
        setSubtitles((prev) => [...prev, d.subtitle]);
      }
    } catch (err) { console.error(err); }
  };

  /* ----------------------
     Mini-player drag handlers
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
    const clampedX = Math.max(0, Math.min(window.innerWidth - 320, newX));
    const clampedY = Math.max(0, Math.min(window.innerHeight - 90, newY));
    setMiniPos({ x: clampedX, y: clampedY });
  };
  const handleMiniDragEnd = () => setIsDraggingMini(false);

  /* ----------------------
     Like / Dislike / Comments (brief)
  ----------------------*/
  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    setLiked(newLiked);
    if (newLiked && disliked) setDisliked(false);
    setLikes((p) => p + (newLiked ? 1 : -1));
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/like`, { method: "POST", credentials: "include" });
    } catch (err) {}
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    setDisliked(newDisliked);
    if (newDisliked && liked) setLiked(false);
    setDislikes((p) => p + (newDisliked ? 1 : -1));
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/dislike`, { method: "POST", credentials: "include" });
    } catch (err) {}
  };

  /* ----------------------
     Render
  ----------------------*/
  return (
    <div className={`bg-gray-900 min-h-screen text-white p-6 ${theaterMode ? "max-w-[1200px] mx-auto" : ""}`}>

      {/* inline quick styles */}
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
          <button onClick={() => setTheaterMode((p) => !p)} className="text-white bg-gray-800 px-3 py-1 rounded hover:bg-gray-700">{theaterMode ? "Exit Theater" : "Theater"}</button>
        </div>
      </header>

      {/* Player area */}
      {currentVideo && (
        <div className="mb-6">
          {/* small controls */}
          <div className="flex items-center gap-2 mb-3">
            <div className="relative">
              <button className="px-3 py-1 bg-gray-700 rounded" onClick={() => setSpeedMenu((p) => !p)}>Speed {playbackSpeed}x</button>
              {speedMenu && (
                <div className="absolute bg-black p-2 rounded shadow top-10">
                  {speeds.map((s) => (
                    <div key={s} className="text-white px-3 py-1 hover:bg-gray-600 cursor-pointer"
                      onClick={() => {
                        setPlaybackSpeed(s);
                        try { if (videoElRef.current) videoElRef.current.playbackRate = s; } catch {}
                        setSpeedMenu(false);
                      }}>{s}x</div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative ml-2">
              <button className="px-3 py-1 bg-gray-700 rounded" onClick={openQualityMenu}>Quality {quality}</button>
              {qualityMenu && (
                <div className="absolute bg-black p-2 rounded shadow top-10">
                  {getQualityOptions().map((o) => (
                    <div key={o.id} className="text-white px-3 py-1 hover:bg-gray-600 cursor-pointer" onClick={() => selectQuality(o)}>{o.label}</div>
                  ))}
                </div>
              )}
            </div>

            <div className="ml-auto text-sm text-gray-300">
              Earnings: <span className="text-green-400 font-semibold">£{creatorEarnings.toFixed(2)}</span>
            </div>
          </div>

          {/* Player container */}
          <div
            className="relative"
            onClick={handleTapSkip}
            style={{ touchAction: "none" }}
          >
            <ShakaVideo
              playerRef={videoElRef}
              src={(currentVideo?.qualitySources && currentVideo.qualitySources[quality] && quality !== "auto") ? currentVideo.qualitySources[quality] : currentVideo?.src}
              subtitles={subtitles.map(s => ({ src: s.src, label: s.label, language: s.lang }))}
              autoplay
              controls
              onPlayerReady={(api) => {
                handlePlayerReady(api);
              }}
            />

            {/* skip overlays */}
            {tapSide === "left" && <div className="absolute left-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40"><BackwardArrow /></div>}
            {tapSide === "right" && <div className="absolute right-6 inset-y-0 flex items-center arrow-fade pointer-events-none z-40"><ForwardArrow /></div>}
            {skipFeedback && <div className="absolute inset-0 flex items-center justify-center text-white text-5xl font-bold pointer-events-none select-none z-40">{skipFeedback}</div>}
          </div>

          {/* Subtitle uploader & selector */}
          <div className="mb-4 flex items-center gap-3 mt-4">
            <label className="text-sm text-gray-300">Subtitles:</label>
            <input type="file" accept=".vtt" onChange={(e) => handleUploadSubtitle(e.target.files[0])} className="text-sm" />
            <div className="flex gap-2 items-center">
              {subtitles.map((s, i) => (
                <button key={i} className={`px-2 py-1 rounded ${subtitleTrackIndex === i ? "bg-blue-600" : "bg-gray-700"}`} onClick={() => selectSubtitleTrack(i)}>{s.label}</button>
              ))}
              <button onClick={() => selectSubtitleTrack(-1)} className="px-2 py-1 rounded bg-gray-700">Off</button>
            </div>
          </div>

          {/* Title + actions */}
          <h2 className="text-2xl font-bold mt-2">{currentVideo.title}</h2>
          <div className="flex items-center gap-4 mt-2 mb-4">
            <button onClick={handleLike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700 relative overflow-hidden">
              <span className={liked ? "like-burst" : ""}><HeartIcon filled={liked} /></span>
              {likes}
            </button>

            <button onClick={handleDislike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><DislikeIcon filled={disliked} /> {dislikes}</button>

            <button className="px-3 py-1 rounded bg-gray-700" onClick={() => navigator.clipboard.writeText(window.location.href)}>Share</button>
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

           {/* Download (Premium only) */}
{currentVideo?.isPremium && (currentVideo.qualitySources?.vp9 || currentVideo.qualitySources?.mp4) && (
  <div className="flex items-center gap-2 mt-2">
    <label className="text-sm text-gray-300">Download:</label>
    <select
      className="bg-gray-700 text-white px-2 py-1 rounded"
      value={selectedFormat}
      onChange={(e) => setSelectedFormat(e.target.value)}
    >
      {currentVideo.qualitySources?.vp9 && <option value="vp9">VP9/WebM</option>}
      {currentVideo.qualitySources?.mp4 && <option value="mp4">MP4</option>}
    </select>
    <a
      href={
        selectedFormat === "vp9"
          ? currentVideo.qualitySources.vp9
          : currentVideo.qualitySources.mp4
      }
      download={`${currentVideo.title}.${selectedFormat === "vp9" ? "webm" : "mp4"}`}
      className="px-3 py-1 rounded bg-green-600 text-white"
    >
      Download
    </a>
  </div>
)}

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

      {/* Mini player */}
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
          onClick={() => setIsMiniPlayer(false)}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
        >
          <video src={(currentVideo?.qualitySources && currentVideo.qualitySources[quality] && quality !== "auto") ? currentVideo.qualitySources[quality] : currentVideo?.src} className="h-full w-1/3 object-cover rounded" autoPlay muted playsInline />
          <div className="flex-1 ml-3">
            <div className="text-white text-sm truncate">{currentVideo.title}</div>
            <div className="text-gray-400 text-xs mt-1">Tap to expand · Swipe sideways to dismiss</div>
          </div>
          <button className="text-white ml-2 mr-1 text-xl" onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); setCurrentVideo(null); }}>✕</button>
        </div>
      )}

      {/* Settings modal */}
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
            </div>

            <button className="mt-6 bg-gray-700 w-full py-2 rounded text-white text-lg" onClick={() => setShowSettings(false)}>Done</button>
          </div>
        </div>
      )}

      {/* Global settings */}
      {showGlobalSettings && (
        <div className="fixed inset-0 bg-black/70 z-70 flex items-center justify-center overflow-hidden" onMouseDown={() => setShowGlobalSettings(false)}>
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
