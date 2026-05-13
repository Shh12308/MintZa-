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
  const [activeModal, setActiveModal] = useState(null); // 'comments', 'share', 'sound'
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
        setVideos(res.data.videos || res.data);
      }
    } catch (err) {
      console.error("Failed to fetch videos from API:", err);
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
    if(userId) navigate(`/viewprofile/${userId}`);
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

    try { 
      await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); 
    } catch (err) { console.error("Like error:", err); }
  };

  // --- FETCH COMMENTS ---
  const fetchComments = async () => {
    if (!currentVideo) return;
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
      setComments([]); // Ensure empty array on failure
    }
  };

  // Fetch comments when modal opens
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
    try {
      await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() });
    } catch (err) { console.error("Post comment error:", err); }
  };

  // --- RENDER HELPERS ---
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
        <p className="text-gray-400">It looks like there are no videos available right now or the API is down.</p>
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
                    <button className="follow-badge" onClick={(e) => { e.stopPropagation(); goToProfile(video.user_id); }}>
                      <UserPlus size={12} />
                    </button>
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

              <button className="mute-toggle" onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}>
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
            </div>
          ))}
        </div>
      </div>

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
              {/* FIXED: Used currentVideo instead of video */}
              <span className="comments-title">{formatCount(currentVideo?.comments_count || 0)} comments</span>
              <button className="close-btn" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="comments-list">
              {comments.length > 0 ? comments.map(c => (
                <div key={c.id} className="comment-item">
                  <div className="comment-avatar">{c.username?.[0]}</div>
                  <div className="comment-content">
                    <span className="comment-username">@{c.username}</span>
                    <p>{c.text}</p>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-40 text-gray-500 text-sm">
                  <p>No comments yet.</p>
                  <p>Be the first to share your thoughts!</p>
                </div>
              )}
            </div>
            <div className="comment-input-area">
              <input 
                value={commentText} 
                onChange={e => setCommentText(e.target.value)} 
                placeholder="Add comment..." 
                className="comment-input" 
              />
              <button 
                className={`send-btn ${commentText ? 'active' : ''}`} 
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
              {['Copy Link', 'WhatsApp', 'Instagram', 'Facebook', 'Twitter', 'Messenger'].map((app, i) => (
                <button key={i} className="share-item" onClick={() => {
                    if (app === 'Copy Link') {
                        navigator.clipboard.writeText(window.location.href);
                        alert('Link copied!');
                    }
                    setActiveModal(null);
                  }}>
                  <div className="share-icon">{app[0]}</div>
                  <span className="share-label">{app}</span>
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

// --- STYLES ---
const shortsStyles = `
  .shorts-container { position: fixed; inset: 0; background: #000; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: white; user-select: none; }
  
  .shorts-viewport { position: absolute; inset: 0; overflow: hidden; z-index: 1; }
  .shorts-track { will-change: transform; height: 100%; }
  .shorts-slide { position: relative; width: 100%; height: 100dvh; background: #111; overflow: hidden; }
  .shorts-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
  
  .progress-container { position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background: rgba(255,255,255,0.2); z-index: 20; }
  .progress-bar { height: 100%; background: #FE2C55; transition: width 0.1s linear; }

  .shorts-sidebar { position: absolute; right: 10px; bottom: 100px; display: flex; flex-direction: column; align-items: center; gap: 24px; z-index: 10; }
  .sidebar-action { display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: none; color: white; cursor: pointer; transition: transform 0.1s; }
  .sidebar-action:active { transform: scale(0.9); }
  .action-icon { width: 34px; height: 34px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5)); }
  .action-icon.liked { color: #FE2C55; stroke: #FE2C55; }
  .action-label { font-size: 12px; font-weight: 600; text-shadow: 0 1px 2px rgba(0,0,0,0.5); }
  
  .profile-action { margin-bottom: 10px; }
  .profile-avatar-wrapper { position: relative; margin-bottom: 4px; }
  .profile-avatar { width: 48px; height: 48px; border-radius: 50%; border: 2px solid white; object-fit: cover; }
  .follow-badge { position: absolute; bottom: -8px; left: 50%; transform: translateX(-50%); width: 20px; height: 20px; background: #FE2C55; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #000; color: white; }

  .shorts-info { position: absolute; bottom: 80px; left: 12px; right: 80px; z-index: 10; text-shadow: 0 1px 2px rgba(0,0,0,0.5); }
  .info-username { font-size: 17px; font-weight: 700; margin-bottom: 6px; cursor: pointer; }
  .info-description { font-size: 15px; line-height: 1.3; margin-bottom: 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .info-sound { display: flex; align-items: center; gap: 8px; font-size: 14px; }
  .text-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px; }

  .mute-toggle { position: absolute; top: 60px; right: 20px; width: 40px; height: 40px; border-radius: 50%; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; color: white; border: none; cursor: pointer; z-index: 20; }

  .bottom-nav { 
    position: absolute; bottom: 0; left: 0; right: 0; 
    height: 60px; 
    background: linear-gradient(to top, rgba(0,0,0,0.9), transparent); 
    display: flex; 
    justify-content: space-around; 
    align-items: center; 
    z-index: 50;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .nav-item { display: flex; flex-direction: column; align-items: center; justify-content: center; color: rgba(255,255,255,0.6); text-decoration: none; font-size: 10px; gap: 4px; width: 50px; }
  .nav-item:hover, .nav-item.active { color: white; }
  
  .nav-item-wrapper-upload { position: relative; bottom: 20px; }
  .nav-upload-btn { width: 50px; height: 50px; background: linear-gradient(45deg, #FE2C55, #ff6b81); border-radius: 12px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(254, 44, 85, 0.4); transition: transform 0.2s; text-decoration: none; }
  .nav-upload-btn:active { transform: scale(0.95); }
  .nav-upload-icon { color: white; }

  .modal-overlay { position: fixed; inset: 0; z-index: 100; }
  .modal-fade { background: rgba(0,0,0,0.6); animation: fadeIn 0.2s ease; }
  .modal-slide-up { background: transparent; display: flex; align-items: flex-end; justify-content: center; }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

  .comments-modal { width: 100%; max-width: 500px; max-height: 70vh; background: #1a1a1a; border-radius: 16px 16px 0 0; display: flex; flex-direction: column; animation: slideUp 0.3s ease; }
  @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
  .comments-header { padding: 16px; border-bottom: 1px solid #333; display: flex; justify-content: space-between; align-items: center; }
  .comments-list { flex: 1; overflow-y: auto; padding: 16px; }
  .comment-item { display: flex; gap: 12px; margin-bottom: 16px; }
  .comment-avatar { width: 32px; height: 32px; border-radius: 50%; background: #333; display: flex; align-items: center; justify-content: center; font-size: 12px; flex-shrink: 0; }
  .comment-username { font-weight: 600; font-size: 13px; color: #aaa; }
  .comment-content p { font-size: 14px; margin-top: 4px; }
  .comment-input-area { padding: 12px 16px; border-top: 1px solid #333; display: flex; gap: 8px; background: #1a1a1a; }
  .comment-input { flex: 1; background: #333; border: none; border-radius: 20px; padding: 10px 16px; color: white; font-size: 14px; outline: none; }
  .send-btn { width: 36px; height: 36px; border-radius: 50%; background: #444; border: none; color: #888; display: flex; align-items: center; justify-content: center; cursor: pointer; }
  .send-btn.active { background: #FE2C55; color: white; }

  .share-modal { width: 90%; max-width: 400px; background: #222; border-radius: 12px; padding: 20px; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
  .share-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 16px; }
  .share-item { display: flex; flex-direction: column; align-items: center; gap: 8px; background: none; border: none; color: white; cursor: pointer; }
  .share-icon { width: 48px; height: 48px; background: #333; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; }
  .share-label { font-size: 11px; color: #aaa; }
`;
