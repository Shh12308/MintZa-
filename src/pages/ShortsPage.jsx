import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Music, X, Send, 
  Smile, UserPlus, Volume2, VolumeX, 
  Loader2, Video,
  Home, Radio, MessageSquare, Upload, User
} from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const MOCK_VIDEOS = [
  {
    id: "mock_1",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    avatar: "https://i.pravatar.cc/150?img=1",
    user_id: "user_sarah",
    username: "sarah.creates",
    handle: "sarah.creates",
    caption: "This sunset was absolutely unreal 🌅 Caught it just in time before the clouds rolled in",
    likes: 48200,
    is_liked: false,
    comments_count: 342,
    sound_name: "Golden Hour - JVKE",
    created_at: "2025-01-15T18:30:00Z"
  },
  {
    id: "mock_2",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    avatar: "https://i.pravatar.cc/150?img=3",
    user_id: "user_marcus",
    username: "marcus.cooks",
    handle: "marcus.cooks",
    caption: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!",
    likes: 127400,
    is_liked: true,
    comments_count: 1289,
    sound_name: "original sound - marcus.cooks",
    created_at: "2025-01-14T12:00:00Z"
  },
  {
    id: "mock_3",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    avatar: "https://i.pravatar.cc/150?img=5",
    user_id: "user_luna",
    username: "luna.dances",
    handle: "luna.dances",
    caption: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?",
    likes: 89300,
    is_liked: false,
    comments_count: 567,
    sound_name: "Espresso - Sabrina Carpenter",
    created_at: "2025-01-13T21:15:00Z"
  },
  {
    id: "mock_4",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    avatar: "https://i.pravatar.cc/150?img=8",
    user_id: "user_alex",
    username: "alex.explores",
    handle: "alex.explores",
    caption: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step",
    likes: 234100,
    is_liked: false,
    comments_count: 2103,
    sound_name: "Run Boy Run - Woodkid",
    created_at: "2025-01-12T09:45:00Z"
  },
  {
    id: "mock_5",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    avatar: "https://i.pravatar.cc/150?img=11",
    user_id: "user_mia",
    username: "mia.art",
    handle: "mia.art",
    caption: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing",
    likes: 67800,
    is_liked: true,
    comments_count: 412,
    sound_name: "Lofi Study Beats - LofiGirl",
    created_at: "2025-01-11T15:30:00Z"
  },
  {
    id: "mock_6",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    avatar: "https://i.pravatar.cc/150?img=12",
    user_id: "user_jake",
    username: "jake.tech",
    handle: "jake.tech",
    caption: "This AI tool just changed how I edit videos forever 🤯 Link in bio",
    likes: 156000,
    is_liked: false,
    comments_count: 934,
    sound_name: "original sound - jake.tech",
    created_at: "2025-01-10T20:00:00Z"
  },
  {
    id: "mock_7",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    avatar: "https://i.pravatar.cc/150?img=15",
    user_id: "user_ava",
    username: "ava.fits",
    handle: "ava.fits",
    caption: "POV: you finally found the perfect gym routine 💪 30 day challenge results",
    likes: 312000,
    is_liked: false,
    comments_count: 3456,
    sound_name: "Eye of the Tiger - Survivor",
    created_at: "2025-01-09T07:00:00Z"
  },
  {
    id: "mock_8",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    avatar: "https://i.pravatar.cc/150?img=18",
    user_id: "user_nox",
    username: "nox.films",
    handle: "nox.films",
    caption: "Shot this on iPhone 16 Pro with zero editing apps 📱 Cinematic much?",
    likes: 445000,
    is_liked: false,
    comments_count: 5678,
    sound_name: "Interstellar Main Theme - Hans Zimmer",
    created_at: "2025-01-08T23:00:00Z"
  },
  {
    id: "mock_9",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4",
    avatar: "https://i.pravatar.cc/150?img=20",
    user_id: "user_zoe",
    username: "zoe.comedy",
    handle: "zoe.comedy",
    caption: "When your mom discovers emojis 😂😭 She thinks 💀 means I'm dead inside",
    likes: 891000,
    is_liked: true,
    comments_count: 12340,
    sound_name: "original sound - zoe.comedy",
    created_at: "2025-01-07T16:30:00Z"
  },
  {
    id: "mock_10",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WhatCarCanYouGetForAGrand.mp4",
    avatar: "https://i.pravatar.cc/150?img=22",
    user_id: "user_kai",
    username: "kai.skates",
    handle: "kai.skates",
    caption: "Landed my first 900 after 8 months of trying 🛹🤙 Never giving up",
    likes: 567000,
    is_liked: false,
    comments_count: 7890,
    sound_name: "Lose Yourself - Eminem",
    created_at: "2025-01-06T11:00:00Z"
  }
];

const MOCK_COMMENTS = [
  { id: "mc_1", username: "filmfan99", text: "This is absolutely insane!! 🔥🔥", likes: 234, created_at: "2025-01-15T19:00:00Z" },
  { id: "mc_2", username: "jessica.m", text: "How do you even capture this?? What camera?", likes: 89, created_at: "2025-01-15T19:05:00Z" },
  { id: "mc_3", username: "dev_omar", text: "Algorithm brought me here and I'm not disappointed", likes: 156, created_at: "2025-01-15T19:12:00Z" },
  { id: "mc_4", username: "lily.rose", text: "Okay this is going viral for sure 💯", likes: 67, created_at: "2025-01-15T19:20:00Z" },
  { id: "mc_5", username: "mark.w", text: "Saved this immediately. Need to try this!", likes: 45, created_at: "2025-01-15T19:30:00Z" },
  { id: "mc_6", username: "sunny_days", text: "The quality is unreal 👏👏", likes: 123, created_at: "2025-01-15T19:45:00Z" },
  { id: "mc_7", username: "nate_codes", text: "POV: you scroll past this and miss out", likes: 312, created_at: "2025-01-15T20:00:00Z" },
  { id: "mc_8", username: "aria.designs", text: "The editing on this is next level 🎬", likes: 78, created_at: "2025-01-15T20:15:00Z" },
];

const formatCount = (num) => {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return `${Math.floor(diff / 604800)}w`;
};

export default function ShortsPage() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pausedIndex, setPausedIndex] = useState(null);

  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const lastTapRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, {
        headers: getAuthHeaders(),
        timeout: 8000,
      });
      if (res.data && (res.data.videos || res.data)) {
        const fetched = res.data.videos || res.data;
        if (Array.isArray(fetched) && fetched.length > 0 && fetched[0].video_url) {
          setVideos(fetched);
          return;
        }
      }
      setVideos(MOCK_VIDEOS);
    } catch (err) {
      await new Promise(r => setTimeout(r, 600));
      setVideos(MOCK_VIDEOS);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    fetchVideos();
    return () => { isMountedRef.current = false; };
  }, [fetchVideos]);

  const goToProfile = useCallback((userId) => {
    if (userId && !userId.startsWith("mock_")) navigate(`/viewprofile/${userId}`);
  }, [navigate]);

  // === ROBUST VIDEO PLAYBACK ===
  const playVideoAtIndex = useCallback((index) => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === index) {
        video.muted = isMuted;
        video.currentTime = 0;
        video.play().catch(() => {});
        setPausedIndex(null);
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [isMuted]);

  // Play when index changes or videos load
  useEffect(() => {
    if (videos.length > 0 && !loading) {
      // Small delay to ensure video element is mounted and has src
      const timer = setTimeout(() => playVideoAtIndex(currentIndex), 100);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, videos, loading, playVideoAtIndex]);

  // Handle video ready to play
  const handleVideoReady = useCallback((idx) => {
    if (idx === currentIndex && isMountedRef.current) {
      const v = videoRefs.current[idx];
      if (v && v.paused) {
        v.muted = isMuted;
        v.play().catch(() => {});
      }
    }
  }, [currentIndex, isMuted]);

  // Sync mute state to current video
  useEffect(() => {
    const v = videoRefs.current[currentIndex];
    if (v) {
      v.muted = isMuted;
      // If unmuting, try to play (might be blocked)
      if (!isMuted && v.paused) {
        v.play().catch(() => {});
      }
    }
  }, [isMuted, currentIndex]);

  // Progress bar
  useEffect(() => {
    let raf;
    const update = () => {
      const v = videoRefs.current[currentIndex];
      if (v && v.duration && isFinite(v.duration) && !v.paused) {
        setProgress((v.currentTime / v.duration) * 100);
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  // === SWIPE ===
  const handleTouchStart = useCallback((e) => {
    if (activeModal || isAnimating) return;
    touchStartRef.current = { y: e.touches[0].clientY, time: Date.now() };
    touchCurrentRef.current = { y: e.touches[0].clientY };
  }, [activeModal, isAnimating]);

  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = e.touches[0].clientY - touchStartRef.current.y;
    touchCurrentRef.current = { y: e.touches[0].clientY };
    let adj = diff;
    if (currentIndex === 0 && diff > 0) adj = diff * 0.3;
    else if (currentIndex === videos.length - 1 && diff < 0) adj = diff * 0.3;
    setTranslateY(adj);
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = (touchCurrentRef.current?.y || touchStartRef.current.y) - touchStartRef.current.y;
    const timeDiff = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(diff) / timeDiff;
    if (Math.abs(diff) > window.innerHeight * 0.2 || velocity > 0.5) {
      if (diff < 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
      else if (diff > 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      else snapBack();
    } else snapBack();
    touchStartRef.current = null;
    touchCurrentRef.current = null;
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const animateToSlide = useCallback((newIndex) => {
    setIsAnimating(true);
    setTranslateY((newIndex > currentIndex ? -1 : 1) * window.innerHeight);
    setTimeout(() => {
      if (isMountedRef.current) {
        setCurrentIndex(newIndex);
        setTranslateY(0);
        setIsAnimating(false);
        setProgress(0);
      }
    }, 250);
  }, [currentIndex]);

  const snapBack = useCallback(() => {
    setIsAnimating(true);
    setTranslateY(0);
    setTimeout(() => { if (isMountedRef.current) setIsAnimating(false); }, 250);
  }, []);

  // === WHEEL ===
  const handleWheel = useCallback((e) => {
    if (activeModal || isAnimating) return;
    e.preventDefault();
    if (wheelTimerRef.current) return;
    if (Math.abs(e.deltaY) > 50) {
      wheelTimerRef.current = setTimeout(() => {
        wheelTimerRef.current = null;
        if (e.deltaY > 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
        else if (e.deltaY < 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      }, 150);
    }
  }, [currentIndex, videos.length, activeModal, isAnimating, animateToSlide]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => { el.removeEventListener('wheel', handleWheel); if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current); };
  }, [handleWheel]);

  // === TAP ===
  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      handleLike(null, video);
    } else {
      lastTapRef.current = now;
      const v = videoRefs.current[currentIndex];
      if (!v) return;
      if (v.paused) {
        v.play().catch(() => {});
        setPausedIndex(null);
      } else {
        v.pause();
        setPausedIndex(currentIndex);
      }
    }
  }, [currentIndex]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const wasLiked = video.is_liked;
    setVideos(prev => prev.map(v =>
      v.id === video.id
        ? { ...v, likes: (v.likes || 0) + (wasLiked ? -1 : 1), is_liked: !wasLiked }
        : v
    ));
    if (!video.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); }
      catch (err) { console.error("Like error:", err); }
    }
  };

  // === COMMENTS ===
  const fetchComments = async () => {
    if (!currentVideo) return;
    if (currentVideo.id.startsWith("mock_")) {
      await new Promise(r => setTimeout(r, 200));
      setComments(MOCK_COMMENTS);
      return;
    }
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { headers: getAuthHeaders(), timeout: 5000 });
      setComments(res.data?.comments || []);
    } catch { setComments(MOCK_COMMENTS); }
  };

  useEffect(() => { if (activeModal === 'comments') fetchComments(); }, [activeModal]);

  const postComment = async () => {
    if (!commentText.trim() || !currentVideo) return;
    const newComment = { id: `cmt_${Date.now()}`, username: "You", text: commentText, likes: 0, created_at: new Date().toISOString() };
    setComments(prev => [newComment, ...prev]);
    setCommentText("");
    if (!currentVideo.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() }); }
      catch (err) { console.error("Comment error:", err); }
    }
  };

  const currentVideo = videos[currentIndex];

  // === LOADING ===
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin w-10 h-10 text-pink-500" />
          <p className="text-gray-400 text-sm">Loading feed...</p>
        </div>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white px-8 text-center">
        <Video size={48} className="text-gray-600 mb-4" />
        <h2 className="text-xl font-bold mb-2">No Videos Found</h2>
        <p className="text-gray-400">No videos available right now.</p>
        <button onClick={() => navigate('/upload')} className="mt-6 px-6 py-2 bg-pink-600 rounded-full font-semibold hover:bg-pink-700 transition">
          Upload First Video
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black overflow-hidden select-none" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      
      {/* VIEWPORT */}
      <div ref={containerRef} className="absolute inset-0 overflow-hidden z-[1]"
        onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        
        <div className="h-full" style={{
          transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`,
          transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none',
          willChange: 'transform'
        }}>
          {videos.map((video, idx) => (
            <div key={video.id} className="relative w-full bg-neutral-900 overflow-hidden" style={{ height: '100dvh' }}>
              
              {/* VIDEO - muted attribute is critical for autoplay */}
              <video
                ref={(el) => { videoRefs.current[idx] = el; }}
                src={video.video_url}
                loop
                playsInline
                muted
                preload="auto"
                className="absolute inset-0 w-full h-full object-cover block"
                onClick={(e) => handleVideoTap(e, video)}
                onCanPlay={() => handleVideoReady(idx)}
                onLoadedData={() => handleVideoReady(idx)}
              />

              {/* Gradient overlays */}
              <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none z-[5]"
                style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.4), transparent)' }} />
              <div className="absolute bottom-0 left-0 right-0 pointer-events-none z-[5]"
                style={{ height: 350, background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.3) 40%, transparent 100%)' }} />

              {/* Pause indicator */}
              {pausedIndex === idx && (
                <div className="absolute inset-0 flex items-center justify-center z-[8] pointer-events-none">
                  <div className="w-16 h-16 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                    <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[20px] border-l-white border-b-[12px] border-b-transparent ml-1" />
                  </div>
                </div>
              )}

              {/* Progress bar */}
              {idx === currentIndex && (
                <div className="absolute left-0 right-0 h-[2px] z-[20]" style={{ bottom: 60, background: 'rgba(255,255,255,0.15)' }}>
                  <div className="h-full rounded-full bg-[#FE2C55]" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }} />
                </div>
              )}

              {/* SIDEBAR */}
              <div className="absolute right-2.5 flex flex-col items-center gap-5 z-[10]" style={{ bottom: 140 }}>
                {/* Avatar */}
                <div className="flex flex-col items-center gap-1 mb-2">
                  <div className="relative">
                    <img src={video.avatar || "https://via.placeholder.com/150"}
                      className="w-11 h-11 rounded-full border-2 border-white object-cover cursor-pointer hover:scale-105 transition-transform"
                      alt="" onClick={(e) => { e.stopPropagation(); goToProfile(video.user_id); }} />
                    {!video.id.startsWith("mock_") && (
                      <button className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 bg-[#FE2C55] rounded-full flex items-center justify-center border-2 border-black text-white cursor-pointer hover:scale-110 transition-transform"
                        onClick={(e) => { e.stopPropagation(); goToProfile(video.user_id); }}>
                        <UserPlus size={10} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Like */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform"
                  onClick={(e) => handleLike(e, video)}>
                  <Heart size={30} className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] transition-transform hover:scale-110 ${video.is_liked ? 'text-[#FE2C55]' : ''}`}
                    fill={video.is_liked ? 'currentColor' : 'none'} stroke={video.is_liked ? '#FE2C55' : 'white'} strokeWidth={2} />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{formatCount(video.likes)}</span>
                </button>

                {/* Comment */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform"
                  onClick={() => setActiveModal('comments')}>
                  <MessageCircle size={30} className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{formatCount(video.comments_count || 0)}</span>
                </button>

                {/* Share */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform"
                  onClick={() => setActiveModal('share')}>
                  <Share2 size={30} className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">Share</span>
                </button>
              </div>

              {/* INFO */}
              <div className="absolute left-3 right-16 z-[10]" style={{ bottom: 80 }}>
                <h3 className="text-[15px] font-bold mb-1.5 cursor-pointer hover:underline underline-offset-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
                  onClick={() => goToProfile(video.user_id)}>
                  @{video.username || video.handle}
                </h3>
                <p className="text-[13px] leading-snug mb-2.5 line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{video.caption || video.description}</p>
                <div className="flex items-center gap-2 text-[12px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
                  <Music size={13} />
                  <span className="truncate max-w-[200px]">{video.sound_name || 'Original Sound'}</span>
                </div>
              </div>

              {/* Mock badge */}
              {video.id.startsWith("mock_") && (
                <div className="absolute top-16 left-3 flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] text-white/60 z-[20] border border-white/[0.08]">
                  <Video size={10} /><span>Preview</span>
                </div>
              )}

              {/* Mute toggle */}
              <button className="absolute top-16 right-5 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white border border-white/10 cursor-pointer z-[20] hover:bg-black/60 active:scale-90 transition-all"
                onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}>
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Slide counter */}
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[20] text-[11px] bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/[0.08]" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <span className="text-white/90 font-bold">{currentIndex + 1}</span>
        <span className="text-white/30 mx-0.5">/</span>
        <span className="text-white/50">{videos.length}</span>
      </div>

      {/* BOTTOM NAV */}
      <nav className="absolute bottom-0 left-0 right-0 h-[60px] flex justify-around items-center z-50"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.95) 60%, transparent)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <Link to="/" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-[3px] w-[50px] hover:text-white transition-colors no-underline">
          <Home size={22} /><span>Home</span>
        </Link>
        <Link to="/lives" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-[3px] w-[50px] hover:text-white transition-colors no-underline">
          <Radio size={22} /><span>Live</span>
        </Link>
        <div className="relative -bottom-[18px]">
          <Link to="/uploads" className="w-12 h-12 flex items-center justify-center rounded-[14px] text-white no-underline hover:scale-105 active:scale-95 transition-transform"
            style={{ background: 'linear-gradient(135deg, #FE2C55 0%, #ff6b81 100%)', boxShadow: '0 4px 16px rgba(254, 44, 85, 0.4)' }}>
            <Upload size={22} />
          </Link>
        </div>
        <Link to="/messages" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-[3px] w-[50px] hover:text-white transition-colors no-underline">
          <MessageSquare size={22} /><span>Messages</span>
        </Link>
        <Link to="/profile" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-[3px] w-[50px] hover:text-white transition-colors no-underline">
          <User size={22} /><span>Profile</span>
        </Link>
      </nav>

      {/* === COMMENTS MODAL === */}
      {activeModal === 'comments' && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-transparent" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-[500px] max-h-[70vh] bg-[#1a1a1a] rounded-t-2xl flex flex-col"
            onClick={e => e.stopPropagation()}
            style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            
            <div className="flex justify-between items-center px-4 py-3.5 border-b border-white/[0.08] shrink-0">
              <span className="text-[15px] font-bold">{formatCount(currentVideo?.comments_count || 0)} comments</span>
              <button className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white border-none cursor-pointer hover:bg-white/20 transition-colors"
                onClick={() => setActiveModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3" style={{ scrollbarWidth: 'none' }}>
              {comments.length > 0 ? comments.map(c => (
                <div key={c.id} className="flex gap-2.5 mb-4">
                  <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden">
                    {c.avatar && !c.avatar.includes("placeholder")
                      ? <img src={c.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                      : c.username?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-[12px] font-semibold text-neutral-400">@{c.username}</span>
                      <span className="text-[10px] text-neutral-600">{timeAgo(c.created_at)}</span>
                    </div>
                    <p className="text-[13px] leading-[1.4] text-neutral-200 break-words">{c.text}</p>
                    <div className="flex gap-4 mt-1.5">
                      <button className="flex items-center gap-1 bg-transparent border-none text-neutral-500 text-[11px] cursor-pointer hover:text-neutral-300 transition-colors p-0">
                        <Heart size={11} /><span>{c.likes > 0 ? formatCount(c.likes) : ''}</span>
                      </button>
                      <button className="bg-transparent border-none text-neutral-500 text-[11px] cursor-pointer hover:text-neutral-300 transition-colors p-0">Reply</button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-40 text-neutral-500 text-sm gap-2">
                  <MessageCircle size={32} className="opacity-30" />
                  <p>No comments yet.</p>
                  <p className="text-xs opacity-60">Be the first to share your thoughts!</p>
                </div>
              )}
            </div>

            <div className="flex gap-2 items-center px-3 py-2.5 border-t border-white/[0.08] bg-[#1a1a1a] shrink-0">
              <Smile size={18} className="text-neutral-500 shrink-0" />
              <input value={commentText} onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && postComment()}
                placeholder="Add comment..."
                className="flex-1 bg-white/[0.08] border-none rounded-full px-4 py-2.5 text-white text-[13px] outline-none placeholder:text-neutral-600 focus:bg-white/[0.12] transition-colors" />
              <button className={`w-[34px] h-[34px] rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all ${commentText.trim() ? 'bg-[#FE2C55] text-white scale-105' : 'bg-white/10 text-neutral-600'}`}
                onClick={postComment}>
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === SHARE MODAL === */}
      {activeModal === 'share' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60" onClick={() => setActiveModal(null)}
          style={{ animation: 'fadeIn 0.2s ease' }}>
          <div className="w-[90%] max-w-[380px] bg-[#1e1e1e] rounded-2xl p-5"
            onClick={e => e.stopPropagation()}
            style={{ animation: 'modalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-[16px] font-bold">Share to</h3>
              <button className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white border-none cursor-pointer hover:bg-white/20 transition-colors"
                onClick={() => setActiveModal(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-5">
              {[
                { name: 'Copy Link', icon: '🔗', bg: '#555' },
                { name: 'WhatsApp', icon: '💬', bg: '#25D366' },
                { name: 'Instagram', icon: '📷', bg: '#E1306C' },
                { name: 'Facebook', icon: '📘', bg: '#1877F2' },
                { name: 'Twitter', icon: '🐦', bg: '#1DA1F2' },
                { name: 'Messenger', icon: '✈️', bg: '#0084FF' },
              ].map((app, i) => (
                <button key={i} className="flex flex-col items-center gap-2 bg-transparent border-none text-white cursor-pointer hover:scale-105 active:scale-95 transition-transform p-1"
                  onClick={() => { if (app.name === 'Copy Link') navigator.clipboard?.writeText(window.location.href); setActiveModal(null); }}>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl" style={{ background: app.bg + '22' }}>
                    {app.icon}
                  </div>
                  <span className="text-[11px] text-neutral-400">{app.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Minimal keyframes - only what Tailwind can't do */}
      <style>{`
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalPop { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}
