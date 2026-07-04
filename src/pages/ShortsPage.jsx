import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Music, X, Send, 
  Smile, UserPlus, Volume2, VolumeX, 
  Loader2, Video,
  Home, Radio, MessageSquare, Upload, User, Play
} from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
};

const MOCK_VIDEOS = [
  {
    id: "mock_1", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    avatar: "https://i.pravatar.cc/150?img=1", profile_url: "https://i.pravatar.cc/150?img=1",
    user_id: "user_sarah", username: "sarah.creates", handle: "sarah.creates",
    caption: "This sunset was absolutely unreal 🌅 Caught it just in time",
    likes: 48200, is_liked: false, comments_count: 342, sound_name: "Golden Hour - JVKE",
    created_at: "2025-01-15T18:30:00Z"
  },
  {
    id: "mock_2", video_url: "https://media.w3.org/2010/05/bunny/trailer.mp4",
    avatar: "https://i.pravatar.cc/150?img=3", profile_url: "https://i.pravatar.cc/150?img=3",
    user_id: "user_marcus", username: "marcus.cooks", handle: "marcus.cooks",
    caption: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!",
    likes: 127400, is_liked: true, comments_count: 1289, sound_name: "original sound - marcus.cooks",
    created_at: "2025-01-14T12:00:00Z"
  },
  {
    id: "mock_3", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    avatar: "https://i.pravatar.cc/150?img=5", profile_url: "https://i.pravatar.cc/150?img=5",
    user_id: "user_luna", username: "luna.dances", handle: "luna.dances",
    caption: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?",
    likes: 89300, is_liked: false, comments_count: 567, sound_name: "Espresso - Sabrina Carpenter",
    created_at: "2025-01-13T21:15:00Z"
  },
  {
    id: "mock_4", video_url: "https://www.w3schools.com/html/mov_bbb.mp4",
    avatar: "https://i.pravatar.cc/150?img=8", profile_url: "https://i.pravatar.cc/150?img=8",
    user_id: "user_alex", username: "alex.explores", handle: "alex.explores",
    caption: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step",
    likes: 234100, is_liked: false, comments_count: 2103, sound_name: "Run Boy Run - Woodkid",
    created_at: "2025-01-12T09:45:00Z"
  },
  {
    id: "mock_5", video_url: "https://media.w3.org/2010/05/video/movie_300.mp4",
    avatar: "https://i.pravatar.cc/150?img=11", profile_url: "https://i.pravatar.cc/150?img=11",
    user_id: "user_mia", username: "mia.art", handle: "mia.art",
    caption: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing",
    likes: 67800, is_liked: true, comments_count: 412, sound_name: "Lofi Study Beats - LofiGirl",
    created_at: "2025-01-11T15:30:00Z"
  },
  {
    id: "mock_6", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    avatar: "https://i.pravatar.cc/150?img=12", profile_url: "https://i.pravatar.cc/150?img=12",
    user_id: "user_jake", username: "jake.tech", handle: "jake.tech",
    caption: "This AI tool just changed how I edit videos forever 🤯 Link in bio",
    likes: 156000, is_liked: false, comments_count: 934, sound_name: "original sound - jake.tech",
    created_at: "2025-01-10T20:00:00Z"
  },
  {
    id: "mock_7", video_url: "https://media.w3.org/2010/05/bunny/trailer.mp4",
    avatar: "https://i.pravatar.cc/150?img=15", profile_url: "https://i.pravatar.cc/150?img=15",
    user_id: "user_ava", username: "ava.fits", handle: "ava.fits",
    caption: "POV: you finally found the perfect gym routine 💪 30 day challenge results",
    likes: 312000, is_liked: false, comments_count: 3456, sound_name: "Eye of the Tiger - Survivor",
    created_at: "2025-01-09T07:00:00Z"
  },
  {
    id: "mock_8", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    avatar: "https://i.pravatar.cc/150?img=18", profile_url: "https://i.pravatar.cc/150?img=18",
    user_id: "user_nox", username: "nox.films", handle: "nox.films",
    caption: "Shot this on iPhone 16 Pro with zero editing apps 📱 Cinematic much?",
    likes: 445000, is_liked: false, comments_count: 5678, sound_name: "Interstellar - Hans Zimmer",
    created_at: "2025-01-08T23:00:00Z"
  },
  {
    id: "mock_9", video_url: "https://www.w3schools.com/html/mov_bbb.mp4",
    avatar: "https://i.pravatar.cc/150?img=20", profile_url: "https://i.pravatar.cc/150?img=20",
    user_id: "user_zoe", username: "zoe.comedy", handle: "zoe.comedy",
    caption: "When your mom discovers emojis 😂😭 She thinks 💀 means dead inside",
    likes: 891000, is_liked: true, comments_count: 12340, sound_name: "original sound - zoe.comedy",
    created_at: "2025-01-07T16:30:00Z"
  },
  {
    id: "mock_10", video_url: "https://media.w3.org/2010/05/video/movie_300.mp4",
    avatar: "https://i.pravatar.cc/150?img=22", profile_url: "https://i.pravatar.cc/150?img=22",
    user_id: "user_kai", username: "kai.skates", handle: "kai.skates",
    caption: "Landed my first 900 after 8 months of trying 🛹🤙 Never giving up",
    likes: 567000, is_liked: false, comments_count: 7890, sound_name: "Lose Yourself - Eminem",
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
  const [needsTap, setNeedsTap] = useState(true);
  const [videoErrors, setVideoErrors] = useState({});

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
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { headers: getAuthHeaders(), timeout: 8000 });
      if (res.data && (res.data.videos || res.data)) {
        const fetched = res.data.videos || res.data;
        if (Array.isArray(fetched) && fetched.length > 0 && fetched[0].video_url) {
          setVideos(fetched);
          return;
        }
      }
      await new Promise(r => setTimeout(r, 400));
      setVideos(MOCK_VIDEOS);
    } catch (err) {
      await new Promise(r => setTimeout(r, 400));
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

  const unlockAndPlay = useCallback(() => {
    setNeedsTap(false);
    const v = videoRefs.current[currentIndex];
    if (v) {
      v.muted = isMuted;
      v.play().catch(() => {});
    }
  }, [currentIndex, isMuted]);

  const playVideoAtIndex = useCallback((index) => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === index) {
        video.currentTime = 0;
        video.muted = needsTap ? true : isMuted;
        video.play().catch(() => {});
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [needsTap, isMuted]);

  useEffect(() => {
    if (videos.length > 0 && !loading && !needsTap) {
      playVideoAtIndex(currentIndex);
    }
  }, [currentIndex, videos, loading, needsTap, playVideoAtIndex]);

  useEffect(() => {
    const v = videoRefs.current[currentIndex];
    if (v && !needsTap) v.muted = isMuted;
  }, [isMuted, currentIndex, needsTap]);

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
    const diff = (touchCurrentRef.current?.y || 0) - touchStartRef.current.y;
    const vel = Math.abs(diff) / (Date.now() - touchStartRef.current.time);
    if (Math.abs(diff) > window.innerHeight * 0.2 || vel > 0.5) {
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

  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    if (needsTap) { unlockAndPlay(); return; }
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      handleLike(null, video);
    } else {
      lastTapRef.current = now;
      const v = videoRefs.current[currentIndex];
      if (!v) return;
      v.paused ? v.play() : v.pause();
    }
  }, [currentIndex, needsTap, unlockAndPlay]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const wasLiked = video.is_liked;
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: (v.likes || 0) + (wasLiked ? -1 : 1), is_liked: !wasLiked } : v));
    if (!video.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); } catch {}
    }
  };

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
    const c = { id: `cmt_${Date.now()}`, video_id: currentVideo.id, username: "You", text: commentText, likes: 0, created_at: new Date().toISOString() };
    setComments(prev => [c, ...prev]);
    setCommentText("");
    if (!currentVideo.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() }); } catch {}
    }
  };

  const handleVideoError = (idx) => {
    setVideoErrors(prev => ({ ...prev, [idx]: true }));
  };

  const currentVideo = videos[currentIndex];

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

  if (!loading && videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-black text-white px-8 text-center">
        <Video size={48} className="text-gray-600 mb-4" />
        <h2 className="text-xl font-bold mb-2">No Videos Found</h2>
        <p className="text-gray-400 text-sm">No videos available right now.</p>
        <button onClick={() => navigate('/upload')} className="mt-6 px-6 py-2 bg-pink-600 rounded-full font-semibold hover:bg-pink-700 transition-colors">Upload First Video</button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black overflow-hidden select-none" style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      
      <div ref={containerRef} className="absolute inset-0 overflow-hidden z-[1]" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        <div className="will-change-transform h-full" style={{
          transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`,
          transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none'
        }}>
          {videos.map((video, idx) => (
            <div key={video.id} className="relative w-full bg-neutral-900 overflow-hidden" style={{ height: '100dvh' }}>
              {!videoErrors[idx] ? (
                <video
                  ref={el => { videoRefs.current[idx] = el; }}
                  src={video.video_url}
                  loop
                  playsInline
                  muted={needsTap ? true : isMuted}
                  preload="auto"
                  className="absolute inset-0 w-full h-full object-cover block"
                  onClick={e => handleVideoTap(e, video)}
                  onError={() => handleVideoError(idx)}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-900 text-neutral-500 gap-3">
                  <Video size={40} className="opacity-30" />
                  <span className="text-xs opacity-60">Video unavailable</span>
                </div>
              )}

              {/* Gradient overlays */}
              <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none z-[5]" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.5), transparent)' }} />
              <div className="absolute bottom-0 left-0 right-0 pointer-events-none z-[5]" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)', height: '55%' }} />

              {/* Progress bar */}
              {idx === currentIndex && (
                <div className="absolute bottom-[60px] left-0 right-0 h-[2px] bg-white/15 z-[20]">
                  <div className="h-full bg-[#FE2C55] rounded-sm" style={{ width: `${progress}%`, transition: 'width 0.1s linear' }} />
                </div>
              )}

              {/* Tap to start overlay */}
              {idx === currentIndex && needsTap && (
                <div className="absolute inset-0 z-[30] flex flex-col items-center justify-center bg-black/30 cursor-pointer" onClick={unlockAndPlay}>
                  <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20 mb-4 hover:bg-white/30 transition-colors">
                    <Play size={36} className="text-white ml-1" fill="white" />
                  </div>
                  <span className="text-white/80 text-sm font-medium">Tap to play</span>
                </div>
              )}

              {/* Sidebar */}
              <div className="absolute right-2.5 bottom-36 flex flex-col items-center gap-5 z-[10]">
                {/* Avatar */}
                <div className="flex flex-col items-center gap-1 mb-1">
                  <div className="relative mb-1.5">
                    <img
                      src={video.avatar || video.profile_url || "https://via.placeholder.com/150"}
                      className="w-11 h-11 rounded-full border-2 border-white object-cover cursor-pointer hover:scale-105 transition-transform"
                      alt="" onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }}
                    />
                    {!video.id.startsWith("mock_") && (
                      <button className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 bg-[#FE2C55] rounded-full flex items-center justify-center border-2 border-black text-white cursor-pointer hover:scale-110 transition-transform" onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }}>
                        <UserPlus size={10} />
                      </button>
                    )}
                  </div>
                </div>
                {/* Like */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform" onClick={e => handleLike(e, video)}>
                  <Heart size={30} className={`drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] transition-transform hover:scale-110 ${video.is_liked ? 'text-[#FE2C55]' : ''}`} fill={video.is_liked ? 'currentColor' : 'none'} style={video.is_liked ? { animation: 'likePop 0.3s ease' } : {}} />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{formatCount(video.likes)}</span>
                </button>
                {/* Comment */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform" onClick={() => setActiveModal('comments')}>
                  <MessageCircle size={30} className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">{formatCount(video.comments_count || 0)}</span>
                </button>
                {/* Share */}
                <button className="flex flex-col items-center gap-1 bg-transparent border-none text-white cursor-pointer active:scale-90 transition-transform" onClick={() => setActiveModal('share')}>
                  <Share2 size={30} className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] hover:scale-110 transition-transform" />
                  <span className="text-[11px] font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">Share</span>
                </button>
              </div>

              {/* Info */}
              <div className="absolute bottom-[72px] left-3 right-20 z-[10]" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.7)' }}>
                <h3 className="text-[15px] font-bold mb-1.5 cursor-pointer hover:underline underline-offset-2" onClick={() => goToProfile(video.user_id)}>@{video.username || video.handle}</h3>
                <p className="text-[13px] leading-snug mb-2.5 line-clamp-2">{video.caption || video.description}</p>
                <div className="flex items-center gap-2 text-[12px]">
                  <Music size={13} />
                  <span className="truncate max-w-[200px]">{video.sound_name || 'Original Sound'}</span>
                </div>
              </div>

              {/* Mock badge */}
              {video.id.startsWith("mock_") && (
                <div className="absolute top-[56px] left-3 flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] text-white/50 z-[20] border border-white/[0.06]">
                  <Video size={9} />
                  <span>Preview</span>
                </div>
              )}

              {/* Slide counter */}
              {idx === currentIndex && videos.length > 0 && (
                <div className="absolute top-[56px] left-1/2 -translate-x-1/2 z-[20] text-[11px] bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/[0.06] tabular-nums">
                  <span className="text-white/90 font-bold">{currentIndex + 1}</span>
                  <span className="text-white/30 mx-0.5">/</span>
                  <span className="text-white/40">{videos.length}</span>
                </div>
              )}

              {/* Mute toggle */}
              <button className="absolute top-[56px] right-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white border border-white/10 cursor-pointer z-[20] hover:bg-black/60 active:scale-90 transition-all" onClick={e => { e.stopPropagation(); setIsMuted(!isMuted); }}>
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="absolute bottom-0 left-0 right-0 h-[60px] z-[50] flex justify-around items-center" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.95) 60%, transparent)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <Link to="/" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-0.5 w-12 hover:text-white transition-colors no-underline">
          <Home size={22} /><span>Home</span>
        </Link>
        <Link to="/lives" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-0.5 w-12 hover:text-white transition-colors no-underline">
          <Radio size={22} /><span>Live</span>
        </Link>
        <div className="relative -bottom-[18px]">
          <Link to="/uploads" className="w-12 h-12 rounded-[14px] flex items-center justify-center no-underline hover:scale-105 active:scale-95 transition-transform" style={{ background: 'linear-gradient(135deg, #FE2C55, #ff6b81)', boxShadow: '0 4px 16px rgba(254,44,85,0.4)' }}>
            <Upload size={22} className="text-white" />
          </Link>
        </div>
        <Link to="/messages" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-0.5 w-12 hover:text-white transition-colors no-underline">
          <MessageSquare size={22} /><span>Messages</span>
        </Link>
        <Link to="/profile" className="flex flex-col items-center justify-center text-white/50 text-[10px] gap-0.5 w-12 hover:text-white transition-colors no-underline">
          <User size={22} /><span>Profile</span>
        </Link>
      </nav>

      {/* Comments Modal */}
      {activeModal === 'comments' && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-[500px] max-h-[70vh] bg-[#1a1a1a] rounded-t-2xl flex flex-col" style={{ animation: 'slideUp 0.3s cubic-bezier(0.16,1,0.3,1)' }} onClick={e => e.stopPropagation()}>
            <div className="px-4 py-3.5 border-b border-white/[0.06] flex justify-between items-center shrink-0">
              <span className="text-[14px] font-bold">{formatCount(currentVideo?.comments_count || 0)} comments</span>
              <button className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white border-none cursor-pointer hover:bg-white/20 transition-colors" onClick={() => setActiveModal(null)}><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3" style={{ scrollbarWidth: 'none' }}>
              {comments.length > 0 ? comments.map(c => (
                <div key={c.id} className="flex gap-2.5 mb-4">
                  <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden">
                    {c.avatar && !c.avatar.includes("placeholder") ? (
                      <img src={c.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : c.username?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-[11px] font-semibold text-neutral-400">@{c.username}</span>
                      <span className="text-[10px] text-neutral-600">{timeAgo(c.created_at)}</span>
                    </div>
                    <p className="text-[13px] leading-snug text-neutral-200 break-words">{c.text}</p>
                    <div className="flex gap-4 mt-1.5">
                      <button className="flex items-center gap-1 bg-transparent border-none text-neutral-500 text-[10px] cursor-pointer hover:text-neutral-300 transition-colors p-0">
                        <Heart size={11} /><span>{c.likes > 0 ? formatCount(c.likes) : ''}</span>
                      </button>
                      <button className="bg-transparent border-none text-neutral-500 text-[10px] cursor-pointer hover:text-neutral-300 transition-colors p-0">Reply</button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-40 text-neutral-500 text-sm gap-2">
                  <MessageCircle size={30} className="opacity-20" />
                  <p>No comments yet.</p>
                  <p className="text-[11px] opacity-50">Be the first to share your thoughts!</p>
                </div>
              )}
            </div>
            <div className="px-3 py-2.5 border-t border-white/[0.06] flex gap-2 items-center bg-[#1a1a1a] shrink-0">
              <Smile size={18} className="text-neutral-500 shrink-0" />
              <input
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && postComment()}
                placeholder="Add comment..."
                className="flex-1 bg-white/[0.07] border-none rounded-full px-4 py-2.5 text-[13px] text-white outline-none placeholder-neutral-600 focus:bg-white/[0.1] transition-colors"
              />
              <button
                className={`w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all ${commentText.trim() ? 'bg-[#FE2C55] text-white scale-105' : 'bg-white/10 text-neutral-600'}`}
                onClick={postComment}
              >
                <Send size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {activeModal === 'share' && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center" style={{ animation: 'fadeIn 0.2s ease' }} onClick={() => setActiveModal(null)}>
          <div className="w-[90%] max-w-[380px] bg-[#1e1e1e] rounded-2xl p-5" style={{ animation: 'modalPop 0.25s cubic-bezier(0.16,1,0.3,1)' }} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-[15px] font-bold text-white">Share to</h3>
              <button className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white border-none cursor-pointer hover:bg-white/20 transition-colors" onClick={() => setActiveModal(null)}><X size={18} /></button>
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
                <button key={i} className="flex flex-col items-center gap-2 bg-transparent border-none text-white cursor-pointer p-1 hover:scale-105 active:scale-95 transition-transform" onClick={() => {
                  if (app.name === 'Copy Link') navigator.clipboard?.writeText(window.location.href);
                  setActiveModal(null);
                }}>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl" style={{ background: app.bg + '22' }}>{app.icon}</div>
                  <span className="text-[10px] text-neutral-400">{app.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Minimal animations only - can't do these in Tailwind */}
      <style>{`
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes modalPop { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
        @keyframes likePop { 0% { transform: scale(1); } 50% { transform: scale(1.3); } 100% { transform: scale(1); } }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}

const formatCount = (num) => {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const d = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (d < 60) return 'now';
  if (d < 3600) return `${Math.floor(d / 60)}m`;
  if (d < 86400) return `${Math.floor(d / 3600)}h`;
  if (d < 604800) return `${Math.floor(d / 86400)}d`;
  return `${Math.floor(d / 604800)}w`;
};
