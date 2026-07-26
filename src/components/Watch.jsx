import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUnifiedVideo } from "../context/UnifiedVideoContext";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BACKEND } from "../utils/api";
import {
  HeartIcon,
  HandThumbDownIcon,
  ShareIcon,
  BookmarkIcon,
  ArrowsPointingOutIcon,
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ForwardIcon,
  BackwardIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  RectangleStackIcon,
  XMarkIcon
} from '@heroicons/react/24/solid';

// --- CONSOLE ERROR SUPPRESSION ---
(() => {
    const originalError = console.error;
    const patterns = ['AbortError', 'NotAllowedError'];
    const shouldSuppress = (args) => args.some(arg => typeof arg === 'string' && patterns.some(p => arg.includes(p)));
    console.error = function(...args) { if (!shouldSuppress(args)) originalError.apply(console, args); };
})();

/* ---------------------- Helper Functions ------------------------*/
const formatNumber = (num) => {
  if (!num) return "0";
  if (typeof num === 'string') return num;
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const formatTime = (secs) => {
  if (isNaN(secs)) return "0:00";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return "";
  const diffMs = new Date() - new Date(dateString);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 60) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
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

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

/* ---------------------- Main Component ------------------------*/
export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer, loadVideoById, videoLoading, videoError: contextVideoError } = useUnifiedVideo();
  const { user } = useAuth() || {};

  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const controlsTimeout = useRef(null);

  // Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  
  // Mini Player State
  const [miniPos, setMiniPos] = useState({ x: 20, y: window.innerHeight - 200 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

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

  // --- Video Loading Logic ---
  useEffect(() => {
    if (!routeId) return;
    if (currentVideo && String(currentVideo.id) === String(routeId)) return;
    loadVideoById(routeId);
  }, [routeId, currentVideo, loadVideoById]);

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
    window.scrollTo(0, 0);
  }, [currentVideo?.id]);

  // --- Native HTML5 Video Events ---
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) videoRef.current.play().catch(() => setIsPlaying(false));
    else videoRef.current.pause();
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const handleProgressClick = (e) => {
    if (!progressRef.current || !videoRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = pos * duration;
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
    setIsMuted(val === 0);
  };

  // --- BULLETPROOF FULLSCREEN LOGIC ---
  const toggleFullscreen = () => {
    try {
      // 1. If already in fullscreen, exit
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        return;
      }

      // 2. iOS Safari specific: ONLY allows fullscreen directly on the <video> element
      if (videoRef.current && videoRef.current.webkitEnterFullscreen) {
        videoRef.current.webkitEnterFullscreen();
        return;
      }

      // 3. Standard Desktop/Mac Safari: Try container fullscreen
      if (containerRef.current) {
        const el = containerRef.current;
        if (el.requestFullscreen) {
          el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          el.webkitRequestFullscreen(); // Fallback for older Mac Safari
        }
      }
    } catch (err) {
      console.warn("Fullscreen not supported or blocked:", err);
    }
  };

  // --- Auto-hiding Controls ---
  const showControlsTemporarily = () => {
    setShowControls(true);
    clearTimeout(controlsTimeout.current);
    if (isPlaying) {
      controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
    }
  };

  useEffect(() => {
    window.addEventListener('mousemove', showControlsTemporarily);
    return () => window.removeEventListener('mousemove', showControlsTemporarily);
  }, [isPlaying]);

  // --- Mini Player Drag ---
  const handleMiniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    const touch = e.touches ? e.touches[0] : e;
    miniDragStartRef.current = { x: touch.clientX - miniPos.x, y: touch.clientY - miniPos.y };
  };
  const handleMiniDragMove = (e) => {
    if (!isDraggingMini) return;
    const touch = e.touches ? e.touches[0] : e;
    setMiniPos({ x: Math.max(0, Math.min(window.innerWidth - 360, touch.clientX - miniDragStartRef.current.x)), y: Math.max(0, Math.min(window.innerHeight - 200, touch.clientY - miniDragStartRef.current.y)) });
  };

  // --- Action Handlers ---
  const handleLike = async () => { if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return; };
  const handleDislike = async () => { if (!currentVideo || String(currentVideo.id).startsWith('mock-')) return; };
  const handleAddComment = async (e) => { 
    e.preventDefault(); 
    if (!newComment.trim()) return; 
    setComments([{ id: Date.now(), authorAvatar: user?.avatar, authorName: user?.username || "You", timeAgo: "Just now", text: newComment, likes: 0 }, ...comments]); 
    setNewComment(""); 
  };

  // --- Loading / Error States ---
  if (contextVideoError && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center p-8">
      <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mb-4" />
      <h2 className="text-xl font-bold">Failed to load video</h2>
      <button onClick={() => loadVideoById(routeId)} className="mt-6 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-full font-bold transition">Retry</button>
    </div>
  );

  if (videoLoading && !currentVideo) return (
    <div className="min-h-screen bg-[#0f0f0f] text-white flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-gray-600 border-t-white rounded-full animate-spin"></div>
    </div>
  );

  if (!currentVideo) return null;

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`bg-[#0f0f0f] min-h-screen text-white ${theaterMode ? "max-w-full px-0" : "max-w-[1800px] mx-auto"} transition-all duration-300`}>
      
      <header className="flex items-center gap-4 p-4 pb-2">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-800 rounded-full"><ArrowLeftIcon className="w-6 h-6" /></button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
          <HomeIcon className="w-6 h-6 text-red-600" />
          <h1 className="text-xl font-bold tracking-tight">MintZa</h1>
        </div>
      </header>

      <div className={`flex flex-col lg:flex-row gap-6 px-4 ${theaterMode ? 'px-0' : ''}`}>
        
        <div className={`flex-1 ${theaterMode ? 'w-full' : ''}`}>
          
          {/* YOUTUBE STYLE PLAYER WRAPPER */}
          <div 
            ref={containerRef}
            className="relative bg-black w-full aspect-video rounded-xl overflow-hidden group cursor-pointer"
            onClick={togglePlay}
            onMouseMove={showControlsTemporarily}
          >
            <video
              ref={videoRef}
              src={currentVideo.src || currentVideo.video_url}
              className="w-full h-full object-contain"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onWaiting={() => setIsBuffering(true)}
              onCanPlay={() => setIsBuffering(false)}
              playsInline
            />

            {isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="w-16 h-16 border-4 border-gray-600 border-t-white rounded-full animate-spin"></div>
              </div>
            )}

            {!isPlaying && !isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="bg-black/50 p-5 rounded-full">
                  <PlayIcon className="w-16 h-16 text-white ml-1" />
                </div>
              </div>
            )}

            {/* CUSTOM YOUTUBE CONTROLS UI */}
            <div 
              className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent pt-16 pb-3 px-3 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full h-1 bg-gray-600 rounded-full group/progress hover:h-1.5 transition-all mb-3 cursor-pointer" ref={progressRef} onClick={handleProgressClick}>
                <div className="h-full bg-red-600 rounded-full relative" style={{ width: `${progress}%` }}>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-red-600 rounded-full opacity-0 group-hover/progress:opacity-100 transition-opacity shadow-lg"></div>
                </div>
              </div>

              <div className="flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <button onClick={togglePlay} className="hover:text-gray-300 transition">
                    {isPlaying ? <PauseIcon className="w-6 h-6" /> : <PlayIcon className="w-6 h-6" />}
                  </button>
                  
                  <button onClick={() => { if(videoRef.current) videoRef.current.currentTime -= 10; }} className="hover:text-gray-300 transition">
                    <BackwardIcon className="w-6 h-6" />
                  </button>

                  <button onClick={() => { if(videoRef.current) videoRef.current.currentTime += 10; }} className="hover:text-gray-300 transition">
                    <ForwardIcon className="w-6 h-6" />
                  </button>

                  <div className="flex items-center group/vol">
                    <button onClick={toggleMute} className="hover:text-gray-300 transition">
                      {isMuted || volume === 0 ? <SpeakerXMarkIcon className="w-6 h-6" /> : <SpeakerWaveIcon className="w-6 h-6" />}
                    </button>
                    <input 
                      type="range" 
                      min="0" max="1" step="0.05" 
                      value={isMuted ? 0 : volume}
                      onChange={handleVolumeChange}
                      className="w-0 group-hover/vol:w-20 transition-all duration-200 overflow-hidden accent-white h-1 cursor-pointer"
                    />
                  </div>

                  <span className="text-sm font-medium text-gray-200 ml-2">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => setIsMiniPlayer(true)} className="hover:text-gray-300 transition p-1" title="Mini Player">
                    <RectangleStackIcon className="w-5 h-5" />
                  </button>
                  <button onClick={() => setTheaterMode(!theaterMode)} className="hover:text-gray-300 transition p-1" title="Theater Mode">
                    <ArrowsPointingOutIcon className="w-5 h-5" />
                  </button>
                  <button onClick={toggleFullscreen} className="hover:text-gray-300 transition p-1" title="Fullscreen">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Video Meta Data */}
          <div className="mt-3 pb-6 border-b border-gray-800">
            <h1 className="text-xl font-bold leading-snug mb-3">{currentVideo.title}</h1>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={currentVideo.channelAvatar} className="w-10 h-10 rounded-full" alt="Avatar" />
                <div>
                  <h3 className="font-semibold text-sm hover:text-gray-300 cursor-pointer">{currentVideo.channelName}</h3>
                  <p className="text-xs text-gray-400">{formatNumber(currentVideo.channelSubscribers)} subscribers</p>
                </div>
                <button onClick={() => setSubscribed(!subscribed)} className={`ml-4 px-4 py-2 rounded-full text-sm font-medium transition ${subscribed ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-white text-black hover:bg-gray-200'}`}>
                  {subscribed ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex bg-gray-800/50 rounded-full overflow-hidden">
                  <button onClick={handleLike} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-700 border-r border-gray-700">
                    <HeartIcon className={`w-5 h-5 ${liked ? "text-blue-500" : ""}`} />
                    <span className="text-sm font-medium">{formatNumber(likes)}</span>
                  </button>
                  <button onClick={handleDislike} className="flex items-center px-4 py-2 hover:bg-gray-700">
                    <HandThumbDownIcon className={`w-5 h-5 ${disliked ? "text-blue-500" : ""}`} />
                  </button>
                </div>

                <button className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 rounded-full hover:bg-gray-700">
                  <ShareIcon className="w-5 h-5" />
                  <span className="text-sm font-medium">Share</span>
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 rounded-full hover:bg-gray-700">
                  <BookmarkIcon className="w-5 h-5" />
                  <span className="text-sm font-medium">Save</span>
                </button>
              </div>
            </div>

            <div onClick={() => setShowDescription(!showDescription)} className={`relative mt-4 bg-gray-800/40 hover:bg-gray-800/60 p-3 rounded-xl cursor-pointer transition ${showDescription ? 'h-auto' : 'h-20 overflow-hidden'}`}>
              <div className="flex gap-2 text-sm text-gray-300 font-medium mb-1">
                <span>{formatNumber(currentVideo.views)} views</span>
                <span>•</span>
                <span>{new Date(currentVideo.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-gray-300 whitespace-pre-wrap">{currentVideo.description || "No description available."}</p>
              {!showDescription && <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-gray-800/40 to-transparent" />}
            </div>
          </div>

          {/* Comments Section */}
          <div className="mt-6 pb-10">
            <h3 className="text-lg font-bold mb-6">{comments.length} Comments</h3>
            
            <div className="flex gap-3 mb-8">
              <img src={user?.avatar || `https://ui-avatars.com/api/?name=Me`} className="w-10 h-10 rounded-full" />
              <form onSubmit={handleAddComment} className="flex-1 border-b border-gray-700 focus-within:border-white pb-1">
                <input type="text" placeholder="Add a comment..." className="w-full bg-transparent outline-none text-sm" value={newComment} onChange={(e) => setNewComment(e.target.value)} />
                <div className="flex justify-end gap-2 mt-2">
                  <button type="button" onClick={() => setNewComment("")} className="px-3 py-1.5 text-sm rounded-full hover:bg-gray-800">Cancel</button>
                  <button type="submit" className="px-3 py-1.5 text-sm rounded-full bg-blue-600 font-medium hover:bg-blue-700 disabled:opacity-50" disabled={!newComment.trim()}>Comment</button>
                </div>
              </form>
            </div>

            <div className="space-y-6">
              {comments.length === 0 && <p className="text-gray-500 text-sm">No comments yet.</p>}
              {comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <img src={c.authorAvatar || `https://ui-avatars.com/api/?name=${c.authorName}`} className="w-10 h-10 rounded-full" />
                  <div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold">{c.authorName}</span>
                      <span className="text-gray-500 text-xs">{c.timeAgo}</span>
                    </div>
                    <p className="text-sm mt-1">{c.text}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                      <button className="flex items-center gap-1 hover:text-white"><HeartIcon className="w-4 h-4" /> {c.likes || ''}</button>
                      <button className="hover:text-white">Reply</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Sidebar */}
        <div className={`w-full lg:w-[400px] flex-shrink-0 ${theaterMode ? 'hidden' : ''}`}>
          <div className="space-y-3">
            {videos.length > 0 ? (
              videos.filter(v => v.id !== currentVideo.id).slice(0, 10).map(video => (
                <div key={video.id} onClick={() => { loadVideoById(video.id); navigate(`/watch/${video.id}`); }} className="flex gap-2 cursor-pointer group">
                  <div className="relative w-44 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-800">
                    <img src={video.thumbnail} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-xs px-1 rounded font-medium">{video.duration || '0:00'}</span>
                  </div>
                  <div className="flex-1 py-0.5">
                    <h4 className="text-sm font-medium line-clamp-2 leading-tight mb-1 group-hover:text-white text-gray-200">{video.title}</h4>
                    <p className="text-xs text-gray-400">{video.channelName}</p>
                    <p className="text-xs text-gray-500">{formatNumber(video.views)} views • {video.timeAgo}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-600 text-sm py-10 border border-gray-800/50 rounded-xl">
                Connect to API to see recommended videos
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Mini Player */}
      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-black rounded-xl shadow-2xl overflow-hidden border border-gray-700/50"
          style={{ width: 360, height: 200, bottom: miniPos.y, left: miniPos.x, transition: isDraggingMini ? "none" : "all 0.2s ease", touchAction: "none" }}
          onClick={() => { setIsMiniPlayer(false); navigate(`/watch/${currentVideo.id}`); }}
          onMouseDown={handleMiniDragStart} onMouseMove={handleMiniDragMove} onMouseUp={() => setIsDraggingMini(false)}
          onTouchStart={handleMiniDragStart} onTouchMove={handleMiniDragMove} onTouchEnd={() => setIsDraggingMini(false)}
        >
           <video src={currentVideo.src || currentVideo.video_url} className="w-full h-full object-contain" autoPlay muted={isDraggingMini} playsInline />
           <button 
             onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); setCurrentVideo(null); navigate('/'); }}
             className="absolute top-2 right-2 bg-black/60 hover:bg-black rounded-full p-1"
           >
             <XMarkIcon className="w-4 h-4 text-white" />
           </button>
        </div>
      )}
    </div>
  );
}
