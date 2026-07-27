import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUnifiedVideo } from "../context/UnifiedVideoContext";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BACKEND } from "../utils/api";
import {
  HandThumbUpIcon,
  HandThumbDownIcon,
  ShareIcon,
  BookmarkIcon,
  ArrowsPointingOutIcon,
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  RectangleStackIcon,
  XMarkIcon,
  EllipsisHorizontalIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClipboardDocumentIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/solid';

(() => {
  const originalError = console.error;
  const patterns = ['AbortError', 'NotAllowedError'];
  const shouldSuppress = (args) => args.some(arg => typeof arg === 'string' && patterns.some(p => arg.includes(p)));
  console.error = function (...args) { if (!shouldSuppress(args)) originalError.apply(console, args); };
})();

/* ─── Helpers ─── */
const formatNumber = (num) => {
  if (!num) return "0";
  if (typeof num === 'string') return num;
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const formatTime = (secs) => {
  if (isNaN(secs) || !isFinite(secs)) return "0:00";
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return "";
  const diffMs = new Date() - new Date(dateString);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);
  const diffYears = Math.floor(diffDays / 365);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffWeeks < 4) return `${diffWeeks}w ago`;
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${diffYears}y ago`;
};

const mapVideo = (v) => ({
  ...v,
  channelName: v.username || v.channelName || "Unknown",
  channelAvatar: v.avatar || v.profile_url || v.channelAvatar || "",
  channelSubscribers: v.subscriber_count || v.channelSubscribers || 0,
  src: v.video_url || v.src || "",
  thumbnail: v.thumbnail_url || v.thumbnail || "",
  timeAgo: formatTimeAgo(v.created_at) || v.timeAgo || "",
  createdAt: v.created_at || v.createdAt || "",
  subtitles: v.auto_captions || v.subtitles || [],
});

/* ─── Share Modal ─── */
function ShareModal({ show, onClose, videoTitle }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const socials = [
    { name: 'WhatsApp', color: '#25D366', icon: '💬', url: `https://wa.me/?text=${encodeURIComponent(videoTitle + ' ' + url)}` },
    { name: 'Twitter', color: '#1DA1F2', icon: '𝕏', url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(videoTitle)}&url=${encodeURIComponent(url)}` },
    { name: 'Facebook', color: '#1877F2', icon: 'f', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { name: 'Telegram', color: '#0088cc', icon: '✈️', url: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(videoTitle)}` },
    { name: 'Reddit', color: '#FF4500', icon: 'R', url: `https://reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(videoTitle)}` },
    { name: 'Email', color: '#EA4335', icon: '✉️', url: `mailto:?subject=${encodeURIComponent(videoTitle)}&body=${encodeURIComponent(url)}` },
  ];

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70" />
      <div
        className="relative bg-[#282828] w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="w-10 h-1 bg-gray-600 rounded-full" />
        </div>

        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-lg font-semibold">Share</h3>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-full transition">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Link copy */}
        <div className="px-5 pb-4">
          <div className="flex items-center gap-2 bg-[#1a1a1a] rounded-lg border border-white/10 overflow-hidden">
            <input
              type="text"
              readOnly
              value={url}
              className="flex-1 bg-transparent text-sm text-gray-300 px-3 py-2.5 outline-none truncate"
            />
            <button
              onClick={handleCopy}
              className={`px-4 py-2.5 text-sm font-medium transition whitespace-nowrap ${copied ? 'text-green-400' : 'text-blue-400 hover:text-blue-300'}`}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Social apps */}
        <div className="px-5 pb-6">
          <div className="grid grid-cols-4 gap-4">
            {socials.map(s => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-2 group"
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg transition-transform group-hover:scale-110"
                  style={{ backgroundColor: s.color }}
                >
                  {s.icon}
                </div>
                <span className="text-[11px] text-gray-400 group-hover:text-gray-200 transition">{s.name}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </div>
  );
}

/* ─── Main Component ─── */
export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, loadVideoById, videoLoading, videoError: contextVideoError } = useUnifiedVideo();
  const { user } = useAuth() || {};

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const controlsTimeout = useRef(null);
  const lastTapRef = useRef(0);
  const playerWrapperRef = useRef(null);

  // Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [buffered, setBuffered] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  // Seek feedback
  const [seekDirection, setSeekDirection] = useState(null);

  // Mini Player
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);

  // Share
  const [showShare, setShowShare] = useState(false);

  // Sort
  const [commentSort, setCommentSort] = useState('top');
  const [showSortMenu, setShowSortMenu] = useState(false);

  // Data State
  const [videos, setVideos] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [saved, setSaved] = useState(false);

  // ─── Video Loading ───
  useEffect(() => {
    if (!routeId) return;
    if (currentVideo && String(currentVideo.id) === String(routeId)) return;
    loadVideoById(routeId);
  }, [routeId]);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/videos`, { credentials: "include" }).catch(() => null);
        if (res && res.ok) {
          const dataVideos = await res.json();
          setVideos((Array.isArray(dataVideos.data) ? dataVideos.data : []).map(mapVideo));
        }
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

  useEffect(() => {
    if (!currentVideo) return;
    const mapped = mapVideo(currentVideo);
    setCurrentVideo(mapped);
    setLikes(mapped.likes || 0);
    setDislikes(mapped.dislikes || 0);
    setLiked(false);
    setDisliked(false);
    setShowDescription(false);
    setShowMiniPlayer(false);
    window.scrollTo(0, 0);
  }, [currentVideo?.id]);

  // ─── Fetch comments when video changes ───
  useEffect(() => {
    if (!currentVideo?.id) return;
    const fetchComments = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/videos/${currentVideo.id}/comments`, { credentials: "include" }).catch(() => null);
        if (res && res.ok) {
          const data = await res.json();
          setComments(Array.isArray(data.data) ? data.data : []);
        }
      } catch { /* use empty */ }
    };
    fetchComments();
  }, [currentVideo?.id]);

  // ─── Mini Player via IntersectionObserver ───
  useEffect(() => {
    if (!playerWrapperRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && isPlaying) {
          setShowMiniPlayer(true);
        } else if (entry.isIntersecting) {
          setShowMiniPlayer(false);
        }
      },
      { threshold: 0, rootMargin: '-100px 0px 0px 0px' }
    );
    observer.observe(playerWrapperRef.current);
    return () => observer.disconnect();
  }, [isPlaying]);

  // ─── Video Events ───
  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => setIsPlaying(false));
    } else {
      videoRef.current.pause();
    }
  }, []);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleProgress = () => {
    if (!videoRef.current) return;
    const buf = videoRef.current.buffered;
    if (buf.length > 0) {
      setBuffered(buf.end(buf.length - 1));
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.volume = volume;
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const handleProgressClick = (e) => {
    if (!progressRef.current || !videoRef.current || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    videoRef.current.currentTime = pos * duration;
    setCurrentTime(pos * duration);
  };

  const handleProgressTouch = (e) => {
    if (!progressRef.current || !videoRef.current || !duration) return;
    const touch = e.touches[0];
    const rect = progressRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width));
    videoRef.current.currentTime = pos * duration;
    setCurrentTime(pos * duration);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    if (!videoRef.current) return;
    videoRef.current.volume = val;
    setVolume(val);
    if (val === 0) {
      videoRef.current.muted = true;
      setIsMuted(true);
    } else if (isMuted) {
      videoRef.current.muted = false;
      setIsMuted(false);
    }
  };

  // ─── Fullscreen ───
  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        return;
      }
      if (videoRef.current?.webkitEnterFullscreen) {
        videoRef.current.webkitEnterFullscreen();
        return;
      }
      if (containerRef.current) {
        const el = containerRef.current;
        if (el.requestFullscreen) el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
    } catch (err) { console.warn("Fullscreen:", err); }
  };

  // ─── Controls Auto-hide ───
  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    if (isPlaying) {
      controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [isPlaying]);

  useEffect(() => {
    if (isPlaying) {
      controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
    } else {
      setShowControls(true);
    }
    return () => clearTimeout(controlsTimeout.current);
  }, [isPlaying]);

  // ─── Double-tap to seek ───
  const handlePlayerClick = useCallback((e) => {
    if (e.target.closest('.yt-controls')) return;
    const now = Date.now();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const x = clientX - rect.left;
    const isLeft = x < rect.width / 2;

    if (now - lastTapRef.current < 300 && lastTapRef.current > 0) {
      if (videoRef.current) {
        if (isLeft) {
          videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
          setSeekDirection('left');
        } else {
          videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
          setSeekDirection('right');
        }
        setTimeout(() => setSeekDirection(null), 700);
      }
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    if (showControls) {
      setShowControls(false);
      clearTimeout(controlsTimeout.current);
    } else {
      showControlsTemporarily();
    }
  }, [duration, showControls, showControlsTemporarily]);

  // ─── Keyboard Shortcuts ───
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowleft':
          e.preventDefault();
          if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
          break;
        case 'arrowright':
          e.preventDefault();
          if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 5);
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, duration]);

  // ─── Actions ───
  const handleLike = async () => {
    if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return;
    setLiked(prev => {
      const next = !prev;
      setLikes(l => next ? l + 1 : l - 1);
      if (next) setDisliked(false), setDislikes(d => d - 1);
      return next;
    });
  };

  const handleDislike = async () => {
    if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return;
    setDisliked(prev => {
      const next = !prev;
      setDislikes(d => next ? d + 1 : d - 1);
      if (next) setLiked(false), setLikes(l => l - 1);
      return next;
    });
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const comment = {
      id: Date.now(),
      authorAvatar: user?.avatar || user?.profile_url || '',
      authorName: user?.username || user?.name || "You",
      timeAgo: "Just now",
      text: newComment,
      likes: 0,
    };
    setComments(prev => [comment, ...prev]);
    setNewComment("");
  };

  const handleMiniPlayerClose = () => {
    setShowMiniPlayer(false);
  };

  const handleMiniPlayerExpand = () => {
    playerWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ─── Loading / Error ───
  if (contextVideoError && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-8">
      <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mb-4" />
      <h2 className="text-xl font-bold">Failed to load video</h2>
      <p className="text-gray-400 mt-2 text-sm">Something went wrong. Please try again.</p>
      <button onClick={() => loadVideoById(routeId)} className="mt-6 px-6 py-2.5 bg-white text-black rounded-full font-medium hover:bg-gray-200 transition">
        Retry
      </button>
    </div>
  );

  if (videoLoading && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-2 border-gray-600 border-t-white rounded-full animate-spin" />
    </div>
  );

  if (!currentVideo) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const bufferedProgress = duration ? (buffered / duration) * 100 : 0;
  const filteredVideos = videos.filter(v => String(v.id) !== String(currentVideo.id));

  return (
    <div className="bg-[#0f0f0f] min-h-screen text-white">
      {/* ─── Top Bar ─── */}
      <header className="sticky top-0 z-40 bg-[#0f0f0f]/95 backdrop-blur-sm border-b border-white/5">
        <div className="flex items-center gap-3 px-4 h-14 max-w-[1800px] mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 hover:bg-white/10 rounded-full transition flex-shrink-0"
          >
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-medium truncate">{currentVideo.title}</h1>
          </div>
          <button onClick={() => navigate('/')} className="p-2 hover:bg-white/10 rounded-full transition flex-shrink-0">
            <HomeIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className={`flex flex-col lg:flex-row ${theaterMode ? 'max-w-full' : 'max-w-[1800px] mx-auto'}`}>
        {/* ─── Main Column ─── */}
        <div className={`flex-1 min-w-0 ${theaterMode ? 'w-full' : ''}`}>

          {/* ─── Video Player ─── */}
          <div ref={playerWrapperRef} className={theaterMode ? 'w-full bg-black' : ''}>
            <div
              ref={containerRef}
              className="relative bg-black w-full aspect-video cursor-pointer select-none"
              onClick={handlePlayerClick}
              onMouseMove={showControlsTemporarily}
              onTouchMove={showControlsTemporarily}
            >
              <video
                ref={videoRef}
                src={currentVideo.src || currentVideo.video_url}
                className="w-full h-full object-contain"
                onTimeUpdate={handleTimeUpdate}
                onProgress={handleProgress}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => { setIsPlaying(false); setShowControls(true); }}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onEnded={() => { setIsPlaying(false); setShowControls(true); }}
                playsInline
              />

              {/* Buffering spinner */}
              {isBuffering && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <div className="w-12 h-12 border-3 border-white/20 border-t-white rounded-full animate-spin" />
                </div>
              )}

              {/* Center play button (paused) */}
              {!isPlaying && !isBuffering && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <div className="bg-black/60 w-16 h-16 rounded-full flex items-center justify-center">
                    <PlayIcon className="w-8 h-8 text-white ml-1" />
                  </div>
                </div>
              )}

              {/* Double-tap seek feedback */}
              {seekDirection && (
                <div className={`absolute top-1/2 -translate-y-1/2 ${seekDirection === 'left' ? 'left-[15%]' : 'right-[15%]'} pointer-events-none z-20`}>
                  <div className="bg-black/70 rounded-full p-4 flex flex-col items-center gap-1 animate-fade-out">
                    {seekDirection === 'left' ? (
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z" />
                      </svg>
                    )}
                    <span className="text-xs font-medium text-white">10s</span>
                  </div>
                </div>
              )}

              {/* ─── Always-visible thin progress line ─── */}
              <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/20 z-30 pointer-events-none">
                <div className="h-full bg-white/30" style={{ width: `${bufferedProgress}%` }} />
                <div className="h-full bg-red-600 absolute top-0 left-0" style={{ width: `${progress}%` }} />
              </div>

              {/* ─── Controls overlay ─── */}
              <div
                className={`yt-controls absolute bottom-0 left-0 right-0 z-20 transition-opacity duration-200 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={e => e.stopPropagation()}
              >
                <div className="bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-14 pb-0">
                  {/* Interactive progress bar */}
                  <div
                    ref={progressRef}
                    className="group/prog h-[5px] hover:h-[7px] bg-white/20 cursor-pointer transition-all relative mx-0"
                    onClick={handleProgressClick}
                    onTouchMove={handleProgressTouch}
                    onTouchStart={handleProgressTouch}
                  >
                    <div className="h-full bg-white/30 absolute top-0 left-0" style={{ width: `${bufferedProgress}%` }} />
                    <div className="h-full bg-red-600 relative" style={{ width: `${progress}%` }}>
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-red-600 rounded-full opacity-0 group-hover/prog:opacity-100 transition-opacity shadow-lg scale-75 group-hover/prog:scale-100" />
                    </div>
                  </div>

                  {/* Buttons row */}
                  <div className="flex items-center justify-between px-2 py-2.5">
                    <div className="flex items-center gap-1">
                      <button onClick={togglePlay} className="p-2 hover:bg-white/10 rounded-full transition">
                        {isPlaying
                          ? <PauseIcon className="w-5 h-5" />
                          : <PlayIcon className="w-5 h-5" />
                        }
                      </button>
                      <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10); }} className="p-2 hover:bg-white/10 rounded-full transition hidden sm:block">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0019 16V8a1 1 0 00-1.6-.8l-5.333 4zM4.066 11.2a1 1 0 000 1.6l5.334 4A1 1 0 0011 16V8a1 1 0 00-1.6-.8l-5.334 4z" /></svg>
                      </button>
                      <button onClick={() => { if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10); }} className="p-2 hover:bg-white/10 rounded-full transition hidden sm:block">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.933 12.8a1 1 0 000-1.6L6.6 7.2A1 1 0 005 8v8a1 1 0 001.6.8l5.333-4zM19.933 12.8a1 1 0 000-1.6l-5.333-4A1 1 0 0013 8v8a1 1 0 001.6.8l5.333-4z" /></svg>
                      </button>

                      {/* Volume */}
                      <div className="flex items-center group/vol">
                        <button onClick={toggleMute} className="p-2 hover:bg-white/10 rounded-full transition">
                          {isMuted || volume === 0
                            ? <SpeakerXMarkIcon className="w-5 h-5" />
                            : <SpeakerWaveIcon className="w-5 h-5" />
                          }
                        </button>
                        <div className="w-0 group-hover/vol:w-20 overflow-hidden transition-all duration-200">
                          <input
                            type="range"
                            min="0" max="1" step="0.05"
                            value={isMuted ? 0 : volume}
                            onChange={handleVolumeChange}
                            className="w-full h-1 accent-white cursor-pointer"
                          />
                        </div>
                      </div>

                      <span className="text-xs font-medium text-white/90 ml-2 tabular-nums">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <button onClick={() => setTheaterMode(!theaterMode)} className="p-2 hover:bg-white/10 rounded-full transition hidden sm:block" title="Theater mode">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9m11.25-6v4.5m0-4.5h-4.5m4.5 0L15 9m-11.25 6v4.5m0-4.5h4.5m-4.5 0L9 15m11.25 6l-3.75-3.75M15 15l3.75 3.75" /></svg>
                      </button>
                      <button onClick={toggleFullscreen} className="p-2 hover:bg-white/10 rounded-full transition" title="Fullscreen">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Video Info Section ─── */}
          <div className="px-4 lg:px-6 pt-3">

            {/* Title + Views */}
            <h1 className="text-lg lg:text-xl font-bold leading-snug">{currentVideo.title}</h1>
            <div className="flex items-center gap-2 text-sm text-gray-400 mt-1.5">
              <span>{formatNumber(currentVideo.views)} views</span>
              <span>•</span>
              <span>{currentVideo.timeAgo || new Date(currentVideo.createdAt).toLocaleDateString()}</span>
            </div>

            {/* ─── Action Buttons Row ─── */}
            <div className="flex items-center justify-between gap-2 mt-4 pb-4 border-b border-white/10 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {/* Like / Dislike */}
                <div className="flex bg-white/10 rounded-full overflow-hidden">
                  <button
                    onClick={handleLike}
                    className={`flex items-center gap-1.5 px-4 py-2 hover:bg-white/10 transition text-sm font-medium ${liked ? 'text-blue-400' : ''}`}
                  >
                    <HandThumbUpIcon className={`w-5 h-5 ${liked ? 'fill-blue-400' : ''}`} />
                    <span>{formatNumber(likes)}</span>
                  </button>
                  <div className="w-px bg-white/20" />
                  <button
                    onClick={handleDislike}
                    className={`flex items-center px-4 py-2 hover:bg-white/10 transition ${disliked ? 'text-blue-400' : ''}`}
                  >
                    <HandThumbDownIcon className={`w-5 h-5 ${disliked ? 'fill-blue-400' : ''}`} />
                  </button>
                </div>

                {/* Share */}
                <button
                  onClick={() => setShowShare(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-white/10 rounded-full hover:bg-white/20 transition text-sm font-medium"
                >
                  <ShareIcon className="w-5 h-5" />
                  <span className="hidden sm:inline">Share</span>
                </button>

                {/* Save */}
                <button
                  onClick={() => setSaved(s => !s)}
                  className={`flex items-center gap-1.5 px-4 py-2 bg-white/10 rounded-full hover:bg-white/20 transition text-sm font-medium ${saved ? 'text-blue-400' : ''}`}
                >
                  <BookmarkIcon className={`w-5 h-5 ${saved ? 'fill-blue-400' : ''}`} />
                  <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
                </button>

                {/* More */}
                <button className="flex items-center p-2 bg-white/10 rounded-full hover:bg-white/20 transition">
                  <EllipsisHorizontalIcon className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* ─── Channel Info Row ─── */}
            <div className="flex items-center justify-between gap-3 py-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentVideo.channelAvatar}
                  className="w-10 h-10 rounded-full flex-shrink-0 bg-gray-800"
                  alt=""
                  onError={e => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentVideo.channelName)}&background=333&color=fff`; }}
                />
                <div className="min-w-0">
                  <h3 className="font-medium text-sm truncate hover:text-gray-300 cursor-pointer">{currentVideo.channelName}</h3>
                  <p className="text-xs text-gray-400">{formatNumber(currentVideo.channelSubscribers)} subscribers</p>
                </div>
              </div>
              <button
                onClick={() => setSubscribed(s => !s)}
                className={`flex-shrink-0 px-5 py-2 rounded-full text-sm font-medium transition-all ${
                  subscribed
                    ? 'bg-white/10 text-white hover:bg-white/20'
                    : 'bg-white text-black hover:bg-gray-200'
                }`}
              >
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
            </div>

            {/* ─── Description ─── */}
            <div
              className={`relative mt-3 bg-white/5 hover:bg-white/[0.07] rounded-xl p-3 cursor-pointer transition-colors ${showDescription ? '' : 'max-h-[80px] overflow-hidden'}`}
              onClick={() => setShowDescription(d => !d)}
            >
              <p className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">
                {currentVideo.description || "No description available."}
              </p>
              {!showDescription && (
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white/5 to-transparent flex items-end justify-center pb-1">
                  <span className="text-sm font-medium text-gray-300 flex items-center gap-1">
                    Show more <ChevronDownIcon className="w-4 h-4" />
                  </span>
                </div>
              )}
              {showDescription && (
                <span className="text-sm font-medium text-gray-300 flex items-center gap-1 mt-2">
                  Show less <ChevronUpIcon className="w-4 h-4" />
                </span>
              )}
            </div>

            {/* ─── Comments Section ─── */}
            <div className="mt-6 pb-8">
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-lg font-bold">{formatNumber(comments.length)} Comments</h3>
                <div className="relative">
                  <button
                    onClick={() => setShowSortMenu(s => !s)}
                    className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7h6M3 12h10M3 17h14" /></svg>
                    Sort by
                  </button>
                  {showSortMenu && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setShowSortMenu(false)} />
                      <div className="absolute top-full left-0 mt-1 bg-[#282828] rounded-xl shadow-xl border border-white/10 py-1 z-20 min-w-[160px]">
                        <button
                          onClick={() => { setCommentSort('top'); setShowSortMenu(false); }}
                          className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition ${commentSort === 'top' ? 'text-white' : 'text-gray-400'}`}
                        >
                          Top comments
                        </button>
                        <button
                          onClick={() => { setCommentSort('newest'); setShowSortMenu(false); }}
                          className={`w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition ${commentSort === 'newest' ? 'text-white' : 'text-gray-400'}`}
                        >
                          Newest first
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Add comment */}
              <div className="flex gap-3 mb-8">
                <img
                  src={user?.avatar || user?.profile_url || `https://ui-avatars.com/api/?name=Me&background=333&color=fff`}
                  className="w-10 h-10 rounded-full flex-shrink-0 bg-gray-800"
                  alt=""
                />
                <form onSubmit={handleAddComment} className="flex-1">
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    className="w-full bg-transparent outline-none text-sm border-b border-white/10 focus:border-white/40 pb-1.5 transition placeholder-gray-500"
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    onFocus={e => e.target.placeholder = ''}
                    onBlur={e => e.target.placeholder = 'Add a comment...'}
                  />
                  {(newComment.trim() || document.activeElement === document.querySelector('input[placeholder="Add a comment..."]')) && (
                    <div className="flex justify-end gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setNewComment("")}
                        className="px-4 py-2 text-sm rounded-full hover:bg-white/10 transition font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-sm rounded-full bg-blue-500 font-medium hover:bg-blue-600 disabled:opacity-40 disabled:pointer-events-none transition"
                        disabled={!newComment.trim()}
                      >
                        Comment
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* Comment list */}
              <div className="space-y-5">
                {comments.length === 0 && (
                  <div className="text-center py-8">
                    <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">No comments yet. Be the first to comment!</p>
                  </div>
                )}
                {[...comments]
                  .sort((a, b) => commentSort === 'newest' ? new Date(b.created_at || b.timeAgo) - new Date(a.created_at || a.timeAgo) : (b.likes || 0) - (a.likes || 0))
                  .map(c => (
                    <div key={c.id} className="flex gap-3">
                      <img
                        src={c.authorAvatar || c.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || c.username || 'U')}&background=333&color=fff`}
                        className="w-10 h-10 rounded-full flex-shrink-0 bg-gray-800"
                        alt=""
                        onError={e => { e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(c.authorName || 'U')}&background=333&color=fff`; }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-[13px]">
                          <span className="font-medium text-gray-300">{c.authorName || c.username}</span>
                          <span className="text-gray-500">{c.timeAgo || formatTimeAgo(c.created_at)}</span>
                        </div>
                        <p className="text-sm mt-1 text-gray-200 whitespace-pre-wrap break-words">{c.text || c.content}</p>
                        <div className="flex items-center gap-4 mt-2">
                          <button className="flex items-center gap-1 text-gray-400 hover:text-white transition">
                            <HandThumbUpIcon className="w-4 h-4" />
                            <span className="text-xs">{c.likes || 0}</span>
                          </button>
                          <button className="flex items-center gap-1 text-gray-400 hover:text-white transition">
                            <HandThumbDownIcon className="w-4 h-4" />
                          </button>
                          <button className="text-xs text-gray-400 hover:text-white font-medium transition">Reply</button>
                        </div>
                      </div>
                      <button className="p-1 text-gray-500 hover:text-white transition self-start flex-shrink-0">
                        <EllipsisHorizontalIcon className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* ─── Mobile: Horizontal Recommended ─── */}
          <div className="lg:hidden px-4 pb-8">
            <h3 className="text-base font-bold mb-4">Up next</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
              {filteredVideos.length > 0 ? filteredVideos.slice(0, 15).map(video => (
                <div
                  key={video.id}
                  onClick={() => { loadVideoById(video.id); navigate(`/watch/${video.id}`); }}
                  className="flex-shrink-0 w-[260px] cursor-pointer group"
                >
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-gray-800">
                    <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" alt="" />
                    <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-[11px] px-1.5 py-0.5 rounded font-medium">
                      {video.duration || formatTime(0)}
                    </span>
                  </div>
                  <h4 className="text-sm font-medium mt-2 line-clamp-2 leading-tight group-hover:text-white text-gray-200">{video.title}</h4>
                  <p className="text-xs text-gray-400 mt-1">{video.channelName}</p>
                  <p className="text-xs text-gray-500">{formatNumber(video.views)} views • {video.timeAgo}</p>
                </div>
              )) : (
                <div className="text-center text-gray-600 text-sm py-10 w-full">
                  <p>No recommendations yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─── Desktop: Sidebar ─── */}
        <div className={`hidden lg:block w-[400px] xl:w-[420px] flex-shrink-0 ${theaterMode ? 'hidden' : ''}`}>
          <div className="sticky top-14 max-h-[calc(100vh-56px)] overflow-y-auto pb-8 pr-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
            <h3 className="text-base font-bold mb-4 px-1">Up next</h3>
            <div className="space-y-2">
              {filteredVideos.length > 0 ? filteredVideos.slice(0, 20).map(video => (
                <div
                  key={video.id}
                  onClick={() => { loadVideoById(video.id); navigate(`/watch/${video.id}`); }}
                  className="flex gap-2 cursor-pointer group rounded-xl hover:bg-white/5 p-1 -m-1 transition"
                >
                  <div className="relative w-[168px] h-[94px] flex-shrink-0 rounded-lg overflow-hidden bg-gray-800">
                    <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" alt="" />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1 py-0.5 rounded font-medium">
                      {video.duration || formatTime(0)}
                    </span>
                  </div>
                  <div className="flex-1 py-0.5 min-w-0">
                    <h4 className="text-sm font-medium line-clamp-2 leading-tight group-hover:text-white text-gray-200">{video.title}</h4>
                    <p className="text-xs text-gray-400 mt-1.5">{video.channelName}</p>
                    <p className="text-xs text-gray-500">{formatNumber(video.views)} views • {video.timeAgo}</p>
                  </div>
                </div>
              )) : (
                <div className="text-center text-gray-600 text-sm py-16 border border-white/5 rounded-xl">
                  <p>No recommendations yet</p>
                  <p className="text-xs mt-1 text-gray-700">Connect to API to see videos</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Mini Player (YouTube-style "Now Playing" bar) ─── */}
      {showMiniPlayer && currentVideo && (
        <div className="fixed bottom-0 left-0 right-0 z-50 lg:left-auto lg:right-4 lg:bottom-4 lg:w-[380px] lg:rounded-2xl animate-slide-up-mini">
          <div className="bg-[#212121] lg:shadow-2xl lg:border lg:border-white/10 overflow-hidden">
            {/* Mobile: full width bar */}
            <div className="lg:hidden flex items-center">
              <button onClick={handleMiniPlayerClose} className="p-3 flex-shrink-0 hover:bg-white/10 transition">
                <XMarkIcon className="w-5 h-5" />
              </button>
              <div
                className="flex items-center gap-3 flex-1 min-w-0 py-2"
                onClick={handleMiniPlayerExpand}
              >
                <div className="relative w-[100px] h-[56px] flex-shrink-0 rounded-md overflow-hidden bg-gray-800">
                  <img src={currentVideo.thumbnail} className="w-full h-full object-cover" alt="" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="w-6 h-6 bg-black/60 rounded-full flex items-center justify-center">
                      <PlayIcon className="w-3 h-3 ml-0.5" />
                    </div>
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{currentVideo.title}</p>
                  <p className="text-xs text-gray-400 truncate">{currentVideo.channelName}</p>
                </div>
              </div>
              <button onClick={handleMiniPlayerExpand} className="p-3 flex-shrink-0 hover:bg-white/10 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
              </button>
            </div>

            {/* Desktop: mini card */}
            <div className="hidden lg:block">
              <div className="relative aspect-video bg-black">
                <img src={currentVideo.thumbnail} className="w-full h-full object-cover" alt="" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <div className="w-12 h-12 bg-black/60 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/80 transition" onClick={handleMiniPlayerExpand}>
                    <PlayIcon className="w-6 h-6 ml-0.5" />
                  </div>
                </div>
                <button onClick={handleMiniPlayerClose} className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 rounded-full p-1.5 transition">
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 cursor-pointer" onClick={handleMiniPlayerExpand}>
                <p className="text-sm font-medium line-clamp-1">{currentVideo.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">{currentVideo.channelName}</p>
              </div>
            </div>
          </div>

          <style>{`
            @keyframes slide-up-mini {
              from { transform: translateY(100%); opacity: 0; }
              to { transform: translateY(0); opacity: 1; }
            }
            .animate-slide-up-mini { animation: slide-up-mini 0.25s ease-out; }
          `}</style>
        </div>
      )}

      {/* ─── Share Modal ─── */}
      <ShareModal
        show={showShare}
        onClose={() => setShowShare(false)}
        videoTitle={currentVideo.title}
      />

      {/* ─── Global styles ─── */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes fade-out {
          0% { opacity: 1; transform: scale(1); }
          70% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(0.8); }
        }
        .animate-fade-out { animation: fade-out 0.7s ease-out forwards; }
        input[type="range"] { -webkit-appearance: none; appearance: none; height: 4px; background: rgba(255,255,255,0.2); border-radius: 2px; outline: none; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; border-radius: 50%; background: white; cursor: pointer; }
        input[type="range"]::-moz-range-thumb { width: 12px; height: 12px; border-radius: 50%; background: white; cursor: pointer; border: none; }
      `}</style>
    </div>
  );
}
