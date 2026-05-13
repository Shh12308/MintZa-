// Watch.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUnifiedVideo } from "../context/UnifiedVideoContext";
import ShakaVideo from "../components/ShakaVideo";
import { useNavigate, useParams } from "react-router-dom";
import { HomeIcon, ArrowLeftIcon, ExclamationTriangleIcon, PlayIcon } from '@heroicons/react/24/solid';
import { useAuth } from "../context/AuthContext";
import { BACKEND } from "../utils/api";
import {
  HeartIcon,
  HandThumbDownIcon,
  ShareIcon,
  BookmarkIcon,
  ArrowsPointingOutIcon,
  TvIcon,
  ArrowRightIcon
} from '@heroicons/react/24/solid';
// --- CONSOLE ERROR SUPPRESSION ---
(() => {
    const originalError = console.error;
    const originalWarn = console.warn;
    const patterns = ['Load failed', 'DOMException', 'insertSync', 'AbortError', 'NotAllowedError'];
    
    const shouldSuppress = (args) => args.some(arg => {
        if (typeof arg === 'string') return patterns.some(p => arg.includes(p));
        if (arg instanceof Error || (arg && typeof arg === 'object' && arg.message)) {
            const str = `${arg.message || ''} ${arg.name || ''}`;
            return patterns.some(p => str.includes(p));
        }
        return false;
    });

    console.error = function(...args) {
        if (!shouldSuppress(args)) originalError.apply(console, args);
    };
    console.warn = function(...args) {
        if (!shouldSuppress(args)) originalWarn.apply(console, args);
    };
})();

/* ----------------------
   Helper Functions
------------------------*/
const formatNumber = (num) => {
  if (!num) return "0";
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const formatDate = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatTimeAgo = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 1000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
   const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
};

const mapVideo = (v) => ({
  ...v,
  channelName: v.username || v.channelName || "Unknown",
  channelAvatar: v.profile_url || v.channelAvatar || "",
  channelSubscribers: v.subscriber_count || v.channelSubscribers || 0,
  src: v.video_url || v.src || "",
  thumbnail: v.thumbnail_url || v.thumbnail || "",
  timeAgo: formatTimeAgo(v.created_at) || v.timeAgo || "",
  createdAt: v.created_at || v.createdAt || "",
  subtitles: v.auto_captions || v.subtitles || [],
  qualitySources: v.qualitySources || { vp9: v.video_url },
});

const mapComment = (c) => ({
  ...c,
  authorAvatar: c.profile_url || c.authorAvatar || "",
  authorName: c.username || c.authorName || "Anonymous",
  timeAgo: formatTimeAgo(c.created_at) || c.timeAgo || "",
  text: c.content || c.text || "",
});

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/* ----------------------
   Main Component
------------------------*/
export default function Watch() {
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { currentVideo, setCurrentVideo, isMiniPlayer, setIsMiniPlayer } = useUnifiedVideo();
  // Added safety check for user context
  const { user } = useAuth() || {}; 

  const videoElRef = useRef(null);
  const containerRef = useRef(null);
  const shakaApiRef = useRef(null);

  // Data State
  const [videos, setVideos] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState(""); 
  
  // Interaction State
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [views, setViews] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [showDescription, setShowDescription] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);

  // Player Interaction State
  const [skipForward, setSkipForward] = useState(() => parseInt(localStorage.getItem("skipForward") || "10", 10));
  const [skipBackward, setSkipBackward] = useState(() => parseInt(localStorage.getItem("skipBackward") || "10", 10));
  const [tapSide, setTapSide] = useState(null);
  const lastTapRef = useRef(0);
  const skipTimeoutRef = useRef(null);

  // Settings State
  const [qualityMenu, setQualityMenu] = useState(false);
  const [speedMenu, setSpeedMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]; 
  
  // Mini Player State
  const [miniPos, setMiniPos] = useState({ x: 20, y: window.innerHeight - 140 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  const [creatorWarnings, setCreatorWarnings] = useState(0);
  const [selectedFormat, setSelectedFormat] = useState("vp9");

  // --- NEW: Error & Ad State ---
  const [playerError, setPlayerError] = useState(null);
  const [adTagUrl, setAdTagUrl] = useState(null);

  /* ----------------------
     Core Logic
------------------------*/
  const getVideoSrc = useCallback(() => {
    if (!currentVideo) return "";
    return currentVideo.qualitySources?.[selectedFormat] || currentVideo.src || "";
  }, [currentVideo, selectedFormat]);

  // --- NEW: Logic to handle Ads & Provider Selection ---
  useEffect(() => {
    if (!currentVideo) {
      setAdTagUrl(null);
      return;
    }

    // Reset error state when video changes
    setPlayerError(null);

    // AD LOGIC: Only show ads if video is longer than 1 minute (60 seconds)
    const duration = currentVideo.duration || 0;
    if (duration > 60) {
      // STRATEGY FOR MULTIPLE PROVIDERS (Roku, Google, etc):
      // 1. You call your backend to get the correct VAST tag.
      // 2. Your backend decides: "This user gets a Roku ad" OR "This user gets a Google ad".
      // 3. The backend returns the URL.
      
      // Example (Simulating fetching a tag):
      // const fetchAdTag = async () => {
      //    const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/ad-tag`);
      //    const data = await res.json();
      //    setAdTagUrl(data.vastUrl);
      // };
      // fetchAdTag();

      // FOR NOW: Using a Google Test Tag (returns 1 ad)
      // To get "2 ads in one" (Ad Pods), use a tag that returns a pod.
      setAdTagUrl("https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_ad_samples&sz=640x480&cust_params=sample_ct%3Dlinear&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&correlator=");      
    } else {
      setAdTagUrl(null);
    }

  }, [currentVideo]);

  const handleRetryVideo = () => {
    setPlayerError(null);
    // Forcing a remount of the ShakaVideo component via key prop changes logic if needed,
    // but here we just clear the error state. 
    // If the error is persistent, the player will error again and we catch it.
  };

  // Fetch all content
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [resVideos, resLive] = await Promise.all([
          fetch(`${BACKEND}/api/videos`, { credentials: "include" }),
          fetch(`${BACKEND}/api/livestreams/active`, { credentials: "include" })
        ]);
        const dataVideos = await resVideos.json();
        const dataLive = await resLive.json();
        
        if (resVideos.ok) {
          const rawVideos = Array.isArray(dataVideos.data) ? dataVideos.data : [];
          setVideos(rawVideos.map(mapVideo));
        }
        if (resLive.ok) {
          setLivestreams(Array.isArray(dataLive.livestreams) ? dataLive.livestreams : []);
        }
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

  // Load video based on route
  useEffect(() => {
    if (!routeId) return;
    if (currentVideo && String(currentVideo.id) === String(routeId)) return;  
    
    const found = videos.find(v => String(v.id) === String(routeId));
    if (found) { setCurrentVideo(found); return; }
    
    const fetchVideo = async () => {
      try {
        const res = await fetch(`${BACKEND}/api/videos/${routeId}`, { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          setCurrentVideo(mapVideo(data.video));
        }
      } catch (err) { console.error(err); }
    };
    fetchVideo();
  }, [routeId, videos, currentVideo, setCurrentVideo]);

  // Update stats on video change
  useEffect(() => {
    if (!currentVideo) return;
    setViews(currentVideo.views || 0);
    setLikes(currentVideo.likes || 0);
    setDislikes(currentVideo.dislikes || 0);
    setLiked(false);
    setDisliked(false);
    
    setShowDescription(false);
    window.scrollTo(0, 0);
  }, [currentVideo]);

  const fetchComments = async () => {
    try {
      const res = await fetch(`${BACKEND}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        const rawComments = Array.isArray(data.comments) ? data.comments : [];
        setComments(rawComments.map(mapComment));
      }
    } catch(e) { console.error(e); }
  };
  // fetchComments(); // Remove to avoid missing dependency warning, or wrap in effect

const computeWarnings = (l, s, v) => {
  const likeGroups = Math.floor((l || 0) / 10);
  const subGroups = Math.floor((s || 0) / 10);
  const viewGroups = Math.floor((v || 0) / 10);

  return +(likeGroups * 0.25 + subGroups * 0.75 + viewGroups * 0.15).toFixed(2);
};

useEffect(() => {
  if (!currentVideo) return;

  // Compute warnings
  const warnings = computeWarnings(
    currentVideo.likes,
    currentVideo.channelSubscribers,
    currentVideo.views
  );
  setCreatorWarnings(warnings);

  // Fetch reaction status
  const fetchReactionStatus = async () => {
    try {
      const res = await fetch(
        `${BACKEND}/api/videos/${currentVideo.id}/reaction-status`,
        {
          credentials: "include",
          headers: getAuthHeaders()
        }
      );

      if (res.ok) {
        const data = await res.json();
        setLiked(data.liked);
        setDisliked(data.disliked);
      }
    } catch (err) {
      console.error(err);
    }
  };

  fetchReactionStatus();

}, [currentVideo]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

      const video = videoElRef.current?.querySelector('video');
      if (!video) return;

      switch(e.key.toLowerCase()) {
        case 'f':
          toggleFullscreen();
          break;
        case 't':
          setTheaterMode(p => !p);
          break;
        case 'j':
          video.currentTime -= 10;
          triggerSeekAnimation('left');
          break;
        case 'l':
          video.currentTime += 10;
          triggerSeekAnimation('right');
          break;
        case 'k':
        case ' ':
          e.preventDefault();
          video.paused ? video.play() : video.pause();
          break;
        case 'm':
          video.muted = !video.muted;
          break;
        case 'arrowleft':
          video.currentTime -= 5;
          triggerSeekAnimation('left');
          break;
        case 'arrowright':
          video.currentTime += 5;
          triggerSeekAnimation('right');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const triggerSeekAnimation = (side) => {
    setTapSide(side);
    if (skipTimeoutRef.current) clearTimeout(skipTimeoutRef.current);
    skipTimeoutRef.current = setTimeout(() => setTapSide(null), 600);
  };

  const handlePlayerClick = (e) => {
    // Don't trigger play/pause if we are clicking inside an error overlay
    if (playerError) return;

    const side = e.clientX < window.innerWidth / 2 ? 'left' : 'right';
    const now = Date.now();
    
    if (now - lastTapRef.current < 300) {
      const video = videoElRef.current?.querySelector('video');
      if (video) {
        if (side === 'left') {
          video.currentTime -= skipBackward;
        } else {
          video.currentTime += skipForward;
        }
        triggerSeekAnimation(side);
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  /* ----------------------
     Action Handlers
------------------------*/
  const handleLike = async () => {
    if (!currentVideo) return;
    const reaction = liked ? 'none' : 'like';

    try {
      const res = await fetch(
        `${BACKEND}/api/videos/${currentVideo.id}/react`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ reaction }),
          credentials: "include",
        }
      );

      if (!res.ok) throw new Error("Like request failed");
      
      const data = await res.json();
      setLiked(data.reaction === 'like');
      setDisliked(data.reaction === 'dislike');
      if (data.counts) {
        setLikes(data.counts.likes);
        setDislikes(data.counts.dislikes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const reaction = disliked ? 'none' : 'dislike';

    try {
      const res = await fetch(
        `${BACKEND}/api/videos/${currentVideo.id}/react`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ reaction }),
          credentials: "include",
        }
      );

      if (!res.ok) throw new Error("Dislike request failed");
      
      const data = await res.json();
      setLiked(data.reaction === 'like');
      setDisliked(data.reaction === 'dislike');
      if (data.counts) {
        setLikes(data.counts.likes);
        setDislikes(data.counts.dislikes);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen();
    }
  };

  const togglePiP = async () => {
    const video = videoElRef.current?.querySelector('video');
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      console.error("PiP Error:", err);
    }
  };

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

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const res = await fetch(`${BACKEND}/api/videos/${currentVideo.id}/comments`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ content: newComment }),
        credentials: "include"
      });
      if (res.ok) {
        const data = await res.json();
        setComments([mapComment(data.comment), ...comments]);
        setNewComment("");
      }
    } catch (err) { console.error(err); }
  };

  if (!currentVideo) return <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">Loading video...</div>;

  return (
    <div className={`bg-gray-900 min-h-screen text-white ${theaterMode ? "max-w-full px-0" : "max-w-[1800px] mx-auto"} p-4 transition-all duration-300`}>
      {/* Header */}
      <header className="flex items-center justify-between gap-2 mb-4 px-2">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-800 rounded-full">
            <ArrowLeftIcon className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
            <HomeIcon className="w-6 h-6 text-blue-500" />
            <h1 className="text-xl font-bold text-white">MintZa</h1>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className={`flex flex-col lg:flex-row gap-6 ${theaterMode ? 'px-0' : 'px-2'}`}>
        
        {/* Left Column: Player & Info */}
        <div className={`flex-1 flex flex-col ${theaterMode ? 'w-full' : ''}`}>
          
          {/* Player Container */}
          <div 
            ref={containerRef}
            className={`relative bg-black rounded-xl overflow-hidden shadow-2xl ${theaterMode ? 'rounded-none' : ''}`}
            onClick={handlePlayerClick}
          >
            {/* --- NEW: Player Error Overlay --- */}
            {playerError && (
              <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-gray-900 p-8">
                <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mb-4" />
                <h2 className="text-xl font-bold mb-2">Video Unavailable</h2>
                <p className="text-sm mb-6 max-w-md text-gray-400">
                  The video could not be loaded. This is common on iOS if Autoplay is blocked.
                </p>
                <button 
                  onClick={handleRetryVideo}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-full font-bold transition"
                >
                  <PlayIcon className="w-5 h-5" />
                  Click to Play
                </button>
                <details className="mt-4 text-xs text-gray-600 font-mono">
                    <summary>Technical Details</summary>
                    <pre className="mt-2 bg-gray-800 p-2 rounded text-left overflow-auto text-red-400">
                        {JSON.stringify(playerError, null, 2)}
                    </pre>
                </details>
              </div>
            )}

            {/* Player Overlay Animations */}
            <div className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 ${playerError ? 'hidden' : ''}`}>
              <div className={`flex items-center justify-center w-1/2 h-full transition-opacity duration-200 ${tapSide === 'left' ? 'opacity-100' : 'opacity-0'}`}>
                {tapSide === 'left' && <ArrowLeftIcon className="w-12 h-12 text-white opacity-80" />}
              </div>
              <div className={`flex items-center justify-center w-1/2 h-full transition-opacity duration-200 ${tapSide === 'right' ? 'opacity-100' : 'opacity-0'}`}>
                {tapSide === 'right' && <ArrowRightIcon className="w-12 h-12 text-white opacity-80" />}
              </div>
            </div>

            <ShakaVideo
              key={currentVideo?.id} // Force remount on change
              ref={videoElRef}
              src={getVideoSrc()}
              subtitles={currentVideo.subtitles || []}
              adTagUrl={adTagUrl} 
              autoplay
              onPlayerReady={(api) => { shakaApiRef.current = api; }}
              onError={(error) => setPlayerError(error)} 
            />

            {/* Custom Top Controls */}
            <div className={`absolute top-0 left-0 right-0 p-2 bg-gradient-to-b from-black/70 to-transparent opacity-0 hover:opacity-100 transition-opacity z-20 flex justify-end gap-2 ${playerError ? 'hidden' : ''}`}>
               <button onClick={togglePiP} className="p-1.5 bg-gray-800/80 rounded-full hover:bg-gray-700" title="Picture in Picture">
                 <TvIcon className="w-5 h-5 text-white" />
               </button>
               <button onClick={() => setTheaterMode(!theaterMode)} className="p-1.5 bg-gray-800/80 rounded-full hover:bg-gray-700" title="Theater Mode (t)">
                 <ArrowsPointingOutIcon className="w-5 h-5 text-white" />
               </button>
            </div>

            {/* Mini Player Toggle */}
            <div className="absolute bottom-4 left-4 z-20">
               <button onClick={() => setIsMiniPlayer(!isMiniPlayer)} className={`text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded border border-white/20 transition ${isMiniPlayer ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-gray-600'}`}>
                 {isMiniPlayer ? "Exit Mini" : "Mini Player"}
               </button>
            </div>
          </div>

          {/* Video Info Section */}
          <div className="mt-4 px-1">
            <h1 className="text-2xl md:text-4xl font-bold leading-tight mb-2 text-white">{currentVideo.title}</h1>
            
            {/* Channel & Actions Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-4">
               {/* Channel Info */}
               <div className="flex items-center gap-3">
                  <img 
                      src={currentVideo.channelAvatar || `https://ui-avatars.com/api/?name=${currentVideo.channelName}&background=random`} 
                      alt="Avatar" 
                      className="w-10 h-10 rounded-full object-cover"
                  />
                  <div>
                    <h3 className="font-semibold hover:text-blue-400 cursor-pointer">{currentVideo.channelName}</h3>
                    <p className="text-xs text-gray-400">{formatNumber(currentVideo.channelSubscribers)} subscribers</p>
                  </div>
                  <button 
                    onClick={() => setSubscribed(!subscribed)}
                    className={`ml-4 px-4 py-1.5 rounded-full text-sm font-bold transition-all ${
                      subscribed ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {subscribed ? 'Subscribed' : 'Subscribe'}
                  </button>
               </div>

               {/* Engagement Actions */}
               <div className="flex items-center flex-wrap gap-2">
                  {/* Like/Dislike Group */}
                  <div className="flex items-center bg-gray-800 rounded-full overflow-hidden">
                    <button onClick={handleLike} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-700 border-r border-gray-700">
                      <HeartIcon filled={liked} />
                      <span className="text-sm font-semibold">{formatNumber(likes)}</span>
                    </button>
                    <button onClick={handleDislike} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-700">
                      <HandThumbDownIcon className={`w-5 h-5 ${disliked ? "text-blue-500" : "text-white"}`} />
                    </button>
                  </div>

                  {/* Share */}
                  <button className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-full hover:bg-gray-700">
                    <ShareIcon />
                    <span className="text-sm font-semibold hidden sm:inline">Share</span>
                  </button>

                  {/* Save */}
                  <button className="flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-full hover:bg-gray-700">
                    <BookmarkIcon className="w-5 h-5 text-white" />
                    <span className="text-sm font-semibold hidden sm:inline">Save</span>
                  </button>

                  {/* Earnings Badge */}
                  {creatorWarnings > 0 && (
                     <div className="hidden sm:flex items-center gap-1 px-3 py-1 bg-green-900/50 border border-green-700 rounded-full text-green-400 text-xs font-mono">
                        Est. ${creatorWarnings} earned
                     </div>
                  )}
               </div>
            </div>

            {/* Description Box */}
            <div 
              onClick={() => setShowDescription(!showDescription)} 
              className={`bg-gray-800/50 p-4 rounded-xl cursor-pointer transition-all ${showDescription ? 'h-auto' : 'h-20 overflow-hidden'} hover:bg-gray-800`}
            >
              <div className="flex items-center gap-2 text-sm text-gray-300 mb-2 font-semibold">
                <span>{formatNumber(views)} views</span>
                <span>•</span>
                <span>{formatDate(currentVideo.createdAt)}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">
                {currentVideo.description || "No description provided."}
              </p>
              {!showDescription && (
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-gray-800/50 to-transparent pointer-events-none" />
              )}
            </div>

            {/* Comments Section */}
            <div className="mt-6">
              <div className="flex items-center gap-4 mb-4">
                <h3 className="text-xl font-bold">{formatNumber(comments.length)} Comments</h3>
              </div>

              {/* Add Comment */}
              <div className="flex gap-3 mb-6">
                <img src={user?.profile_url || user?.avatar || `https://ui-avatars.com/api/?name=User`} alt="User" className="w-10 h-10 rounded-full" />
                <div className="flex-1">
                  <form onSubmit={handleAddComment}>
                    <input
                      type="text"
                      placeholder="Add a comment..."
                      className="w-full bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none pb-1 text-sm"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <button type="button" className="px-3 py-1.5 rounded-full text-sm hover:bg-gray-800">CANCEL</button>
                      <button type="submit" className="px-3 py-1.5 rounded-full bg-blue-600 text-sm font-bold hover:bg-blue-700">COMMENT</button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Comments List */}
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <img src={comment.authorAvatar} alt="Avatar" className="w-10 h-10 rounded-full" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{comment.authorName}</span>
                        <span className="text-xs text-gray-500">{comment.timeAgo}</span>
                      </div>
                      <p className="text-sm mt-1">{comment.text}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <button className="hover:bg-gray-800 p-1 rounded"><HeartIcon filled={false} /></button>
                        <span className="text-xs text-gray-400">{comment.likes}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        {/* Right Column: Sidebar */}
        <div className={`w-full lg:w-[400px] flex-shrink-0 ${theaterMode ? 'hidden xl:block px-2' : 'pr-2'}`}>
          {/* Next Up / Autoplay Toggle */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-gray-300">Up next</span>
            <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
              Autoplay
              <div className="w-10 h-5 bg-blue-600 rounded-full relative">
                 <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full"></div>
              </div>
            </label>
          </div>

          {/* Recommended Videos List */}
          <div className="space-y-2">
            {videos.filter(v => v.id !== currentVideo.id).map((video) => (
              <div 
                key={video.id} 
                onClick={() => navigate(`/watch/${video.id}`)}
                className="flex gap-2 cursor-pointer group"
              >
                <div className="relative w-40 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-800">
                  <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <span className="absolute bottom-1 right-1 bg-black/80 text-xs px-1 rounded text-white">
                    {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex-1 py-1">
                  <h4 className="text-sm font-semibold line-clamp-2 leading-tight mb-1 group-hover:text-blue-400">{video.title}</h4>
                  <p className="text-xs text-gray-400">{video.channelName}</p>
                  <p className="text-xs text-gray-500">{formatNumber(video.views)} views • {video.timeAgo}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Mini Player */}
      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-gray-900 rounded-lg shadow-2xl flex items-center p-2 border border-gray-700"
          style={{
            width: 360,
            height: 200,
            bottom: miniPos.y,
            left: miniPos.x,
            transition: isDraggingMini ? "none" : "all 0.22s ease",
            touchAction: "none",
          }}
          onClick={() => setIsMiniPlayer(false)}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
          onMouseDown={handleMiniDragStart}
          onMouseMove={handleMiniDragMove}
          onMouseUp={handleMiniDragEnd}
        >
          <div className="relative w-full h-full">
             <video 
                src={getVideoSrc()} 
                className="w-full h-full object-cover rounded" 
                autoPlay 
                muted={isDraggingMini} 
                playsInline 
             />
             <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 hover:opacity-100 transition-opacity flex items-end justify-between p-2">
                <div className="text-white text-xs truncate max-w-[150px]">{currentVideo.title}</div>
                <button 
                  className="text-white bg-red-600 rounded-full p-1 hover:bg-red-700 z-10" 
                  onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); setCurrentVideo(null); }}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
          </div>
        </div>
      )}
      </div> 
   </div> 
  );
}
