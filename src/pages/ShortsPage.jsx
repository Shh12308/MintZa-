import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Video, Music, X, Send, 
  Smile, UserPlus, Play, Pause, Volume2, VolumeX, 
  MoreVertical, ChevronLeft, Loader2
} from "lucide-react";

// --- CONFIGURATION ---
const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

// --- AUTH HELPER ---
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// --- MAIN COMPONENT ---
export default function ShortsPage() {
  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // UI States
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [viewingProfile, setViewingProfile] = useState(null);

  // Comment States
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showGifPicker, setShowGifPicker] = useState(false);

  // Double Tap & Animation States
  const [showHeart, setShowHeart] = useState(false);
  const [heartPosition, setHeartPosition] = useState({ x: 0, y: 0 });
  
  // Swipe States
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState(null);

  // Refs
  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const lastTapRef = useRef(0);
  const lastVideoIndexRef = useRef(0);

  // --- DATA FETCHING ---
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { 
        headers: getAuthHeaders() 
      });
      
      if (res.data && res.data.videos) {
        setVideos(res.data.videos);
      }
    } catch (err) {
      console.error("Failed to fetch videos", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchComments = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${videoId}/comments`, {
        headers: getAuthHeaders(),
        params: { limit: 20, sort: 'newest' }
      });
      
      if (res.data && res.data.comments) {
        setComments(res.data.comments);
      }
    } catch (err) {
      console.error("Failed to fetch comments", err);
    }
  };

  const fetchUserProfile = async (userId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/users/${userId}`, {
        headers: getAuthHeaders()
      }).catch(() => ({ data: null }));

      if (res.data) {
        setViewingProfile(res.data);
      } else {
        const videoUser = videos.find(v => v.user_id === userId);
        if (videoUser) {
          setViewingProfile({
            id: videoUser.user_id,
            username: videoUser.username,
            profile_url: videoUser.profile_url
          });
        }
      }
    } catch (err) {
      console.error("Error fetching profile", err);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // --- VIDEO PLAYBACK MANAGEMENT ---
  const playVideoAtIndex = useCallback((index) => {
    // Pause all videos
    videoRefs.current.forEach((video, i) => {
      if (video) {
        if (i !== index) {
          video.pause();
          video.currentTime = 0;
        }
      }
    });
    
    // Play target video
    const targetVideo = videoRefs.current[index];
    if (targetVideo) {
      targetVideo.play().catch(() => {});
      setIsPaused(false);
    }
  }, []);

  // Play current video when index changes
  useEffect(() => {
    if (videos.length > 0 && !loading) {
      playVideoAtIndex(currentIndex);
    }
  }, [currentIndex, videos, loading, playVideoAtIndex]);

  // --- SWIPE LOGIC ---
  const handleTouchStart = useCallback((e) => {
    if (activeModal || isAnimating) return;
    
    const touch = e.touches[0];
    touchStartRef.current = {
      y: touch.clientY,
      time: Date.now()
    };
    touchCurrentRef.current = {
      y: touch.clientY
    };
    setSwipeDirection(null);
  }, [activeModal, isAnimating]);

  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    
    const touch = e.touches[0];
    const startY = touchStartRef.current.y;
    const currentY = touch.clientY;
    const diff = currentY - startY;
    
    touchCurrentRef.current = {
      y: currentY
    };

    // Determine direction
    if (Math.abs(diff) > 10) {
      setSwipeDirection(diff > 0 ? 'down' : 'up');
    }

    // Apply resistance at boundaries
    let adjustedDiff = diff;
    if (currentIndex === 0 && diff > 0) {
      adjustedDiff = diff * 0.3; // Rubber band effect at top
    } else if (currentIndex === videos.length - 1 && diff < 0) {
      adjustedDiff = diff * 0.3; // Rubber band effect at bottom
    }

    setTranslateY(adjustedDiff);
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    
    const startY = touchStartRef.current.y;
    const endY = touchCurrentRef.current?.y || startY;
    const diff = endY - startY;
    const timeDiff = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(diff) / timeDiff;

    // Thresholds for swipe detection
    const distanceThreshold = window.innerHeight * 0.15;
    const velocityThreshold = 0.5;

    const shouldSwipe = Math.abs(diff) > distanceThreshold || velocity > velocityThreshold;
    
    if (shouldSwipe) {
      if (diff < 0 && currentIndex < videos.length - 1) {
        // Swipe up - next video
        animateToSlide(currentIndex + 1);
      } else if (diff > 0 && currentIndex > 0) {
        // Swipe down - previous video
        animateToSlide(currentIndex - 1);
      } else {
        // Snap back to current
        snapBack();
      }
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
      setCurrentIndex(newIndex);
      setTranslateY(0);
      setIsAnimating(false);
      setSwipeDirection(null);
    }, 200);
  }, [currentIndex]);

  const snapBack = useCallback(() => {
    setIsAnimating(true);
    setTranslateY(0);
    setTimeout(() => {
      setIsAnimating(false);
      setSwipeDirection(null);
    }, 200);
  }, []);

  // --- MOUSE WHEEL SUPPORT ---
  const wheelTimerRef = useRef(null);
  
  const handleWheel = useCallback((e) => {
    if (activeModal || isAnimating) return;
    e.preventDefault();
    
    if (wheelTimerRef.current) return;
    
    const threshold = 50;
    
    if (Math.abs(e.deltaY) > threshold) {
      wheelTimerRef.current = setTimeout(() => {
        wheelTimerRef.current = null;
        
        if (e.deltaY > 0 && currentIndex < videos.length - 1) {
          animateToSlide(currentIndex + 1);
        } else if (e.deltaY < 0 && currentIndex > 0) {
          animateToSlide(currentIndex - 1);
        }
      }, 100);
    }
  }, [currentIndex, videos.length, activeModal, isAnimating, animateToSlide]);

  // Add wheel event with passive: false
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [handleWheel]);

  // --- KEYBOARD NAVIGATION ---
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeModal) return;
      
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        if (currentIndex < videos.length - 1) {
          animateToSlide(currentIndex + 1);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        if (currentIndex > 0) {
          animateToSlide(currentIndex - 1);
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'm') {
        setIsMuted(prev => !prev);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, videos.length, activeModal, animateToSlide]);

  // --- DOUBLE TAP TO LIKE ---
  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    
    const now = Date.now();
    const timeSinceLastTap = now - lastTapRef.current;
    
    if (timeSinceLastTap < 300) {
      // Double tap detected
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      setHeartPosition({ x, y });
      setShowHeart(true);
      handleLike(null, video);
      
      setTimeout(() => {
        setShowHeart(false);
      }, 800);
      
      lastTapRef.current = 0;
    } else {
      // Single tap - toggle play/pause after delay (to check for double tap)
      lastTapRef.current = now;
      
      setTimeout(() => {
        if (lastTapRef.current !== 0 && Date.now() - lastTapRef.current >= 280) {
          togglePlayPause();
        }
      }, 300);
    }
  }, []);

  // --- INTERACTION HANDLERS ---
  const togglePlayPause = useCallback(() => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    if (video.paused) {
      video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  }, [currentIndex]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const isLiked = video.userReaction === 'like';
    const reaction = isLiked ? 'none' : 'like';

    try {
      setVideos(prev => prev.map(v => 
        v.id === video.id 
          ? { 
              ...v, 
              likes: isLiked ? v.likes - 1 : v.likes + 1,
              userReaction: isLiked ? null : 'like'
            } 
          : v
      ));

      await axios.post(
        `${API_BASE}/api/videos/${video.id}/react`,
        { reaction },
        { headers: getAuthHeaders() }
      );
    } catch (err) {
      console.error("Like failed", err);
    }
  };

  const postComment = async () => {
    if (!commentText.trim()) return;
    
    try {
      const payload = {
        content: commentText,
        ...(replyingTo && { parentId: replyingTo.id })
      };

      await axios.post(
        `${API_BASE}/api/videos/${selectedVideoId}/comments`,
        payload,
        { headers: getAuthHeaders() }
      );

      await fetchComments(selectedVideoId);
      setCommentText("");
      setReplyingTo(null);
      setShowGifPicker(false);
    } catch (err) {
      console.error("Post comment failed", err);
    }
  };

  const openComments = async (id) => {
    setSelectedVideoId(id);
    setActiveModal('comments');
    await fetchComments(id);
  };

  const openProfile = async (userId) => {
    await fetchUserProfile(userId);
    setActiveModal('profile');
  };

  // --- RENDER HELPERS ---
  const currentVideo = videos.find(v => v.id === selectedVideoId) || videos[currentIndex];

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <Loader2 className="animate-spin w-10 h-10 text-pink-500" />
      </div>
    );
  }

  return (
    <div className="shorts-container">
      {/* --- VIDEO FEED --- */}
      <div 
        ref={containerRef}
        className="shorts-viewport"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div 
          className="shorts-track"
          style={{ 
            transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`,
            transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none'
          }}
        >
          {videos.map((video, idx) => (
            <div 
              key={video.id}
              className="shorts-slide"
            >
              {/* Video Element */}
              <video
                ref={(el) => (videoRefs.current[idx] = el)}
                src={video.video_url}
                loop
                playsInline
                muted={isMuted}
                preload={Math.abs(idx - currentIndex) <= 1 ? "auto" : "metadata"}
                className="shorts-video"
                onClick={(e) => handleVideoTap(e, video)}
              />

              {/* Double Tap Heart Animation */}
              {showHeart && idx === currentIndex && (
                <div 
                  className="heart-animation"
                  style={{ 
                    left: heartPosition.x, 
                    top: heartPosition.y 
                  }}
                >
                  <Heart size={80} fill="white" className="text-white" />
                </div>
              )}

              {/* Play/Pause Indicator */}
              {isPaused && idx === currentIndex && (
                <div className="play-indicator">
                  <Play size={64} fill="white" className="text-white drop-shadow-2xl" />
                </div>
              )}

              {/* Progress Bar */}
              {idx === currentIndex && (
                <div className="progress-container">
                  <div 
                    className="progress-bar"
                    style={{ 
                      width: `${((videoRefs.current[idx]?.currentTime || 0) / (videoRefs.current[idx]?.duration || 1)) * 100}%` 
                    }}
                  />
                </div>
              )}

              {/* Swipe Direction Indicator */}
              {swipeDirection && idx === currentIndex && Math.abs(translateY) > 50 && (
                <div className={`swipe-indicator ${swipeDirection}`}>
                  {swipeDirection === 'up' ? '↓' : '↑'}
                </div>
              )}

              {/* Sidebar Actions */}
              <div className="shorts-sidebar">
                {/* Profile */}
                <div className="sidebar-action profile-action">
                  <div className="profile-avatar-wrapper">
                    <img 
                      src={video.profile_url || "https://via.placeholder.com/150"} 
                      className="profile-avatar"
                      onClick={() => openProfile(video.user_id)}
                    />
                    <button className="follow-badge" onClick={(e) => { e.stopPropagation(); }}>
                      <UserPlus size={12} />
                    </button>
                  </div>
                </div>

                {/* Like */}
                <button 
                  className="sidebar-action"
                  onClick={(e) => handleLike(e, video)}
                >
                  <Heart 
                    className={`action-icon ${video.userReaction === 'like' ? 'liked' : ''}`}
                    fill={video.userReaction === 'like' ? 'currentColor' : 'none'}
                  />
                  <span className="action-label">{formatCount(video.likes)}</span>
                </button>

                {/* Comments */}
                <button 
                  className="sidebar-action"
                  onClick={() => openComments(video.id)}
                >
                  <MessageCircle className="action-icon" />
                  <span className="action-label">{formatCount(video.comments_count)}</span>
                </button>

                {/* Share */}
                <button className="sidebar-action">
                  <Share2 
                    className="action-icon" 
                    onClick={() => { setSelectedVideoId(video.id); setActiveModal('share'); }}
                  />
                  <span className="action-label">{formatCount(video.shares)}</span>
                </button>

                {/* Sound */}
                <button 
                  className="sidebar-action sound-action"
                  onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}
                >
                  <div className="sound-disc">
                    <img 
                      src={video.profile_url || "https://via.placeholder.com/150"} 
                      className="sound-disc-img"
                    />
                    <Music size={16} className="sound-disc-icon" />
                  </div>
                </button>
              </div>

              {/* Bottom Info */}
              <div className="shorts-info">
                <h3 
                  className="info-username"
                  onClick={() => openProfile(video.user_id)}
                >
                  @{video.username}
                </h3>
                <p className="info-description">{video.description}</p>
                <div className="info-sound" onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}>
                  <Music size={14} />
                  <div className="sound-marquee">
                    <span>{`Original Sound - ${video.username}`}</span>
                  </div>
                </div>
              </div>

              {/* Mute Toggle */}
              <button 
                className="mute-toggle"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>

              {/* Video Counter */}
              <div className="video-counter">
                {currentIndex + 1} / {videos.length}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* COMMENTS MODAL */}
      {activeModal === 'comments' && (
        <div className="modal-overlay modal-slide-up" onClick={() => setActiveModal(null)}>
          <div className="comments-modal" onClick={e => e.stopPropagation()}>
            <div className="comments-header">
              <span className="comments-title">{currentVideo?.comments_count} comments</span>
              <button className="close-btn" onClick={() => setActiveModal(null)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="comments-list">
              {comments.length === 0 && (
                <div className="empty-comments">
                  <MessageCircle size={40} className="text-gray-600 mb-3" />
                  <p>No comments yet</p>
                  <p className="text-sm text-gray-500">Be the first to comment!</p>
                </div>
              )}
              {comments.map(comment => (
                <div key={comment.id} className="comment-item">
                  <img src={comment.profile_url || "https://via.placeholder.com/50"} className="comment-avatar" />
                  <div className="comment-content">
                    <span className="comment-username">@{comment.username}</span>
                    <p className="comment-text">{comment.content}</p>
                    <div className="comment-actions">
                      <span className="comment-time">{formatTimeAgo(comment.created_at)}</span>
                      <button className="comment-like-btn">❤️ {comment.likes || 0}</button>
                      <button className="comment-reply-btn" onClick={() => setReplyingTo({ id: comment.id, user: comment.username })}>
                        Reply
                      </button>
                    </div>

                    {comment.replies && comment.replies.length > 0 && (
                      <div className="comment-replies">
                        {comment.replies.map(reply => (
                          <div key={reply.id} className="reply-item">
                            <div className="reply-avatar" />
                            <div>
                              <span className="reply-username">@{reply.username}</span>
                              <p className="reply-text">{reply.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="comment-input-area">
              {replyingTo && (
                <div className="reply-indicator">
                  <span>Replying to @{replyingTo.user}</span>
                  <button onClick={() => setReplyingTo(null)}>
                    <X size={14} />
                  </button>
                </div>
              )}
              <div className="comment-input-wrapper">
                <button 
                  className="emoji-btn"
                  onClick={() => setShowGifPicker(!showGifPicker)}
                >
                  <Smile size={20} />
                </button>
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={replyingTo ? `Reply to @${replyingTo.user}...` : "Add comment..."}
                  className="comment-input"
                  onKeyDown={(e) => { if (e.key === "Enter") postComment(); }}
                  autoFocus
                />
                <button 
                  onClick={postComment} 
                  className={`send-btn ${commentText.trim() ? 'active' : ''}`}
                  disabled={!commentText.trim()}
                >
                  <Send size={18} />
                </button>
              </div>
              
              {showGifPicker && (
                <div className="emoji-picker">
                  {['😀', '😂', '😍', '🔥', '👀', '💀', '❤️', '👍', '🎉', '😭', '🤣', '✨'].map((emoji, i) => (
                    <button 
                      key={i} 
                      className="emoji-item"
                      onClick={() => { setCommentText(prev => prev + emoji); setShowGifPicker(false); }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SOUND MODAL */}
      {activeModal === 'sound' && (
        <div className="modal-overlay modal-fade" onClick={() => setActiveModal(null)}>
          <div className="sound-modal" onClick={e => e.stopPropagation()}>
            <div className="sound-header">
              <button className="back-btn" onClick={() => setActiveModal(null)}>
                <ChevronLeft size={24} />
              </button>
              <div className="sound-title-wrapper">
                <div className="sound-title-disc">
                  <Music size={16} />
                </div>
                <span className="sound-title-text">Original Sound - {currentVideo?.username}</span>
              </div>
            </div>
            <div className="sound-content">
              <h3 className="sound-section-title">Trending</h3>
              <SoundGridFetcher API_URL={API_BASE} onSelect={() => {}} />
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {activeModal === 'share' && (
        <div className="modal-overlay modal-slide-up" onClick={() => setActiveModal(null)}>
          <div className="share-modal" onClick={e => e.stopPropagation()}>
            <div className="share-header">
              <h3 className="share-title">Share to</h3>
              <button className="close-btn" onClick={() => setActiveModal(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="share-grid">
              {[
                { name: 'WhatsApp', icon: '💬', color: '#25D366' },
                { name: 'Instagram', icon: '📸', color: '#E1306C' },
                { name: 'Facebook', icon: '👤', color: '#1877F2' },
                { name: 'Twitter', icon: '🐦', color: '#1DA1F2' },
                { name: 'Telegram', icon: '✈️', color: '#0088cc' },
                { name: 'Copy Link', icon: '🔗', color: '#666' },
              ].map((app, i) => (
                <button 
                  key={i} 
                  className="share-item"
                  onClick={() => {
                    if (app.name === 'Copy Link') {
                      navigator.clipboard?.writeText(window.location.href);
                    }
                    setActiveModal(null);
                  }}
                >
                  <div className="share-icon" style={{ backgroundColor: app.color }}>
                    <span>{app.icon}</span>
                  </div>
                  <span className="share-label">{app.name}</span>
                </button>
              ))}
            </div>
            <button className="share-cancel" onClick={() => setActiveModal(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* PROFILE MODAL */}
      {activeModal === 'profile' && viewingProfile && (
        <div className="profile-modal">
          <div className="profile-header">
            <button className="back-btn" onClick={() => setActiveModal(null)}>
              <ChevronLeft size={24} />
            </button>
            <span className="profile-header-name">@{viewingProfile.username}</span>
            <MoreVertical size={20} />
          </div>
          
          <div className="profile-info">
            <img 
              src={viewingProfile.profile_url || "https://via.placeholder.com/150"} 
              className="profile-main-avatar" 
            />
            <h2 className="profile-name">@{viewingProfile.username}</h2>
            <div className="profile-stats">
              <div className="stat-item">
                <span className="stat-value">102</span>
                <span className="stat-label">Following</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">5.2M</span>
                <span className="stat-label">Followers</span>
              </div>
              <div className="stat-item">
                <span className="stat-value">120</span>
                <span className="stat-label">Likes</span>
              </div>
            </div>
            <div className="profile-actions">
              <button className="follow-btn">Follow</button>
              <button className="message-btn">Message</button>
            </div>
          </div>

          <div className="profile-tabs">
            <button className="profile-tab active">
              <div className="tab-grid-icon" />
            </button>
            <button className="profile-tab">
              <Heart size={20} />
            </button>
          </div>

          <div className="profile-videos-grid">
            {videos.filter(v => v.username === viewingProfile.username).map((v, i) => (
              <div key={i} className="profile-video-item">
                <video src={v.video_url} className="profile-video-thumb" muted />
                <div className="profile-video-views">
                  <Play size={12} /> {formatCount(v.likes)}
                </div>
              </div>
            ))}
            {videos.filter(v => v.username === viewingProfile.username).length === 0 && (
              <div className="profile-empty">
                <Video size={40} className="text-gray-600 mb-3" />
                <p>No videos yet</p>
              </div>
            )}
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

const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(dateString).toLocaleDateString();
};

// --- SOUND FETCHER ---
function SoundGridFetcher({ API_URL, onSelect }) {
  const [music, setMusic] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/api/music/trending`, { headers: getAuthHeaders() })
      .then(res => setMusic(res.data.music || []))
      .catch(err => console.error(err));
  }, [API_URL]);

  return (
    <div className="sound-grid">
      {music.map(track => (
        <div key={track.id} className="sound-grid-item" onClick={() => onSelect(track)}>
          <img src={track.cover_url || "https://via.placeholder.com/150x266"} className="sound-grid-img" />
          <div className="sound-grid-info">
            <span className="sound-grid-title">{track.title}</span>
            <span className="sound-grid-artist">{track.artist}</span>
          </div>
        </div>
      ))}
      {music.length === 0 && (
        <div className="sound-empty">No trending sounds</div>
      )}
    </div>
  );
}

// --- STYLES ---
const shortsStyles = `
  /* Base Container */
  .shorts-container {
    position: fixed;
    inset: 0;
    background: #000;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: white;
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
  }

  /* Viewport - captures all touch events */
  .shorts-viewport {
    position: absolute;
    inset: 0;
    overflow: hidden;
    z-index: 1;
  }

  /* Track - moves up/down */
  .shorts-track {
    will-change: transform;
  }

  /* Individual Slide */
  .shorts-slide {
    position: relative;
    width: 100%;
    height: 100dvh;
    background: #111;
    overflow: hidden;
  }

  /* Video */
  .shorts-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* Heart Animation */
  .heart-animation {
    position: absolute;
    transform: translate(-50%, -50%) scale(0);
    animation: heartBurst 0.8s ease-out forwards;
    pointer-events: none;
    z-index: 50;
    filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5));
  }

  @keyframes heartBurst {
    0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
    15% { transform: translate(-50%, -50%) scale(1.3); opacity: 1; }
    30% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    80% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    100% { transform: translate(-50%, -50%) scale(1.2); opacity: 0; }
  }

  /* Play Indicator */
  .play-indicator {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 30;
  }

  .play-indicator svg {
    animation: playPulse 0.3s ease-out;
    filter: drop-shadow(0 4px 12px rgba(0,0,0,0.6));
  }

  @keyframes playPulse {
    0% { transform: scale(0.5); opacity: 0; }
    50% { transform: scale(1.1); opacity: 1; }
    100% { transform: scale(1); opacity: 0.8; }
  }

  /* Progress Bar */
  .progress-container {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: rgba(255,255,255,0.2);
    z-index: 40;
  }

  .progress-bar {
    height: 100%;
    background: white;
    transition: width 0.1s linear;
  }

  /* Swipe Indicator */
  .swipe-indicator {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    font-size: 24px;
    opacity: 0.3;
    pointer-events: none;
    z-index: 30;
  }

  .swipe-indicator.up {
    bottom: 100px;
    animation: swipeHintUp 0.5s ease-in-out infinite alternate;
  }

  .swipe-indicator.down {
    top: 100px;
    animation: swipeHintDown 0.5s ease-in-out infinite alternate;
  }

  @keyframes swipeHintUp {
    from { transform: translateX(-50%) translateY(0); }
    to { transform: translateX(-50%) translateY(-10px); }
  }

  @keyframes swipeHintDown {
    from { transform: translateX(-50%) translateY(0); }
    to { transform: translateX(-50%) translateY(10px); }
  }

  /* Sidebar Actions */
  .shorts-sidebar {
    position: absolute;
    right: 12px;
    bottom: 160px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
    z-index: 20;
  }

  .sidebar-action {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    transition: transform 0.15s ease;
  }

  .sidebar-action:active {
    transform: scale(0.9);
  }

  .action-icon {
    width: 32px;
    height: 32px;
    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
    transition: all 0.2s ease;
  }

  .action-icon.liked {
    color: #FE2C55;
    animation: likeScale 0.3s ease;
  }

  @keyframes likeScale {
    0% { transform: scale(1); }
    50% { transform: scale(1.3); }
    100% { transform: scale(1); }
  }

  .action-label {
    font-size: 11px;
    font-weight: 600;
    text-shadow: 0 1px 3px rgba(0,0,0,0.8);
  }

  /* Profile Avatar */
  .profile-action {
    margin-bottom: 8px;
  }

  .profile-avatar-wrapper {
    position: relative;
  }

  .profile-avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 2px solid white;
    object-fit: cover;
    cursor: pointer;
  }

  .follow-badge {
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #FE2C55;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    border: 2px solid #000;
    cursor: pointer;
  }

  /* Sound Disc */
  .sound-action {
    margin-top: 4px;
  }

  .sound-disc {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #333;
    overflow: hidden;
    position: relative;
    animation: spin 3s linear infinite;
    border: 8px solid #1a1a1a;
  }

  .sound-disc-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .sound-disc-icon {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: white;
    z-index: 2;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  /* Bottom Info */
  .shorts-info {
    position: absolute;
    bottom: 80px;
    left: 12px;
    right: 72px;
    z-index: 20;
  }

  .info-username {
    font-size: 16px;
    font-weight: 700;
    margin-bottom: 6px;
    cursor: pointer;
    text-shadow: 0 1px 4px rgba(0,0,0,0.8);
  }

  .info-username:hover {
    text-decoration: underline;
  }

  .info-description {
    font-size: 13px;
    line-height: 1.4;
    margin-bottom: 10px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-shadow: 0 1px 3px rgba(0,0,0,0.8);
  }

  .info-sound {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    cursor: pointer;
    text-shadow: 0 1px 3px rgba(0,0,0,0.8);
  }

  .sound-marquee {
    overflow: hidden;
    max-width: 200px;
  }

  .sound-marquee span {
    display: inline-block;
    white-space: nowrap;
    animation: marquee 6s linear infinite;
  }

  @keyframes marquee {
    0% { transform: translateX(100%); }
    100% { transform: translateX(-100%); }
  }

  /* Mute Toggle */
  .mute-toggle {
    position: absolute;
    top: 50px;
    right: 12px;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(0,0,0,0.4);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    border: none;
    cursor: pointer;
    z-index: 20;
    transition: background 0.2s;
  }

  .mute-toggle:active {
    background: rgba(0,0,0,0.6);
  }

  /* Video Counter */
  .video-counter {
    position: absolute;
    top: 50px;
    left: 12px;
    font-size: 12px;
    background: rgba(0,0,0,0.5);
    padding: 4px 10px;
    border-radius: 12px;
    backdrop-filter: blur(8px);
    z-index: 20;
  }

  /* ========= MODALS ========= */
  .modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 100;
  }

  .modal-fade {
    background: rgba(0,0,0,0.9);
    animation: fadeIn 0.2s ease;
  }

  .modal-slide-up {
    background: rgba(0,0,0,0.6);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    animation: fadeIn 0.2s ease;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  /* Comments Modal */
  .comments-modal {
    width: 100%;
    max-width: 500px;
    max-height: 75vh;
    background: #1f1f1f;
    border-radius: 16px 16px 0 0;
    display: flex;
    flex-direction: column;
    animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes slideUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }

  .comments-header {
    padding: 16px;
    border-bottom: 1px solid #333;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .comments-title {
    font-weight: 700;
    font-size: 15px;
  }

  .close-btn {
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    padding: 4px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .close-btn:hover {
    background: rgba(255,255,255,0.1);
  }

  .comments-list {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .comments-list::-webkit-scrollbar {
    width: 4px;
  }

  .comments-list::-webkit-scrollbar-thumb {
    background: #444;
    border-radius: 2px;
  }

  .empty-comments {
    text-align: center;
    padding: 40px 20px;
    color: #888;
  }

  .comment-item {
    display: flex;
    gap: 12px;
  }

  .comment-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    background: #444;
  }

  .comment-content {
    flex: 1;
  }

  .comment-username {
    font-size: 13px;
    font-weight: 600;
    color: #aaa;
    margin-right: 8px;
  }

  .comment-text {
    font-size: 14px;
    margin-top: 4px;
    line-height: 1.4;
  }

  .comment-actions {
    display: flex;
    gap: 16px;
    margin-top: 8px;
    font-size: 12px;
    color: #888;
  }

  .comment-like-btn,
  .comment-reply-btn {
    background: none;
    border: none;
    color: #888;
    cursor: pointer;
    font-size: 12px;
    padding: 0;
  }

  .comment-like-btn:hover,
  .comment-reply-btn:hover {
    color: white;
  }

  .comment-time {
    color: #666;
  }

  .comment-replies {
    margin-top: 12px;
    margin-left: 8px;
    padding-left: 12px;
    border-left: 2px solid #333;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .reply-item {
    display: flex;
    gap: 8px;
  }

  .reply-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #555;
    flex-shrink: 0;
  }

  .reply-username {
    font-size: 12px;
    font-weight: 600;
    color: #888;
    margin-right: 6px;
  }

  .reply-text {
    font-size: 13px;
    color: #ddd;
  }

  /* Comment Input */
  .comment-input-area {
    border-top: 1px solid #333;
    position: relative;
  }

  .reply-indicator {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    background: #333;
    font-size: 12px;
    color: #aaa;
  }

  .reply-indicator button {
    background: none;
    border: none;
    color: #888;
    cursor: pointer;
  }

  .comment-input-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
  }

  .emoji-btn {
    background: none;
    border: none;
    color: #888;
    cursor: pointer;
    padding: 4px;
    flex-shrink: 0;
  }

  .comment-input {
    flex: 1;
    background: #333;
    border: none;
    border-radius: 20px;
    padding: 10px 16px;
    color: white;
    font-size: 14px;
    outline: none;
  }

  .comment-input::placeholder {
    color: #666;
  }

  .send-btn {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #444;
    border: none;
    color: #888;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: all 0.2s;
  }

  .send-btn.active {
    background: #FE2C55;
    color: white;
  }

  .emoji-picker {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
    padding: 12px 16px;
    background: #1f1f1f;
    border-top: 1px solid #333;
  }

  .emoji-item {
    aspect-ratio: 1;
    font-size: 24px;
    background: #333;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.1s;
  }

  .emoji-item:active {
    transform: scale(0.9);
  }

  /* Sound Modal */
  .sound-modal {
    position: absolute;
    inset: 0;
    background: #000;
    display: flex;
    flex-direction: column;
    animation: slideFromRight 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  @keyframes slideFromRight {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }

  .sound-header {
    padding: 16px;
    border-bottom: 1px solid #222;
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .back-btn {
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .back-btn:hover {
    background: rgba(255,255,255,0.1);
  }

  .sound-title-wrapper {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .sound-title-disc {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: #333;
    border: 6px solid #1a1a1a;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: spin 3s linear infinite;
  }

  .sound-title-text {
    font-weight: 600;
    font-size: 15px;
  }

  .sound-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .sound-section-title {
    font-size: 14px;
    color: #888;
    margin-bottom: 16px;
    font-weight: 600;
  }

  .sound-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .sound-grid-item {
    position: relative;
    aspect-ratio: 9/16;
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
    background: #222;
  }

  .sound-grid-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.8;
    transition: opacity 0.2s;
  }

  .sound-grid-item:hover .sound-grid-img {
    opacity: 1;
  }

  .sound-grid-info {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 8px;
    background: linear-gradient(transparent, rgba(0,0,0,0.8));
  }

  .sound-grid-title {
    font-size: 12px;
    font-weight: 600;
    display: block;
  }

  .sound-grid-artist {
    font-size: 11px;
    color: #aaa;
  }

  .sound-empty {
    grid-column: 1 / -1;
    text-align: center;
    padding: 40px;
    color: #666;
  }

  /* Share Modal */
  .share-modal {
    width: 100%;
    max-width: 500px;
    background: #1f1f1f;
    border-radius: 16px 16px 0 0;
    padding: 20px;
    animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .share-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
  }

  .share-title {
    font-weight: 700;
    font-size: 16px;
  }

  .share-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }

  .share-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    background: none;
    border: none;
    color: white;
    cursor: pointer;
  }

  .share-icon {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    transition: transform 0.15s;
  }

  .share-item:active .share-icon {
    transform: scale(0.9);
  }

  .share-label {
    font-size: 12px;
  }

  .share-cancel {
    width: 100%;
    padding: 16px;
    margin-top: 20px;
    background: none;
    border: none;
    border-top: 1px solid #333;
    color: #888;
    font-size: 14px;
    cursor: pointer;
  }

  /* Profile Modal */
  .profile-modal {
    position: fixed;
    inset: 0;
    background: #000;
    z-index: 100;
    overflow-y: auto;
    animation: slideFromRight 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .profile-header {
    position: sticky;
    top: 0;
    background: rgba(0,0,0,0.8);
    backdrop-filter: blur(12px);
    padding: 12px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 10;
  }

  .profile-header-name {
    font-weight: 700;
    font-size: 16px;
  }

  .profile-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32px 16px 24px;
    border-bottom: 1px solid #222;
  }

  .profile-main-avatar {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    border: 2px solid #FE2C55;
    object-fit: cover;
    margin-bottom: 16px;
  }

  .profile-name {
    font-size: 18px;
    font-weight: 700;
    margin-bottom: 20px;
  }

  .profile-stats {
    display: flex;
    gap: 32px;
    margin-bottom: 20px;
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .stat-value {
    font-weight: 700;
    font-size: 17px;
  }

  .stat-label {
    font-size: 12px;
    color: #888;
  }

  .profile-actions {
    display: flex;
    gap: 8px;
  }

  .follow-btn {
    padding: 8px 32px;
    background: #FE2C55;
    color: white;
    border: none;
    border-radius: 4px;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
  }

  .message-btn {
    padding: 8px 24px;
    background: #333;
    color: white;
    border: none;
    border-radius: 4px;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
  }

  .profile-tabs {
    display: flex;
    border-bottom: 1px solid #222;
  }

  .profile-tab {
    flex: 1;
    padding: 12px;
    background: none;
    border: none;
    color: #666;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    border-bottom: 2px solid transparent;
    transition: all 0.2s;
  }

  .profile-tab.active {
    color: white;
    border-bottom-color: white;
  }

  .tab-grid-icon {
    width: 20px;
    height: 20px;
    background: 
      linear-gradient(to right, white 2px, transparent 2px) 0 0 / 7px 7px,
      linear-gradient(to right, white 2px, transparent 2px) 0 100% / 7px 7px,
      linear-gradient(to right, white 2px, transparent 2px) 100% 0 / 7px 7px,
      linear-gradient(to right, white 2px, transparent 2px) 100% 100% / 7px 7px;
    background-repeat: no-repeat;
  }

  .profile-videos-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1px;
    background: #111;
  }

  .profile-video-item {
    position: relative;
    aspect-ratio: 9/16;
    background: #222;
    overflow: hidden;
  }

  .profile-video-thumb {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .profile-video-views {
    position: absolute;
    bottom: 8px;
    left: 8px;
    font-size: 12px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 4px;
    text-shadow: 0 1px 3px rgba(0,0,0,0.8);
  }

  .profile-empty {
    grid-column: 1 / -1;
    text-align: center;
    padding: 60px 20px;
    color: #666;
  }
`;
