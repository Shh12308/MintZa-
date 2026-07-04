import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Music, X, Send, 
  Smile, UserPlus, Play, Pause, Volume2, VolumeX, 
  MoreVertical, ChevronLeft, Loader2, Video,
  Home, Radio, MessageSquare, Upload, User
} from "lucide-react";

// --- CONFIGURATION ---
const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

// --- AUTH HELPER ---
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// --- MOCK VIDEOS ---
const MOCK_VIDEOS = [
  {
    id: "mock_1",
    video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    avatar: "https://i.pravatar.cc/150?img=1",
    profile_url: "https://i.pravatar.cc/150?img=1",
    user_id: "user_sarah",
    username: "sarah.creates",
    handle: "sarah.creates",
    caption: "This sunset was absolutely unreal 🌅 Caught it just in time before the clouds rolled in",
    description: "This sunset was absolutely unreal 🌅 Caught it just in time before the clouds rolled in",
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
    profile_url: "https://i.pravatar.cc/150?img=3",
    user_id: "user_marcus",
    username: "marcus.cooks",
    handle: "marcus.cooks",
    caption: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!",
    description: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!",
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
    profile_url: "https://i.pravatar.cc/150?img=5",
    user_id: "user_luna",
    username: "luna.dances",
    handle: "luna.dances",
    caption: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?",
    description: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?",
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
    profile_url: "https://i.pravatar.cc/150?img=8",
    user_id: "user_alex",
    username: "alex.explores",
    handle: "alex.explores",
    caption: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step",
    description: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step",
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
    profile_url: "https://i.pravatar.cc/150?img=11",
    user_id: "user_mia",
    username: "mia.art",
    handle: "mia.art",
    caption: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing",
    description: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing",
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
    profile_url: "https://i.pravatar.cc/150?img=12",
    user_id: "user_jake",
    username: "jake.tech",
    handle: "jake.tech",
    caption: "This AI tool just changed how I edit videos forever 🤯 Link in bio",
    description: "This AI tool just changed how I edit videos forever 🤯 Link in bio",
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
    profile_url: "https://i.pravatar.cc/150?img=15",
    user_id: "user_ava",
    username: "ava.fits",
    handle: "ava.fits",
    caption: "POV: you finally found the perfect gym routine 💪 30 day challenge results",
    description: "POV: you finally found the perfect gym routine 💪 30 day challenge results",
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
    profile_url: "https://i.pravatar.cc/150?img=18",
    user_id: "user_nox",
    username: "nox.films",
    handle: "nox.films",
    caption: "Shot this on iPhone 16 Pro with zero editing apps 📱 Cinematic much?",
    description: "Shot this on iPhone 16 Pro with zero editing apps 📱 Cinematic much?",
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
    profile_url: "https://i.pravatar.cc/150?img=20",
    user_id: "user_zoe",
    username: "zoe.comedy",
    handle: "zoe.comedy",
    caption: "When your mom discovers emojis 😂😭 She thinks 💀 means \"I'm dead inside\"",
    description: "When your mom discovers emojis 😂😭 She thinks 💀 means \"I'm dead inside\"",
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
    profile_url: "https://i.pravatar.cc/150?img=22",
    user_id: "user_kai",
    username: "kai.skates",
    handle: "kai.skates",
    caption: "Landed my first 900 after 8 months of trying 🛹🤙 Never giving up",
    description: "Landed my first 900 after 8 months of trying 🛹🤙 Never giving up",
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

// ============================================
// --- MAIN COMPONENT ---
// ============================================

export default function ShortsPage() {
  const navigate = useNavigate();
  
  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true); 
  const [activeModal, setActiveModal] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState(null);
  const [progress, setProgress] = useState(0);

  // --- REFS ---
  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const lastTapRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  // --- DATA FETCHING ---
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { 
        headers: getAuthHeaders(),
        timeout: 8000,
      });
      
      if (res.data && (res.data.videos || res.data)) {
        const fetched = res.data.videos || res.data;
        // Only use API data if it actually has playable videos
        if (Array.isArray(fetched) && fetched.length > 0 && fetched[0].video_url) {
          setVideos(fetched);
          return;
        }
      }
      // Fallback to mock if API returns empty or malformed data
      setVideos(MOCK_VIDEOS);
    } catch (err) {
      console.log("API unavailable, loading mock videos:", err.message);
      // Simulate a small loading delay for the mock data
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

  // --- NAVIGATE TO PROFILE ---
  const goToProfile = useCallback((userId) => {
    if (userId && !userId.startsWith("mock_")) navigate(`/viewprofile/${userId}`);
  }, [navigate]);

  // --- VIDEO PLAYBACK LOGIC ---
  const playVideoAtIndex = useCallback((index) => {
    videoRefs.current.forEach((video, i) => {
      if (video) {
        if (i === index) {
          video.currentTime = 0;
          const playPromise = video.play();
          if (playPromise !== undefined) {
            playPromise.catch(error => console.log("Autoplay prevented:", error));
          }
        } else {
          video.pause();
          video.currentTime = 0;
        }
      }
    });
  }, []);

  useEffect(() => {
    if (videos.length > 0 && !loading) {
      playVideoAtIndex(currentIndex);
    }
  }, [currentIndex, videos, loading, playVideoAtIndex]);

  // --- MUTE HANDLER ---
  useEffect(() => {
    const currentVideo = videoRefs.current[currentIndex];
    if (currentVideo) {
      currentVideo.muted = isMuted;
    }
  }, [isMuted, currentIndex]);

  // --- PROGRESS BAR ---
  useEffect(() => {
    let raf;
    const update = () => {
      const v = videoRefs.current[currentIndex];
      if (v && v.duration && !v.paused) {
        setProgress((v.currentTime / v.duration) * 100);
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  // --- SWIPE LOGIC ---
  const handleTouchStart = useCallback((e) => {
    if (activeModal || isAnimating) return;
    const touch = e.touches[0];
    touchStartRef.current = { y: touch.clientY, time: Date.now() };
    touchCurrentRef.current = { y: touch.clientY };
    setSwipeDirection(null);
  }, [activeModal, isAnimating]);

  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const touch = e.touches[0];
    const diff = touch.clientY - touchStartRef.current.y;
    touchCurrentRef.current = { y: touch.clientY };
    if (Math.abs(diff) > 10) setSwipeDirection(diff > 0 ? 'down' : 'up');
    
    let adjustedDiff = diff;
    if (currentIndex === 0 && diff > 0) adjustedDiff = diff * 0.3;
    else if (currentIndex === videos.length - 1 && diff < 0) adjustedDiff = diff * 0.3;
    
    setTranslateY(adjustedDiff);
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = (touchCurrentRef.current?.y || touchStartRef.current.y) - touchStartRef.current.y;
    const timeDiff = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(diff) / timeDiff;
    const shouldSwipe = Math.abs(diff) > window.innerHeight * 0.2 || velocity > 0.5;
    
    if (shouldSwipe) {
      if (diff < 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
      else if (diff > 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      else snapBack();
    } else {
      snapBack();
    }
    touchStartRef.current = null;
    touchCurrentRef.current = null;
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const animateToSlide = useCallback((newIndex) => {
    setIsAnimating(true);
    const direction = newIndex > currentIndex ? -1 : 1;
    setTranslateY(direction * window.innerHeight);
    setTimeout(() => {
      if (isMountedRef.current) {
        setCurrentIndex(newIndex);
        setTranslateY(0);
        setIsAnimating(false);
        setSwipeDirection(null);
        setProgress(0);
      }
    }, 250);
  }, [currentIndex]);

  const snapBack = useCallback(() => {
    setIsAnimating(true);
    setTranslateY(0);
    setTimeout(() => { if (isMountedRef.current) { setIsAnimating(false); setSwipeDirection(null); } }, 250);
  }, []);

  // --- MOUSE WHEEL NAVIGATION ---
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

  // --- TAP TO PAUSE/PLAY ---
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
      if (v.paused) v.play();
      else v.pause();
    }
  }, [currentIndex]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const isLiked = video.is_liked; 
    setVideos(prev => prev.map(v => 
      v.id === video.id 
        ? { ...v, likes: (v.likes || 0) + (isLiked ? -1 : 1), is_liked: !isLiked } 
        : v
    ));

    // Only call API for real videos
    if (!video.id.startsWith("mock_")) {
      try { 
        await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); 
      } catch (err) { console.error("Like error:", err); }
    }
  };

  // --- FETCH COMMENTS ---
  const fetchComments = async () => {
    if (!currentVideo) return;

    // Use mock comments for mock videos
    if (currentVideo.id.startsWith("mock_")) {
      await new Promise(r => setTimeout(r, 300));
      setComments(MOCK_COMMENTS);
      return;
    }

    try {
      const res = await axios.get(`${API_BASE}/api/videos/${currentVideo.id}/comments`, {
        headers: getAuthHeaders(),
        timeout: 5000,
      });
      if (res.data && res.data.comments) {
        setComments(res.data.comments);
      } else {
        setComments([]);
      }
    } catch (err) {
      console.error("Failed to fetch comments:", err);
      setComments(MOCK_COMMENTS);
    }
  };

  useEffect(() => {
    if (activeModal === 'comments') {
      fetchComments();
    }
  }, [activeModal]);

  const postComment = async () => {
    if (!commentText.trim() || !currentVideo) return;
    const newComment = {
      id: `cmt_${Date.now()}`,
      video_id: currentVideo.id,
      user_id: "current_user",
      username: "You",
      avatar: "https://via.placeholder.com/50",
      text: commentText,
      likes: 0,
      created_at: new Date().toISOString()
    };
    setComments(prev => [newComment, ...prev]);
    setCommentText("");

    if (!currentVideo.id.startsWith("mock_")) {
      try {
        await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() });
      } catch (err) { console.error("Post comment error:", err); }
    }
  };

  // --- RENDER HELPERS ---
  const currentVideo = videos[currentIndex];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Loader2 className="animate-spin w-10 h-10 text-pink-500" />
            <div className="absolute inset-0 animate-ping opacity-20">
              <Loader2 className="w-10 h-10 text-pink-500" />
            </div>
          </div>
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
        <p className="text-gray-400">It looks like there are no videos available right now.</p>
        <button onClick={() => navigate('/upload')} className="mt-6 px-6 py-2 bg-pink-600 rounded-full font-semibold hover:bg-pink-700 transition">
          Upload First Video
        </button>
      </div>
    );
  }

  return (
    <div className="shorts-container">
      <div ref={containerRef} className="shorts-viewport" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        <div className="shorts-track" style={{ 
            transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`, 
            transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none' 
          }}>
          
          {videos.map((video, idx) => (
            <div key={video.id} className="shorts-slide">
              <video
                ref={(el) => (videoRefs.current[idx] = el)}
                src={video.video_url}
                loop
                playsInline
                preload="metadata" 
                className="shorts-video"
                onClick={(e) => handleVideoTap(e, video)}
              />
              
              {/* Gradient overlays for better text readability */}
              <div className="slide-gradient-top" />
              <div className="slide-gradient-bottom" />
              
              {idx === currentIndex && (
                <div className="progress-container">
                  <div className="progress-bar" style={{ width: `${progress}%` }} />
                </div>
              )}

              <div className="shorts-sidebar">
                <div className="sidebar-action profile-action">
                  <div className="profile-avatar-wrapper">
                    <img
                      src={video.avatar || video.profile_url || "https://via.placeholder.com/150"}
                      className="profile-avatar"
                      alt="User"
                      onClick={(e) => { e.stopPropagation(); goToProfile(video.user_id); }}
                    />
                    {!video.id.startsWith("mock_") && (
                      <button className="follow-badge" onClick={(e) => { e.stopPropagation(); goToProfile(video.user_id); }}>
                        <UserPlus size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <button className="sidebar-action" onClick={(e) => handleLike(e, video)}>
                  <Heart className={`action-icon ${video.is_liked ? 'liked' : ''}`} fill={video.is_liked ? 'currentColor' : 'none'} />
                  <span className="action-label">{formatCount(video.likes)}</span>
                </button>

                <button className="sidebar-action" onClick={() => setActiveModal('comments')}>
                  <MessageCircle className="action-icon" />
                  <span className="action-label">{formatCount(video.comments_count || 0)}</span>
                </button>

                <button className="sidebar-action" onClick={() => setActiveModal('share')}>
                  <Share2 className="action-icon" />
                  <span className="action-label">Share</span>
                </button>
              </div>

              <div className="shorts-info">
                <h3 className="info-username" onClick={() => goToProfile(video.user_id)}>
                  @{video.username || video.handle}
                </h3>
                <p className="info-description">{video.caption || video.description}</p>
                <div className="info-sound">
                  <Music size={14} />
                  <span className="text-ellipsis">{video.sound_name || 'Original Sound'}</span>
                </div>
              </div>

              {/* Mock badge indicator */}
              {video.id.startsWith("mock_") && (
                <div className="mock-badge">
                  <Video size={10} />
                  <span>Preview</span>
                </div>
              )}

              <button className="mute-toggle" onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}>
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Slide counter */}
      {videos.length > 0 && (
        <div className="slide-counter">
          <span className="slide-counter-current">{currentIndex + 1}</span>
          <span className="slide-counter-sep">/</span>
          <span className="slide-counter-total">{videos.length}</span>
        </div>
      )}

      <nav className="bottom-nav">
        <Link to="/" className="nav-item">
          <Home size={24} />
          <span>Home</span>
        </Link>
        <Link to="/lives" className="nav-item">
          <Radio size={24} />
          <span>Live</span>
        </Link>
        
        <div className="nav-item-wrapper-upload">
          <Link to="/uploads" className="nav-upload-btn">
            <div className="nav-upload-icon">
              <Upload size={24} />
            </div>
          </Link>
        </div>

        <Link to="/messages" className="nav-item">
          <MessageSquare size={24} />
          <span>Messages</span>
        </Link>
        <Link to="/profile" className="nav-item">
          <User size={24} />
          <span>Profile</span>
        </Link>
      </nav>

      {/* COMMENTS MODAL */}
      {activeModal === 'comments' && (
        <div className="modal-overlay modal-slide-up" onClick={() => setActiveModal(null)}>
          <div className="comments-modal" onClick={e => e.stopPropagation()}>
            <div className="comments-header">
              <span className="comments-title">{formatCount(currentVideo?.comments_count || 0)} comments</span>
              <button className="close-btn" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="comments-list">
              {comments.length > 0 ? comments.map(c => (
                <div key={c.id} className="comment-item">
                  <div className="comment-avatar">
                    {c.avatar && !c.avatar.includes("placeholder") ? (
                      <img src={c.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      c.username?.[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="comment-content">
                    <div className="comment-meta">
                      <span className="comment-username">@{c.username}</span>
                      <span className="comment-time">{timeAgo(c.created_at)}</span>
                    </div>
                    <p>{c.text}</p>
                    <div className="comment-actions-row">
                      <button className="comment-like-btn">
                        <Heart size={12} />
                        <span>{c.likes > 0 ? formatCount(c.likes) : ''}</span>
                      </button>
                      <button className="comment-reply-btn">Reply</button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-40 text-gray-500 text-sm gap-2">
                  <MessageCircle size={32} className="opacity-30" />
                  <p>No comments yet.</p>
                  <p className="text-xs opacity-60">Be the first to share your thoughts!</p>
                </div>
              )}
            </div>
            <div className="comment-input-area">
              <Smile size={20} className="text-gray-500 flex-shrink-0" />
              <input 
                value={commentText} 
                onChange={e => setCommentText(e.target.value)} 
                onKeyDown={e => e.key === 'Enter' && postComment()}
                placeholder="Add comment..." 
                className="comment-input" 
              />
              <button 
                className={`send-btn ${commentText.trim() ? 'active' : ''}`} 
                onClick={() => postComment()}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {activeModal === 'share' && (
        <div className="modal-overlay modal-fade" onClick={() => setActiveModal(null)}>
          <div className="share-modal" onClick={e => e.stopPropagation()}>
            <div className="share-header">
              <h3 className="share-title">Share to</h3>
              <button className="close-btn" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="share-grid">
              {[
                { name: 'Copy Link', icon: '🔗', color: '#555' },
                { name: 'WhatsApp', icon: '💬', color: '#25D366' },
                { name: 'Instagram', icon: '📷', color: '#E1306C' },
                { name: 'Facebook', icon: '📘', color: '#1877F2' },
                { name: 'Twitter', icon: '🐦', color: '#1DA1F2' },
                { name: 'Messenger', icon: '✈️', color: '#0084FF' },
              ].map((app, i) => (
                <button key={i} className="share-item" onClick={() => {
                    if (app.name === 'Copy Link') {
                        navigator.clipboard?.writeText(window.location.href);
                    }
                    setActiveModal(null);
                  }}>
                  <div className="share-icon" style={{ background: app.color + '22' }}>
                    <span>{app.icon}</span>
                  </div>
                  <span className="share-label">{app.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{shortsStyles}</style>
    </div>
  );
}

// --- HELPERS ---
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

// --- STYLES ---
const shortsStyles = `
  .shorts-container { position: fixed; inset: 0; background: #000; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: white; user-select: none; }
  
  .shorts-viewport { position: absolute; inset: 0; overflow: hidden; z-index: 1; }
  .shorts-track { will-change: transform; height: 100%; }
  .shorts-slide { position: relative; width: 100%; height: 100dvh; background: #111; overflow: hidden; }
  .shorts-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
  
  .slide-gradient-top { position: absolute; top: 0; left: 0; right: 0; height: 120px; background: linear-gradient(to bottom, rgba(0,0,0,0.4), transparent); pointer-events: none; z-index: 5; }
  .slide-gradient-bottom { position: absolute; bottom: 0; left: 0; right: 0; height: 350px; background: linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 40%, transparent 100%); pointer-events: none; z-index: 5; }

  .progress-container { position: absolute; bottom: 60px; left: 0; right: 0; height: 2px; background: rgba(255,255,255,0.15); z-index: 20; }
  .progress-bar { height: 100%; background: #FE2C55; transition: width 0.1s linear; border-radius: 1px; }

  .shorts-sidebar { position: absolute; right: 10px; bottom: 140px; display: flex; flex-direction: column; align-items: center; gap: 20px; z-index: 10; }
  .sidebar-action { display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: none; color: white; cursor: pointer; transition: transform 0.15s; }
  .sidebar-action:active { transform: scale(0.85); }
  .action-icon { width: 32px; height: 32px; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.6)); transition: transform 0.2s; }
  .sidebar-action:hover .action-icon { transform: scale(1.1); }
  .action-icon.liked { color: #FE2C55; stroke: #FE2C55; animation: likePopIn 0.3s ease; }
  @keyframes likePopIn { 0% { transform: scale(1); } 50% { transform: scale(1.3); } 100% { transform: scale(1); } }
  .action-label { font-size: 11px; font-weight: 600; text-shadow: 0 1px 3px rgba(0,0,0,0.6); letter-spacing: 0.02em; }
  
  .profile-action { margin-bottom: 8px; }
  .profile-avatar-wrapper { position: relative; margin-bottom: 6px; }
  .profile-avatar { width: 46px; height: 46px; border-radius: 50%; border: 2px solid white; object-fit: cover; cursor: pointer; transition: transform 0.2s; }
  .profile-avatar:hover { transform: scale(1.05); }
  .follow-badge { position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); width: 20px; height: 20px; background: #FE2C55; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #000; color: white; cursor: pointer; transition: transform 0.2s; }
  .follow-badge:hover { transform: translateX(-50%) scale(1.15); }

  .shorts-info { position: absolute; bottom: 80px; left: 12px; right: 80px; z-index: 10; text-shadow: 0 1px 3px rgba(0,0,0,0.6); }
  .info-username { font-size: 16px; font-weight: 700; margin-bottom: 6px; cursor: pointer; letter-spacing: 0.01em; }
  .info-username:hover { text-decoration: underline; text-underline-offset: 2px; }
  .info-description { font-size: 14px; line-height: 1.4; margin-bottom: 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .info-sound { display: flex; align-items: center; gap: 8px; font-size: 13px; }
  .text-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px; }

  .mock-badge { position: absolute; top: 60px; left: 12px; display: flex; align-items: center; gap: 5px; background: rgba(255,255,255,0.1); backdrop-filter: blur(8px); padding: 4px 10px; border-radius: 20px; font-size: 10px; color: rgba(255,255,255,0.6); z-index: 20; border: 1px solid rgba(255,255,255,0.08); }

  .mute-toggle { position: absolute; top: 60px; right: 20px; width: 38px; height: 38px; border-radius: 50%; background: rgba(0,0,0,0.4); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; color: white; border: 1px solid rgba(255,255,255,0.1); cursor: pointer; z-index: 20; transition: background 0.2s, transform 0.15s; }
  .mute-toggle:hover { background: rgba(0,0,0,0.6); }
  .mute-toggle:active { transform: scale(0.9); }

  .slide-counter { position: absolute; top: 62px; left: 50%; transform: translateX(-50%); z-index: 20; font-size: 12px; color: rgba(255,255,255,0.5); background: rgba(0,0,0,0.4); backdrop-filter: blur(6px); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.08); font-variant-numeric: tabular-nums; }
  .slide-counter-current { color: rgba(255,255,255,0.9); font-weight: 700; }
  .slide-counter-sep { margin: 0 2px; opacity: 0.4; }
  .slide-counter-total { opacity: 0.5; }

  .bottom-nav { 
    position: absolute; bottom: 0; left: 0; right: 0; 
    height: 60px; 
    background: linear-gradient(to top, rgba(0,0,0,0.95) 60%, transparent); 
    display: flex; 
    justify-content: space-around; 
    align-items: center; 
    z-index: 50;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .nav-item { display: flex; flex-direction: column; align-items: center; justify-content: center; color: rgba(255,255,255,0.5); text-decoration: none; font-size: 10px; gap: 3px; width: 50px; transition: color 0.2s; }
  .nav-item:hover, .nav-item.active { color: white; }
  
  .nav-item-wrapper-upload { position: relative; bottom: 18px; }
  .nav-upload-btn { width: 48px; height: 48px; background: linear-gradient(135deg, #FE2C55 0%, #ff6b81 100%); border-radius: 14px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(254, 44, 85, 0.4); transition: transform 0.2s, box-shadow 0.2s; text-decoration: none; }
  .nav-upload-btn:hover { transform: scale(1.05); box-shadow: 0 6px 20px rgba(254, 44, 85, 0.5); }
  .nav-upload-btn:active { transform: scale(0.95); }
  .nav-upload-icon { color: white; }

  .modal-overlay { position: fixed; inset: 0; z-index: 100; }
  .modal-fade { background: rgba(0,0,0,0.6); animation: fadeIn 0.2s ease; }
  .modal-slide-up { background: transparent; display: flex; align-items: flex-end; justify-content: center; }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

  .comments-modal { width: 100%; max-width: 500px; max-height: 70vh; background: #1a1a1a; border-radius: 16px 16px 0 0; display: flex; flex-direction: column; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .comments-header { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: center; flex-shrink: 0; }
  .comments-title { font-size: 15px; font-weight: 700; }
  .close-btn { width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.1); border: none; color: white; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; }
  .close-btn:hover { background: rgba(255,255,255,0.2); }
  .comments-list { flex: 1; overflow-y: auto; padding: 12px 16px; }
  .comments-list::-webkit-scrollbar { width: 0; }
  .comment-item { display: flex; gap: 10px; margin-bottom: 16px; }
  .comment-avatar { width: 32px; height: 32px; border-radius: 50%; background: #333; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; overflow: hidden; }
  .comment-content { flex: 1; min-width: 0; }
  .comment-meta { display: flex; align-items: baseline; gap: 8px; margin-bottom: 3px; }
  .comment-username { font-weight: 600; font-size: 12px; color: #999; }
  .comment-time { font-size: 11px; color: #555; }
  .comment-content p { font-size: 13px; line-height: 1.4; color: #ddd; word-break: break-word; }
  .comment-actions-row { display: flex; gap: 16px; margin-top: 6px; }
  .comment-like-btn, .comment-reply-btn { display: flex; align-items: center; gap: 4px; background: none; border: none; color: #666; font-size: 11px; cursor: pointer; padding: 0; transition: color 0.2s; }
  .comment-like-btn:hover, .comment-reply-btn:hover { color: #aaa; }
  .comment-input-area { padding: 10px 12px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; gap: 8px; align-items: center; background: #1a1a1a; flex-shrink: 0; }
  .comment-input { flex: 1; background: rgba(255,255,255,0.08); border: none; border-radius: 20px; padding: 10px 16px; color: white; font-size: 13px; outline: none; transition: background 0.2s; }
  .comment-input::placeholder { color: #555; }
  .comment-input:focus { background: rgba(255,255,255,0.12); }
  .send-btn { width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.1); border: none; color: #555; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; flex-shrink: 0; }
  .send-btn.active { background: #FE2C55; color: white; transform: scale(1.05); }

  .share-modal { width: 90%; max-width: 380px; background: #1e1e1e; border-radius: 16px; padding: 20px; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); animation: modalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
  @keyframes modalPop { from { opacity: 0; transform: translate(-50%, -50%) scale(0.9); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
  .share-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
  .share-title { font-size: 16px; font-weight: 700; }
  .share-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 20px; }
  .share-item { display: flex; flex-direction: column; align-items: center; gap: 8px; background: none; border: none; color: white; cursor: pointer; transition: transform 0.15s; padding: 4px; }
  .share-item:hover { transform: scale(1.08); }
  .share-item:active { transform: scale(0.95); }
  .share-icon { width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22px; transition: transform 0.2s; }
  .share-label { font-size: 11px; color: #999; }
`;
