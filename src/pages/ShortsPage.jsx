import React, { useEffect, useRef, useState, useCallback } from "react";
import axios from "axios";
import {
  Home,
  Search,
  Plus,
  Bell,
  User,
  Heart,
  MessageCircle,
  Share2,
  Music,
  Repeat,
  Play,
  Pause,
  Volume2,
  VolumeX,
  MoreVertical,
  X,
  Send,
  Bookmark,
  Hash,
  ChevronLeft,
  ChevronRight,
  SkipBack,
  SkipForward,
  Eye,
  Users,
  UserPlus,
  UserMinus,
  Download,
  Settings,
  ExternalLink,
  TrendingUp,
  Clock,
  Sparkles,
  Smile,
  Mute,
  Flag,
  Trash2,
  Reply,
  Video,
  Camera,
  Crown,
  Star,
  Gem,
  Shield,
  Music2,
  Mic,
  Headphones,
  Radio,
  Disc,
  Award,
  Zap,
  CrownIcon,
  Diamond,
  Gift,
  Lock,
  CheckCircle
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE = process.env.REACT_APP_API_BASE;
const WS_URL = process.env.REACT_APP_WS_URL;

// Custom SVG Components for Badges
const CreatorBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" 
          fill="url(#creatorGradient)" stroke="#fff" strokeWidth="1"/>
    <defs>
      <linearGradient id="creatorGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8B5CF6"/>
        <stop offset="100%" stopColor="#EC4899"/>
      </linearGradient>
    </defs>
  </svg>
);

const MusicianBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 3V13.55C11.41 13.21 10.73 13 10 13C8.34 13 7 14.34 7 16C7 17.66 8.34 19 10 19C11.66 19 13 17.66 13 16V7H17V3H12Z" 
          fill="url(#musicianGradient)" stroke="#fff" strokeWidth="1"/>
    <circle cx="10" cy="16" r="1" fill="#fff"/>
    <defs>
      <linearGradient id="musicianGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#10B981"/>
        <stop offset="100%" stopColor="#3B82F6"/>
      </linearGradient>
    </defs>
  </svg>
);

const MonthlyPremiumBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M5 16L3 5L12 2L21 5L19 16L12 19L5 16Z" 
          fill="url(#monthlyGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M12 7L14 10L12 13L10 10L12 7Z" fill="#fff"/>
    <defs>
      <linearGradient id="monthlyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F59E0B"/>
        <stop offset="100%" stopColor="#EF4444"/>
      </linearGradient>
    </defs>
  </svg>
);

const YearlyPremiumBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L3 7V12C3 16.5 6.5 20.5 12 21C17.5 20.5 21 16.5 21 12V7L12 2Z" 
          fill="url(#yearlyGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M9 12L11 14L15 10" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <defs>
      <linearGradient id="yearlyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6366F1"/>
        <stop offset="100%" stopColor="#8B5CF6"/>
      </linearGradient>
    </defs>
  </svg>
);

const EliteBadge = ({ className = "w-5 h-5" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M12 2L14.09 8.26L21 9.27L16 14.14L17.18 21.02L12 17.77L6.82 21.02L8 14.14L3 9.27L9.91 8.26L12 2Z" 
          fill="url(#eliteGradient)" stroke="#fff" strokeWidth="1"/>
    <path d="M12 6L13.5 9.5L17 10L14.5 12.5L15.5 16L12 14L8.5 16L9.5 12.5L7 10L10.5 9.5L12 6Z" 
          fill="#fff" opacity="0.9"/>
    <defs>
      <linearGradient id="eliteGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FBBF24"/>
        <stop offset="50%" stopColor="#F59E0B"/>
        <stop offset="100%" stopColor="#DC2626"/>
      </linearGradient>
    </defs>
  </svg>
);

export default function ShortsPage() {
  const navigate = useNavigate();
  
  // Video list and pagination
  const [videos, setVideos] = useState([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;

  // viewer state / index
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRefs = useRef([]);
  const observerRef = useRef(null);

  // UI state
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [soundVideos, setSoundVideos] = useState([]);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileUser, setProfileUser] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [optionsModalOpen, setOptionsModalOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [reportReason, setReportReason] = useState("");
  const [reportDescription, setReportDescription] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [trendingHashtags, setTrendingHashtags] = useState([]);
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [bookmarkedVideos, setBookmarkedVideos] = useState([]);
  const [followedUsers, setFollowedUsers] = useState([]);
  const [bannedWords, setBannedWords] = useState([]);
  const [gifSearch, setGifSearch] = useState("");
  const [gifResults, setGifResults] = useState([]);
  const [videoReplyModalOpen, setVideoReplyModalOpen] = useState(false);
  const [replyVideo, setReplyVideo] = useState(null);
  const [stories, setStories] = useState([]);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);

  // realtime via WS
  const wsRef = useRef(null);
  const [liveViewers, setLiveViewers] = useState({});

  // hearts animation state
  const [hearts, setHearts] = useState([]);

  // throttle loading new pages
  const loadingRef = useRef(false);

  // Emojis for comments
  const emojis = ["😀", "😂", "😍", "🥰", "😎", "🤔", "😭", "😡", "👍", "👎", "❤️", "🔥", "✨", "🎉", "🤩"];

  // ------------------ Fetch banned words ------------------
  const fetchBannedWords = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/admin/banned-words`);
      setBannedWords(res.data || []);
    } catch (err) {
      console.error("Failed to fetch banned words:", err);
    }
  }, []);

  // ------------------ Fetch page helper ------------------
  const fetchPage = useCallback(async (p) => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    try {
      const res = await axios.get(`${API_BASE}/shorts?page=${p}&size=${PAGE_SIZE}`);
      const items = res.data || [];
      setVideos(prev => [...prev, ...items]);
      setHasMore(items.length === PAGE_SIZE);
      setPage(p);
    } catch (err) {
      console.error("Failed to load shorts page:", err);
      setHasMore(false);
    } finally {
      loadingRef.current = false;
    }
  }, [hasMore]);

  // Fetch trending hashtags
  const fetchTrendingHashtags = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/trending/hashtags`);
      setTrendingHashtags(res.data || []);
    } catch (err) {
      console.error("Failed to fetch trending hashtags:", err);
    }
  }, []);

  // initial load
  useEffect(() => {
    fetchPage(0);
    fetchTrendingHashtags();
    fetchBannedWords();
  }, [fetchPage, fetchTrendingHashtags, fetchBannedWords]);

  // ------------------ WebSocket realtime setup ------------------
  useEffect(() => {
    if (!WS_URL) return;
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      console.log("WS connected");
      ws.send(JSON.stringify({ type: "hello", payload: "client-connected" }));
    });

    ws.addEventListener("message", (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === "viewer_count") {
          setLiveViewers(prev => ({ ...prev, [msg.payload.videoId]: msg.payload.count }));
        } else if (msg.type === "comment") {
          if (commentModalOpen && comments.length && comments[0]?.videoId === msg.payload.videoId) {
            setComments(prev => [...prev, msg.payload.comment]);
          }
        } else if (msg.type === "like") {
          setVideos(prev => prev.map(v => v.id === msg.payload.videoId ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
        } else if (msg.type === "new_short") {
          setVideos(prev => [msg.payload.video, ...prev]);
        }
      } catch (err) {
        console.error("WS message parse error:", err);
      }
    });

    ws.addEventListener("close", () => {
      console.log("WS disconnected");
    });

    return () => ws.close();
  }, [commentModalOpen, comments]);

  // ------------------ Auto-play only current video, pause others ------------------
  useEffect(() => {
    videoRefs.current.forEach((el, idx) => {
      if (!el) return;
      if (idx === currentIndex) {
        el.play().catch(() => {});
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "viewing", payload: { videoId: videos[idx]?.id } }));
        } else {
          const id = videos[idx]?.id;
          if (id) setLiveViewers(prev => ({ ...prev, [id]: (prev[id]||0) + 1 }));
        }
        fetchRelatedVideos(videos[idx]?.id);
      } else {
        el.pause();
        el.currentTime = 0;
      }
    });
  }, [currentIndex, videos]);

  // Fetch related videos
  const fetchRelatedVideos = async (videoId) => {
    if (!videoId) return;
    try {
      const res = await axios.get(`${API_BASE}/shorts/${videoId}/related`);
      setRelatedVideos(res.data || []);
    } catch (err) {
      console.error("Failed to fetch related videos:", err);
    }
  };

  // ------------------ Input handlers: touch, wheel, keys, mouse drag ------------------
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const mouseStartY = useRef(0);

  const handleTouchStart = (e) => touchStartY.current = e.touches[0].clientY;
  const handleTouchMove = (e) => touchEndY.current = e.touches[0].clientY;
  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  useEffect(() => {
    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < 30) return;
      if (e.deltaY > 0 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.deltaY < 0 && currentIndex > 0) setCurrentIndex(i => i - 1);
    };
    const handleKey = (e) => {
      if (e.key === "ArrowDown" && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
      if (e.key === "ArrowUp" && currentIndex > 0) setCurrentIndex(i => i - 1);
      if (e.key === " " && videos[currentIndex]) {
        e.preventDefault();
        togglePlayPause();
      }
      if (e.key === "m" && videos[currentIndex]) {
        toggleMute();
      }
    };
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
    };
  }, [currentIndex, videos.length]);

  const handleMouseDown = (e) => mouseStartY.current = e.clientY;
  const handleMouseUp = (e) => {
    const diff = mouseStartY.current - e.clientY;
    if (diff > 60 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -60 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  // ------------------ Video controls ------------------
  const togglePlayPause = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    if (isPaused) {
      video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  const toggleMute = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const progress = (video.currentTime / video.duration) * 100;
    setVideoProgress(progress);
  };

  const handleVideoSeek = (e) => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    video.currentTime = pos * video.duration;
  };

  const changePlaybackSpeed = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newSpeed = speeds[nextIndex];
    
    video.playbackRate = newSpeed;
    setPlaybackRate(newSpeed);
  };

  // ------------------ Double-tap like animation + backend like call ------------------
  const lastTapRef = useRef(0);
  const handleDoubleTap = async (e, video, idx) => {
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      try {
        await axios.post(`${API_BASE}/shorts/${video.id}/like`);
      } catch (err) { console.error("like error", err); }
      setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));

      const rect = e.target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      createHeartsBurst(x / rect.width, y / rect.height);
    }
    lastTapRef.current = now;
  };

  const createHeartsBurst = (relX = 0.5, relY = 0.5) => {
    const t = Date.now();
    const newHearts = Array.from({length: 8}).map((_, i) => ({
      id: `${t}-${i}`,
      x: relX + (Math.random() - 0.5) * 0.15,
      y: relY + (Math.random() - 0.5) * 0.1,
      size: 18 + Math.random() * 16,
      rotate: Math.random() * 60 - 30,
      createdAt: t
    }));
    setHearts(prev => [...prev, ...newHearts]);
    setTimeout(() => setHearts(prev => prev.filter(h => h.createdAt !== t)), 1400);
  };

  // ------------------ Like, comment, share, bookmark ------------------
  const likeVideo = async (video, idx) => {
    try {
      await axios.post(`${API_BASE}/shorts/${video.id}/like`);
    } catch (err) { console.error("like error", err); }
    setVideos(prev => prev.map((v, i) => i === idx ? ({ ...v, likes: (v.likes||0) + 1 }) : v));
  };

  const bookmarkVideo = async (video, idx) => {
    try {
      await axios.post(`${API_BASE}/shorts/${video.id}/bookmark`);
      setBookmarkedVideos(prev => [...prev, video.id]);
    } catch (err) { console.error("bookmark error", err); }
  };

  const shareVideo = (video) => {
    setSelectedVideo(video);
    setShareModalOpen(true);
  };

  const reportVideo = (video) => {
    setSelectedVideo(video);
    setReportModalOpen(true);
  };

  const submitReport = async () => {
    if (!selectedVideo || !reportReason) return;
    
    try {
      await axios.post(`${API_BASE}/shorts/${selectedVideo.id}/report`, {
        reason: reportReason,
        description: reportDescription
      });
      setReportModalOpen(false);
      setReportReason("");
      setReportDescription("");
    } catch (err) {
      console.error("Report error:", err);
    }
  };

  // ------------------ Comment modal logic ------------------
  const openComments = async (video, idx) => {
    setSelectedVideo(video);
    setCommentModalOpen(true);
    try {
      const res = await axios.get(`${API_BASE}/comments/${video.id}`);
      const list = res.data || [];
      setComments(list.map(c => ({...c, videoId: video.id})));
    } catch (err) {
      console.error("Failed to fetch comments", err);
      setComments([]);
    }
  };

  const submitComment = async () => {
    if (!newComment.trim() || !selectedVideo) return;
    
    // Check for banned words
    const hasBannedWord = bannedWords.some(word => 
      newComment.toLowerCase().includes(word.toLowerCase())
    );
    
    if (hasBannedWord) {
      alert("Your comment contains inappropriate language.");
      return;
    }
    
    // Check if user account is private
    if (selectedVideo.userPrivate) {
      alert("You cannot comment on private accounts.");
      return;
    }
    
    try {
      const commentData = {
        text: newComment,
        parentId: replyingTo?.id || null
      };
      
      const res = await axios.post(`${API_BASE}/comment/${selectedVideo.id}`, commentData);
      setComments(prev => [...prev, { ...res.data, videoId: selectedVideo.id }]);
      setNewComment("");
      setReplyingTo(null);
      
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ 
          type: "comment_post", 
          payload: { videoId: selectedVideo.id, comment: res.data } 
        }));
      }
    } catch (err) {
      console.error("failed to post comment", err);
    }
  };

  const deleteComment = async (commentId) => {
    try {
      await axios.delete(`${API_BASE}/comments/${commentId}`);
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const likeComment = async (commentId) => {
    try {
      await axios.post(`${API_BASE}/comments/${commentId}/like`);
      setComments(prev => prev.map(c => 
        c.id === commentId ? { ...c, likes: (c.likes || 0) + 1 } : c
      ));
    } catch (err) {
      console.error("Failed to like comment:", err);
    }
  };

  const addEmojiToComment = (emoji) => {
    setNewComment(prev => prev + emoji);
    setEmojiPickerOpen(false);
  };

  // ------------------ GIF Search ------------------
  const searchGifs = async (query) => {
    if (!query) return;
    try {
      const res = await axios.get(`${API_BASE}/gifs/search?q=${encodeURIComponent(query)}`);
      setGifResults(res.data || []);
    } catch (err) {
      console.error("Failed to search GIFs:", err);
    }
  };

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (gifSearch) searchGifs(gifSearch);
    }, 500);
    
    return () => clearTimeout(debounceTimer);
  }, [gifSearch]);

  // ------------------ Sound modal ------------------
  const openSoundModal = async (soundName) => {
    try {
      const res = await axios.get(`${API_BASE}/shorts/by-sound/${encodeURIComponent(soundName)}`);
      setSoundVideos(res.data || []);
      setSoundModalOpen(true);
    } catch (err) {
      console.error("failed to load sound videos", err);
      setSoundVideos([]);
    }
  };

  // ------------------ Profile modal + follow ------------------
  const openProfile = async (userId) => {
    // Navigate to ViewProfilePage instead of opening modal
    navigate(`/profile/${userId}`);
  };

  const openStoryViewer = (user) => {
    if (user.stories && user.stories.length > 0) {
      setStories(user.stories);
      setCurrentStoryIndex(0);
      setShowStoryViewer(true);
    }
  };

  const toggleFollow = async (userId) => {
    try {
      if (!profileUser) return;
      const action = profileUser.following ? "unfollow" : "follow";
      await axios.post(`${API_BASE}/users/${userId}/${action}`);
      setProfileUser(prev => ({ 
        ...prev, 
        following: !prev.following, 
        followersCount: (prev.followersCount || 0) + (prev.following ? -1 : 1) 
      }));
      
      if (profileUser.following) {
        setFollowedUsers(prev => prev.filter(id => id !== userId));
      } else {
        setFollowedUsers(prev => [...prev, userId]);
      }
    } catch (err) {
      console.error("follow toggle failed", err);
    }
  };

  // ------------------ Share functionality ------------------
  const shareToSocial = (platform, video) => {
    const url = `${window.location.origin}/shorts/${video.id}`;
    const text = `Check out this short: ${video.caption}`;
    
    let shareUrl = '';
    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
        break;
      case 'reddit':
        shareUrl = `https://reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`;
        break;
      default:
        navigator.clipboard.writeText(url);
        return;
    }
    
    window.open(shareUrl, '_blank');
    setShareModalOpen(false);
  };

  // ------------------ Video Reply ------------------
  const openVideoReply = (video) => {
    setSelectedVideo(video);
    setVideoReplyModalOpen(true);
  };

  const submitVideoReply = async (videoFile) => {
    if (!videoFile || !selectedVideo) return;
    
    const formData = new FormData();
    formData.append('video', videoFile);
    formData.append('replyTo', selectedVideo.id);
    
    try {
      const res = await axios.post(`${API_BASE}/shorts/reply`, formData);
      setVideoReplyModalOpen(false);
      // Show success message
    } catch (err) {
      console.error("Failed to submit video reply:", err);
    }
  };

  // ------------------ Preload / IntersectionObserver for videos ------------------
  useEffect(() => {
    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const idx = Number(entry.target.dataset.idx);
          const el = videoRefs.current[idx];
          if (el && el.preload !== "auto") el.preload = "auto";
        }
      });
    }, { root: null, rootMargin: "300px", threshold: 0.1 });

    return () => observerRef.current?.disconnect();
  }, []);

  useEffect(() => {
    videos.forEach((_, idx) => {
      const el = document.querySelector(`[data-idx="${idx}"]`);
      if (el && observerRef.current) observerRef.current.observe(el);
    });
  }, [videos]);

  // ------------------ Infinite load trigger ------------------
  useEffect(() => {
    if (!hasMore) return;
    if (videos.length - currentIndex <= 4) {
      fetchPage(page + 1);
    }
  }, [currentIndex, videos.length, hasMore, page, fetchPage]);

  // ------------------ Render user badge ------------------
  const renderUserBadge = (user) => {
    if (user.subscription === 'elite') {
      return <EliteBadge />;
    } else if (user.subscription === 'yearly') {
      return <YearlyPremiumBadge />;
    } else if (user.subscription === 'monthly') {
      return <MonthlyPremiumBadge />;
    } else if (user.role === 'musician') {
      return <MusicianBadge />;
    } else if (user.role === 'creator') {
      return <CreatorBadge />;
    }
    return null;
  };

  const VISIBLE_RADIUS = 1;
  const getLiveViewers = (videoId) => liveViewers[videoId] || 0;

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-black relative"
      onTouchStart={handleTouchStart}
      onTouchMove={(e) => (touchEndY.current = e.touches[0].clientY)}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      style={{ fontFamily: "Inter, system-ui, Arial" }}
    >
      {/* VIDEO STACK */}
      {videos.map((video, idx) => {
        const offsetClass = idx === currentIndex ? "translate-y-0" : idx < currentIndex ? "-translate-y-full" : "translate-y-full";
        const shouldRenderVideo = Math.abs(idx - currentIndex) <= VISIBLE_RADIUS;
        const isActive = idx === currentIndex;
        
        return (
          <div
            key={video.id}
            className={`absolute inset-0 transition-transform duration-300 ${offsetClass}`}
            aria-hidden={idx !== currentIndex}
          >
            {shouldRenderVideo ? (
              <>
                <video
                  data-idx={idx}
                  ref={(el) => (videoRefs.current[idx] = el)}
                  src={video.videoUrl}
                  className="w-full h-full object-cover"
                  muted={isMuted}
                  playsInline
                  loop
                  preload={idx === currentIndex ? "auto" : "metadata"}
                  onClick={(e) => handleDoubleTap(e, video, idx)}
                  onDoubleClick={(e) => handleDoubleTap(e, video, idx)}
                  onTimeUpdate={handleVideoTimeUpdate}
                />
                
                {isActive && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-4 pointer-events-auto"
                      onClick={togglePlayPause}
                    >
                      {isPaused ? <Play className="w-8 h-8 text-white" /> : <Pause className="w-8 h-8 text-white" />}
                    </button>
                  </div>
                )}
                
                {isActive && showProgressBar && (
                  <div 
                    className="absolute bottom-20 left-0 right-0 h-1 bg-gray-600 cursor-pointer"
                    onClick={handleVideoSeek}
                  >
                    <div 
                      className="h-full bg-red-500"
                      style={{ width: `${videoProgress}%` }}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full bg-black" data-idx={idx}></div>
            )}

            {/* RIGHT SIDE ACTIONS */}
            <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white items-center">
              {/* Profile with story ring */}
              <div className="relative">
                {video.stories && video.stories.length > 0 && (
                  <div 
                    className="absolute -inset-1 bg-gradient-to-tr from-pink-500 to-yellow-500 rounded-full"
                    onClick={() => openStoryViewer(video)}
                  />
                )}
                <button
                  aria-label="Open Profile"
                  title={`Open @${video.username}`}
                  className="bg-white bg-opacity-10 w-12 h-12 rounded-full flex items-center justify-center relative"
                  onClick={() => openProfile(video.userId)}
                >
                  <img src={video.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-10 h-10 rounded-full object-cover" />
                </button>
              </div>

              {/* Follow button */}
              {!followedUsers.includes(video.userId) && (
                <button
                  aria-label="Follow"
                  className="bg-red-500 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                  onClick={async () => {
                    try {
                      await axios.post(`${API_BASE}/users/${video.userId}/follow`);
                      setFollowedUsers(prev => [...prev, video.userId]);
                    } catch (err) { console.error(err); }
                  }}
                >
                  <UserPlus className="w-5 h-5" />
                </button>
              )}

              {/* Like with count */}
              <button aria-label="Like" className="flex flex-col items-center" onClick={() => likeVideo(video, idx)}>
                <Heart className={`w-8 h-8 ${video.liked ? "fill-red-500 text-red-500" : ""}`} />
                <span className="text-xs mt-1">{video.likes || 0}</span>
              </button>

              {/* Comments */}
              <button aria-label="Comments" className="flex flex-col items-center" onClick={() => openComments(video, idx)}>
                <MessageCircle className="w-8 h-8" />
                <span className="text-xs mt-1">{video.commentsCount || 0}</span>
              </button>

              {/* Video Reply */}
              <button 
                aria-label="Video Reply" 
                className="flex flex-col items-center" 
                onClick={() => openVideoReply(video)}
              >
                <Video className="w-8 h-8" />
                <span className="text-xs mt-1">Reply</span>
              </button>

              {/* Bookmark */}
              <button 
                aria-label="Bookmark" 
                className="flex flex-col items-center" 
                onClick={() => bookmarkVideo(video, idx)}
              >
                <Bookmark className={`w-8 h-8 ${bookmarkedVideos.includes(video.id) ? "fill-white" : ""}`} />
              </button>

              {/* Share */}
              <button aria-label="Share" className="flex flex-col items-center" onClick={() => shareVideo(video)}>
                <Share2 className="w-7 h-7" />
              </button>

              {/* More options */}
              <button 
                aria-label="More options" 
                className="flex flex-col items-center" 
                onClick={() => {
                  setSelectedVideo(video);
                  setOptionsModalOpen(true);
                }}
              >
                <MoreVertical className="w-7 h-7" />
              </button>
            </div>

            {/* BOTTOM INFO: username, caption, sound */}
            <div className="absolute bottom-6 left-4 text-white max-w-[60%]">
              <div className="flex items-center gap-2 mb-2">
                <p className="font-bold">@{video.username}</p>
                {renderUserBadge(video)}
                {video.verified && <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-xs">✓</div>}
              </div>
              
              <p className="text-sm opacity-90 mb-3">{video.caption}</p>

              {/* Hashtags */}
              {video.hashtags && video.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {video.hashtags.map(tag => (
                    <button 
                      key={tag}
                      className="text-blue-400 text-sm"
                      onClick={() => {/* Handle hashtag click */}}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3">
                <button
                  onClick={() => openSoundModal(video.soundName)}
                  className="flex items-center gap-2"
                  aria-label={`Open sound ${video.soundName}`}
                >
                  <Music className="w-5 h-5" />
                  <span className="text-sm">{video.soundName}</span>
                </button>

                <div className="ml-3 px-2 py-1 bg-black bg-opacity-50 rounded text-xs flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  <span>{getLiveViewers(video.id)}</span>
                </div>
              </div>
            </div>

            {/* Video controls overlay */}
            {isActive && (
              <div 
                className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none"
                onMouseEnter={() => setShowProgressBar(true)}
                onMouseLeave={() => setShowProgressBar(false)}
              >
                <div className="flex justify-between items-start pointer-events-auto">
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                    >
                      <ChevronLeft className="w-5 h-5 text-white" />
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={() => setCurrentIndex(Math.min(videos.length - 1, currentIndex + 1))}
                    >
                      <ChevronRight className="w-5 h-5 text-white" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={toggleMute}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                    </button>
                    <button 
                      className="bg-black bg-opacity-50 rounded-full p-2"
                      onClick={changePlaybackSpeed}
                    >
                      <span className="text-white text-xs">{playbackRate}x</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Hearts overlay animations */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {hearts.map(h => (
          <div
            key={h.id}
            className="absolute text-white"
            style={{
              left: `${h.x * 100}%`,
              top: `${h.y * 100}%`,
              transform: `translate(-50%,-50%) rotate(${h.rotate}deg)`,
              width: h.size,
              height: h.size,
              opacity: 1,
              animation: "heartFloat 1.2s ease-out forwards",
            }}
          >
            <Heart className="w-full h-full fill-red-500" />
          </div>
        ))}
      </div>

      {/* Trending Hashtags Sidebar */}
      <div className="absolute left-4 top-20 bg-black bg-opacity-50 rounded-lg p-3 max-w-[200px]">
        <h3 className="text-white font-bold mb-2 flex items-center gap-2">
          <TrendingUp className="w-4 h-4" />
          Trending
        </h3>
        <div className="space-y-2">
          {trendingHashtags.slice(0, 5).map((tag, idx) => (
            <button 
              key={idx}
              className="text-blue-400 text-sm block w-full text-left"
              onClick={() => {/* Handle hashtag click */}}
            >
              #{tag.hashtag}
            </button>
          ))}
        </div>
      </div>

      {/* COMMENT MODAL */}
      {commentModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Comments ({comments.length})</h3>
            <button onClick={() => {
              setCommentModalOpen(false);
              setReplyingTo(null);
              setNewComment("");
            }}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-4">
            {comments.length === 0 && <div className="text-sm opacity-70">No comments yet — be the first!</div>}
            {comments.map(c => (
              <div key={c.id} className="p-2 bg-black bg-opacity-40 rounded">
                <div className="flex items-start gap-2">
                  <img src={c.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-8 h-8 rounded-full object-cover" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-bold text-sm">@{c.username}</div>
                      {renderUserBadge(c)}
                    </div>
                    
                    {c.parentId && (
                      <div className="text-xs opacity-60 mb-1">
                        Replying to @{c.replyToUsername}
                      </div>
                    )}
                    
                    <div className="text-sm">{c.text}</div>
                    <div className="flex items-center gap-3 mt-2 text-xs opacity-60">
                      <span>{new Date(c.createdAt || Date.now()).toLocaleString()}</span>
                      {c.likes > 0 && <span>{c.likes} likes</span>}
                      <button 
                        onClick={() => setReplyingTo(c)}
                        className="hover:text-white"
                      >
                        Reply
                      </button>
                      
                      {(c.userId === selectedVideo.userId || c.isOwner) && (
                        <button 
                          onClick={() => deleteComment(c.id)}
                          className="hover:text-red-400"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                    
                    {/* Nested replies */}
                    {c.replies && c.replies.length > 0 && (
                      <div className="ml-4 mt-2 space-y-2">
                        {c.replies.map(reply => (
                          <div key={reply.id} className="p-2 bg-black bg-opacity-30 rounded">
                            <div className="flex items-center gap-2 mb-1">
                              <img src={reply.avatarUrl || "/avatar-placeholder.png"} alt="" className="w-6 h-6 rounded-full object-cover" />
                              <div className="font-bold text-sm">@{reply.username}</div>
                              {renderUserBadge(reply)}
                            </div>
                            <div className="text-sm">{reply.text}</div>
                            <div className="flex items-center gap-3 mt-1 text-xs opacity-60">
                              <span>{new Date(reply.createdAt).toLocaleString()}</span>
                              {reply.likes > 0 && <span>{reply.likes} likes</span>}
                              {(reply.userId === selectedVideo.userId || reply.isOwner) && (
                                <button 
                                  onClick={() => deleteComment(reply.id)}
                                  className="hover:text-red-400"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Reply input */}
          {replyingTo && (
            <div className="bg-gray-800 p-2 rounded mb-2 flex items-center justify-between">
              <span className="text-sm">Replying to @{replyingTo.username}</span>
              <button onClick={() => setReplyingTo(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex gap-2 items-center">
            <button 
              onClick={() => setEmojiPickerOpen(!emojiPickerOpen)}
              className="p-2"
            >
              <Smile className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setGifPickerOpen(!gifPickerOpen)}
              className="p-2"
            >
              <Gift className="w-5 h-5" />
            </button>
            <input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyingTo ? `Reply to @${replyingTo.username}...` : "Add a comment..."}
              className="flex-1 rounded px-3 py-2 bg-gray-800 text-white"
              onKeyDown={(e) => { if (e.key === "Enter") submitComment(); }}
            />
            <button onClick={submitComment} className="bg-blue-500 px-4 py-2 rounded">
              <Send className="w-5 h-5" />
            </button>
          </div>

          {/* Emoji Picker */}
          {emojiPickerOpen && (
            <div className="absolute bottom-16 left-4 bg-gray-800 rounded-lg p-2 grid grid-cols-5 gap-2">
              {emojis.map(emoji => (
                <button 
                  key={emoji}
                  onClick={() => addEmojiToComment(emoji)}
                  className="text-2xl p-1 hover:bg-gray-700 rounded"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* GIF Picker */}
          {gifPickerOpen && (
            <div className="absolute bottom-16 left-4 right-4 bg-gray-800 rounded-lg p-4">
              <input
                type="text"
                value={gifSearch}
                onChange={(e) => setGifSearch(e.target.value)}
                placeholder="Search GIFs..."
                className="w-full bg-black text-white p-2 rounded mb-3"
              />
              <div className="grid grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {gifResults.map(gif => (
                  <img
                    key={gif.id}
                    src={gif.url}
                    alt="GIF"
                    className="w-full h-24 object-cover rounded cursor-pointer hover:opacity-80"
                    onClick={() => {
                      setNewComment(prev => prev + ` ${gif.url} `);
                      setGifPickerOpen(false);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STORY VIEWER */}
      {showStoryViewer && stories.length > 0 && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          {/* Progress Bars */}
          <div className="flex gap-1 p-4">
            {stories.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full ${
                  index < currentStoryIndex 
                    ? "bg-white" 
                    : index === currentStoryIndex 
                      ? "bg-white animate-pulse" 
                      : "bg-gray-600"
                }`}
              />
            ))}
          </div>
          
          {/* Story Content */}
          <div className="flex-1 relative">
            <img
              src={stories[currentStoryIndex].media}
              alt="Story"
              className="w-full h-full object-contain"
            />
            
            {/* User Info */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <img
                src={stories[currentStoryIndex].userAvatar}
                alt={stories[currentStoryIndex].username}
                className="w-10 h-10 rounded-full border-2 border-white object-cover"
              />
              <div>
                <p className="font-semibold">{stories[currentStoryIndex].username}</p>
                <p className="text-xs text-gray-300">
                  {new Date(stories[currentStoryIndex].createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            
            {/* Navigation */}
            <button
              onClick={() => setCurrentStoryIndex(Math.max(0, currentStoryIndex - 1))}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            
            <button
              onClick={() => setCurrentStoryIndex(Math.min(stories.length - 1, currentStoryIndex + 1))}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
            
            {/* Close Button */}
            <button
              onClick={() => setShowStoryViewer(false)}
              className="absolute top-4 right-4 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* VIDEO REPLY MODAL */}
      {videoReplyModalOpen && selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-95 p-4 text-white z-50 flex flex-col items-center justify-center">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Reply with Video</h3>
              <button onClick={() => setVideoReplyModalOpen(false)}>
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm mb-2">Select video file</label>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => setReplyVideo(e.target.files[0])}
                className="w-full bg-black text-white p-2 rounded"
              />
            </div>
            
            {replyVideo && (
              <video
                src={URL.createObjectURL(replyVideo)}
                className="w-full h-48 object-cover rounded mb-4"
                controls
              />
            )}
            
            <div className="flex gap-2">
              <button 
                onClick={() => setVideoReplyModalOpen(false)}
                className="flex-1 bg-gray-700 p-2 rounded"
              >
                Cancel
              </button>
              <button 
                onClick={() => submitVideoReply(replyVideo)}
                className="flex-1 bg-blue-600 p-2 rounded"
                disabled={!replyVideo}
              >
                Post Reply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Other modals (sound, profile, share, report, options) remain the same */}
      {/* ... (keep existing modals) */}

      {/* BOTTOM NAV */}
      <div className="w-full h-16 bg-black bg-opacity-60 flex justify-around items-center fixed bottom-0 text-white z-30">
        <button aria-label="Home" className="flex flex-col items-center">
          <Home className="w-6 h-6" />
          <span className="text-xs">Home</span>
        </button>

        <button aria-label="Browse" className="flex flex-col items-center" onClick={() => console.log("browse")}>
          <Search className="w-6 h-6" />
          <span className="text-xs">Browse</span>
        </button>

        <button aria-label="Upload" className="flex items-center justify-center text-3xl -mt-4" onClick={() => console.log("upload")}>
          <Plus className="w-8 h-8" />
        </button>

        <button aria-label="Notifications" className="flex flex-col items-center">
          <Bell className="w-6 h-6" />
          <span className="text-xs">Alerts</span>
        </button>

        <button aria-label="Profile" className="flex flex-col items-center" onClick={() => openProfile("me")}>
          <User className="w-6 h-6" />
          <span className="text-xs">Profile</span>
        </button>
      </div>

      {/* Keyframe styles for hearts */}
      <style>{`
        @keyframes heartFloat {
          0% { transform: translate(-50%,-50%) scale(0.8); opacity: 1; }
          50% { transform: translate(-50%,-120%) scale(1.05); opacity: 0.95; }
          100% { transform: translate(-50%,-220%) scale(0.6); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
