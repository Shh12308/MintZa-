import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Heart, MessageCircle, Share2, Music, X, Send, Smile, UserPlus,
  Volume2, VolumeX, Loader2, Video, Home, Radio, MessageSquare,
  Upload, User, Play, Image, Gif, Pin, Flag, Trash2, Copy,
  Bookmark, Scissors, Zap, ChevronDown, ChevronUp, MoreHorizontal,
  Reply
} from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
};

// === REACTION EMOJIS ===
const REACTION_EMOJIS = [
  { key: "heart", emoji: "❤️" },
  { key: "laugh", emoji: "😂" },
  { key: "fire", emoji: "🔥" },
  { key: "wow", emoji: "😮" },
  { key: "sad", emoji: "😢" },
  { key: "clap", emoji: "👏" },
];

// === GIF DATA ===
const GIF_CATEGORIES = ["Trending", "Reactions", "Happy", "Sad", "Love", "Funny", "Dance"];
const GIF_DATA = {
  Trending: [
    { id: "g1", url: "https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif", title: "Thumbs Up" },
    { id: "g2", url: "https://media.giphy.com/media/du3J3cXyzhj75IOgvA/giphy.gif", title: "Laughing" },
    { id: "g3", url: "https://media.giphy.com/media/10JhviFuLqsWTu/giphy.gif", title: "Mind Blown" },
    { id: "g4", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", title: "Shocked" },
    { id: "g5", url: "https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif", title: "Celebration" },
    { id: "g6", url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif", title: "Clapping" },
    { id: "g7", url: "https://media.giphy.com/media/xUPGcq6peRXiyigTlu/giphy.gif", title: "OK" },
    { id: "g8", url: "https://media.giphy.com/media/4Zo41lhzKt6iZ8xff9/giphy.gif", title: "Flex" },
  ],
  Reactions: [
    { id: "r1", url: "https://media.giphy.com/media/yciHcKQV6NJzS/giphy.gif", title: "No Way" },
    { id: "r2", url: "https://media.giphy.com/media/l2YWvCYy8HqMzS4Gk/giphy.gif", title: "Facepalm" },
    { id: "r3", url: "https://media.giphy.com/media/VbnUQpnihPSIgIXuZv/giphy.gif", title: "Shrug" },
    { id: "r4", url: "https://media.giphy.com/media/3oEdva9BUHPIs2SkGk/giphy.gif", title: "Nodding" },
    { id: "r5", url: "https://media.giphy.com/media/26tPplGWjN0xLyJ3i/giphy.gif", title: "Thinking" },
    { id: "r6", url: "https://media.giphy.com/media/l3vRfNA1p0rvhMSvS/giphy.gif", title: "Crying" },
  ],
  Happy: [
    { id: "h1", url: "https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif", title: "Excited" },
    { id: "h2", url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif", title: "Dancing" },
    { id: "h3", url: "https://media.giphy.com/media/NFA61GS9qKZ68/giphy.gif", title: "Yay" },
    { id: "h4", url: "https://media.giphy.com/media/3ohzdIuqJoo8QdKlnW/giphy.gif", title: "Cheering" },
    { id: "h5", url: "https://media.giphy.com/media/26FPJGjhefSJuaRhu/giphy.gif", title: "Happy Dance" },
    { id: "h6", url: "https://media.giphy.com/media/ARSp9TULCrH2c/giphy.gif", title: "Jumping" },
  ],
  Sad: [
    { id: "s1", url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", title: "Crying" },
    { id: "s2", url: "https://media.giphy.com/media/3oEdv2yEe4nZL8KFA/giphy.gif", title: "Sad Cat" },
    { id: "s3", url: "https://media.giphy.com/media/Uw8cXR7vjxVEM/giphy.gif", title: "Disappointed" },
    { id: "s4", url: "https://media.giphy.com/media/d2lcHJTG5Tscg/giphy.gif", title: "Tears" },
    { id: "s5", url: "https://media.giphy.com/media/yoJC2GnSClbDkfnMlG/giphy.gif", title: "Upset" },
    { id: "s6", url: "https://media.giphy.com/media/WRQBXSCnEFJIuxKmsk/giphy.gif", title: "Rain" },
  ],
  Love: [
    { id: "l1", url: "https://media.giphy.com/media/l2YWvCYy8HqMzS4Gk/giphy.gif", title: "Heart Eyes" },
    { id: "l2", url: "https://media.giphy.com/media/3o7btNa0RUYa5E7iiQ/giphy.gif", title: "Love" },
    { id: "l3", url: "https://media.giphy.com/media/UrzDqG0p8JzRK/giphy.gif", title: "Kiss" },
    { id: "l4", url: "https://media.giphy.com/media/109nR3lg9tND2s/giphy.gif", title: "Hearts" },
    { id: "l5", url: "https://media.giphy.com/media/3oEjI6SIIHBdRxXI40/giphy.gif", title: "Sending Love" },
    { id: "l6", url: "https://media.giphy.com/media/ghg2eIr2EM0AI/giphy.gif", title: "Blowing Kiss" },
  ],
  Funny: [
    { id: "f1", url: "https://media.giphy.com/media/ZqlvCTNHpqrio/giphy.gif", title: "ROFL" },
    { id: "f2", url: "https://media.giphy.com/media/10JhviFuLqsWTu/giphy.gif", title: "LOL" },
    { id: "f3", url: "https://media.giphy.com/media/39T2wLEzldPhm/giphy.gif", title: "LMAO" },
    { id: "f4", url: "https://media.giphy.com/media/26FPyG2t8DhS2Y3iM/giphy.gif", title: "Dead" },
    { id: "f5", url: "https://media.giphy.com/media/3o7TKA2gBJKaR2lKgM/giphy.gif", title: "WTF" },
    { id: "f6", url: "https://media.giphy.com/media/d2lcHJTG5Tscg/giphy.gif", title: "Screaming" },
  ],
  Dance: [
    { id: "d1", url: "https://media.giphy.com/media/l0HlNQ03J5JxX2rGo/giphy.gif", title: "Robot" },
    { id: "d2", url: "https://media.giphy.com/media/l378pJQF5bVS0VEBq/giphy.gif", title: "Groove" },
    { id: "d3", url: "https://media.giphy.com/media/l2YWvCYy8HqMzS4Gk/giphy.gif", title: "Move" },
    { id: "d4", url: "https://media.giphy.com/media/3oEdva9BUHPIs2SkGk/giphy.gif", title: "Shuffle" },
    { id: "d5", url: "https://media.giphy.com/media/ARSp9TULCrH2c/giphy.gif", title: "Jump" },
    { id: "d6", url: "https://media.giphy.com/media/g9582DNuQppxC/giphy.gif", title: "Vibe" },
  ],
};

// === MOCK VIDEOS ===
const MOCK_VIDEOS = [
  { id: "mock_1", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=1", profile_url: "https://i.pravatar.cc/150?img=1", user_id: "user_sarah", username: "sarah.creates", handle: "sarah.creates", caption: "This sunset was absolutely unreal 🌅 Caught it just in time", likes: 48200, is_liked: false, comments_count: 342, sound_name: "Golden Hour - JVKE", created_at: "2025-01-15T18:30:00Z" },
  { id: "mock_2", video_url: "https://media.w3.org/2010/05/bunny/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=3", profile_url: "https://i.pravatar.cc/150?img=3", user_id: "user_marcus", username: "marcus.cooks", handle: "marcus.cooks", caption: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!", likes: 127400, is_liked: true, comments_count: 1289, sound_name: "original sound - marcus.cooks", created_at: "2025-01-14T12:00:00Z" },
  { id: "mock_3", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", avatar: "https://i.pravatar.cc/150?img=5", profile_url: "https://i.pravatar.cc/150?img=5", user_id: "user_luna", username: "luna.dances", handle: "luna.dances", caption: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?", likes: 89300, is_liked: false, comments_count: 567, sound_name: "Espresso - Sabrina Carpenter", created_at: "2025-01-13T21:15:00Z" },
  { id: "mock_4", video_url: "https://www.w3schools.com/html/mov_bbb.mp4", avatar: "https://i.pravatar.cc/150?img=8", profile_url: "https://i.pravatar.cc/150?img=8", user_id: "user_alex", username: "alex.explores", handle: "alex.explores", caption: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step", likes: 234100, is_liked: false, comments_count: 2103, sound_name: "Run Boy Run - Woodkid", created_at: "2025-01-12T09:45:00Z" },
  { id: "mock_5", video_url: "https://media.w3.org/2010/05/video/movie_300.mp4", avatar: "https://i.pravatar.cc/150?img=11", profile_url: "https://i.pravatar.cc/150?img=11", user_id: "user_mia", username: "mia.art", handle: "mia.art", caption: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing", likes: 67800, is_liked: true, comments_count: 412, sound_name: "Lofi Study Beats - LofiGirl", created_at: "2025-01-11T15:30:00Z" },
  { id: "mock_6", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=12", profile_url: "https://i.pravatar.cc/150?img=12", user_id: "user_jake", username: "jake.tech", handle: "jake.tech", caption: "This AI tool just changed how I edit videos forever 🤯 Link in bio", likes: 156000, is_liked: false, comments_count: 934, sound_name: "original sound - jake.tech", created_at: "2025-01-10T20:00:00Z" },
];

// === MOCK COMMENTS (enhanced) ===
const MOCK_COMMENTS = [
  {
    id: "mc_1", username: "filmfan99", text: "This is absolutely insane!! 🔥🔥 @sarah.creates you killed this one",
    likes: 234, created_at: "2025-01-15T19:00:00Z", isPinned: true,
    reactions: { heart: 234, laugh: 12, fire: 45, wow: 8, sad: 2, clap: 15 },
    image: "https://picsum.photos/seed/comment1/400/300",
    replies: [
      { id: "mr_1", username: "sarah.creates", text: "Thank you so much!! 🥰", likes: 89, created_at: "2025-01-15T19:05:00Z", isOwner: true, reactions: { heart: 89, clap: 12 } },
      { id: "mr_2", username: "dev_omar", text: "Facts only", likes: 15, created_at: "2025-01-15T19:10:00Z", reactions: { fire: 15 } },
    ]
  },
  {
    id: "mc_2", username: "jessica.m", text: "How do you even capture this?? What camera?",
    likes: 89, created_at: "2025-01-15T19:05:00Z",
    reactions: { wow: 45, heart: 30, clap: 14 },
    gif: { id: "g1", url: "https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif", title: "Thumbs Up" },
    replies: [
      { id: "mr_3", username: "camera_nerd", text: "Looks like an iPhone 15 Pro with ProRes", likes: 34, created_at: "2025-01-15T19:08:00Z", reactions: { heart: 20, clap: 14 } },
    ]
  },
  {
    id: "mc_3", username: "dev_omar", text: "Algorithm brought me here and I'm not disappointed",
    likes: 156, created_at: "2025-01-15T19:12:00Z",
    reactions: { heart: 100, fire: 56, clap: 30 },
    replies: []
  },
  {
    id: "mc_4", username: "lily.rose", text: "Okay this is going viral for sure 💯",
    likes: 67, created_at: "2025-01-15T19:20:00Z",
    reactions: { heart: 40, fire: 27 },
    image: "https://picsum.photos/seed/comment4/400/300",
    replies: []
  },
  {
    id: "mc_5", username: "mark.w", text: "Saved this immediately. Need to try this!",
    likes: 45, created_at: "2025-01-15T19:30:00Z",
    reactions: { heart: 30, clap: 15 },
    replies: []
  },
  {
    id: "mc_6", username: "sunny_days", text: "The quality is unreal 👏👏",
    likes: 123, created_at: "2025-01-15T19:45:00Z",
    reactions: { heart: 80, fire: 25, clap: 18 },
    gif: { id: "g6", url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif", title: "Clapping" },
    replies: [
      { id: "mr_4", username: "sarah.creates", text: "Thanks love! Shot on my phone haha", likes: 56, created_at: "2025-01-15T19:50:00Z", isOwner: true, reactions: { heart: 50, laugh: 6 } },
    ]
  },
];

export default function ShortsPage() {
  const navigate = useNavigate();

  // --- Core Video State ---
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [needsTap, setNeedsTap] = useState(true);
  const [videoErrors, setVideoErrors] = useState({});

  // --- Modal State ---
  const [activeModal, setActiveModal] = useState(null);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showVideoMore, setShowVideoMore] = useState(false);
  const [commentMoreMenu, setCommentMoreMenu] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);

  // --- Comment State ---
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentSort, setCommentSort] = useState("top");
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [expandedReplies, setExpandedReplies] = useState({});
  const [userReactions, setUserReactions] = useState({});

  // --- Attachment State ---
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedGif, setSelectedGif] = useState(null);
  const [replyImage, setReplyImage] = useState(null);
  const [replyGif, setReplyGif] = useState(null);

  // --- GIF Picker State ---
  const [gifCategory, setGifCategory] = useState("Trending");
  const [gifSearch, setGifSearch] = useState("");

  // --- Refs ---
  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const touchStartRef = useRef(null);
  const touchCurrentRef = useRef(null);
  const lastTapRef = useRef(0);
  const wheelTimerRef = useRef(null);
  const isMountedRef = useRef(true);
  const imageInputRef = useRef(null);
  const replyImageInputRef = useRef(null);

  const currentVideo = videos[currentIndex];

  // === FETCH VIDEOS ===
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { headers: getAuthHeaders(), timeout: 8000 });
      if (res.data && (res.data.videos || res.data)) {
        const f = res.data.videos || res.data;
        if (Array.isArray(f) && f.length > 0 && f[0].video_url) { setVideos(f); return; }
      }
      await new Promise(r => setTimeout(r, 400));
      setVideos(MOCK_VIDEOS);
    } catch { await new Promise(r => setTimeout(r, 400)); setVideos(MOCK_VIDEOS); }
    finally { if (isMountedRef.current) setLoading(false); }
  }, []);

  useEffect(() => { isMountedRef.current = true; fetchVideos(); return () => { isMountedRef.current = false; }; }, [fetchVideos]);

  // === VIDEO PLAYBACK ===
  const goToProfile = useCallback((userId) => { if (userId && !userId.startsWith("mock_")) navigate(`/viewprofile/${userId}`); }, [navigate]);

  const unlockAndPlay = useCallback(() => {
    setNeedsTap(false);
    const v = videoRefs.current[currentIndex];
    if (v) { v.muted = isMuted; v.play().catch(() => {}); }
  }, [currentIndex, isMuted]);

  const playVideoAtIndex = useCallback((index) => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === index) { video.currentTime = 0; video.muted = needsTap ? true : isMuted; video.play().catch(() => {}); }
      else { video.pause(); video.currentTime = 0; }
    });
  }, [needsTap, isMuted]);

  useEffect(() => { if (videos.length > 0 && !loading && !needsTap) playVideoAtIndex(currentIndex); }, [currentIndex, videos, loading, needsTap, playVideoAtIndex]);
  useEffect(() => { const v = videoRefs.current[currentIndex]; if (v && !needsTap) v.muted = isMuted; }, [isMuted, currentIndex, needsTap]);

  useEffect(() => {
    let raf;
    const update = () => {
      const v = videoRefs.current[currentIndex];
      if (v && v.duration && isFinite(v.duration) && !v.paused) setProgress((v.currentTime / v.duration) * 100);
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  // === SWIPE LOGIC ===
  const handleTouchStart = useCallback((e) => { if (activeModal || isAnimating) return; touchStartRef.current = { y: e.touches[0].clientY, time: Date.now() }; touchCurrentRef.current = { y: e.touches[0].clientY }; }, [activeModal, isAnimating]);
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
    touchStartRef.current = null; touchCurrentRef.current = null;
  }, [currentIndex, videos.length, activeModal, isAnimating]);

  const animateToSlide = useCallback((ni) => {
    setIsAnimating(true);
    setTranslateY((ni > currentIndex ? -1 : 1) * window.innerHeight);
    setTimeout(() => { if (isMountedRef.current) { setCurrentIndex(ni); setTranslateY(0); setIsAnimating(false); setProgress(0); } }, 250);
  }, [currentIndex]);
  const snapBack = useCallback(() => { setIsAnimating(true); setTranslateY(0); setTimeout(() => { if (isMountedRef.current) setIsAnimating(false); }, 250); }, []);

  const handleWheel = useCallback((e) => {
    if (activeModal || isAnimating) return; e.preventDefault(); if (wheelTimerRef.current) return;
    if (Math.abs(e.deltaY) > 50) {
      wheelTimerRef.current = setTimeout(() => {
        wheelTimerRef.current = null;
        if (e.deltaY > 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
        else if (e.deltaY < 0 && currentIndex > 0) animateToSlide(currentIndex - 1);
      }, 150);
    }
  }, [currentIndex, videos.length, activeModal, isAnimating, animateToSlide]);

  useEffect(() => {
    const el = containerRef.current; if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => { el.removeEventListener('wheel', handleWheel); if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current); };
  }, [handleWheel]);

  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    if (needsTap) { unlockAndPlay(); return; }
    const now = Date.now();
    if (now - lastTapRef.current < 300) { lastTapRef.current = 0; handleLike(null, video); }
    else { lastTapRef.current = now; const v = videoRefs.current[currentIndex]; if (v) v.paused ? v.play() : v.pause(); }
  }, [currentIndex, needsTap, unlockAndPlay]);

  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const w = video.is_liked;
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: (v.likes || 0) + (w ? -1 : 1), is_liked: !w } : v));
    if (!video.id.startsWith("mock_")) { try { await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); } catch {} }
  };

  // === COMMENT LOGIC ===
  const fetchComments = async () => {
    if (!currentVideo) return;
    if (currentVideo.id.startsWith("mock_")) { await new Promise(r => setTimeout(r, 200)); setComments(MOCK_COMMENTS); return; }
    try { const res = await axios.get(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { headers: getAuthHeaders(), timeout: 5000 }); setComments(res.data?.comments || MOCK_COMMENTS); } catch { setComments(MOCK_COMMENTS); }
  };
  useEffect(() => { if (activeModal === 'comments') fetchComments(); }, [activeModal]);

  const sortedComments = useCallback(() => {
    const sorted = [...comments];
    const pinned = sorted.filter(c => c.isPinned);
    const rest = sorted.filter(c => !c.isPinned);
    if (commentSort === 'top') rest.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    else rest.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [...pinned, ...rest];
  }, [comments, commentSort]);

  const postComment = async () => {
    if ((!commentText.trim() && !selectedImage && !selectedGif) || !currentVideo) return;
    const c = {
      id: `cmt_${Date.now()}`, username: "You", text: commentText,
      likes: 0, created_at: new Date().toISOString(), isOwner: true,
      reactions: {}, image: selectedImage?.url || null, gif: selectedGif || null, replies: []
    };
    setComments(prev => [c, ...prev]);
    setCommentText(""); setSelectedImage(null); setSelectedGif(null);
    if (!currentVideo.id.startsWith("mock_")) { try { await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() }); } catch {} }
  };

  const postReply = async (parentId) => {
    if ((!replyText.trim() && !replyImage && !replyGif) || !parentId) return;
    const r = {
      id: `rep_${Date.now()}`, username: "You", text: replyText,
      likes: 0, created_at: new Date().toISOString(), isOwner: true,
      reactions: {}, image: replyImage?.url || null, gif: replyGif || null
    };
    setComments(prev => prev.map(c => c.id === parentId ? { ...c, replies: [...(c.replies || []), r] } : c));
    setReplyText(""); setReplyingTo(null); setReplyImage(null); setReplyGif(null);
    setExpandedReplies(prev => ({ ...prev, [parentId]: true }));
  };

  const toggleReaction = (commentId, replyId, reactionKey) => {
    const rk = `${commentId}-${replyId || 'main'}-${reactionKey}`;
    setUserReactions(prev => {
      const next = { ...prev, [rk]: !prev[rk] };
      if (!replyId) {
        setComments(cs => cs.map(c => {
          if (c.id !== commentId) return c;
          const r = { ...(c.reactions || {}) };
          r[reactionKey] = (r[reactionKey] || 0) + (next[rk] ? 1 : -1);
          return { ...c, reactions: r };
        }));
      } else {
        setComments(cs => cs.map(c => {
          if (c.id !== commentId) return c;
          return { ...c, replies: (c.replies || []).map(r => {
            if (r.id !== replyId) return r;
            const r2 = { ...(r.reactions || {}) };
            r2[reactionKey] = (r2[reactionKey] || 0) + (next[rk] ? 1 : -1);
            return { ...r, reactions: r2 };
          })};
        }));
      }
      return next;
    });
  };

  const deleteComment = (commentId, replyId) => {
    if (!replyId) setComments(prev => prev.filter(c => c.id !== commentId));
    else setComments(prev => prev.map(c => c.id === commentId ? { ...c, replies: (c.replies || []).filter(r => r.id !== replyId) } : c));
    setCommentMoreMenu(null);
  };

  const togglePinComment = (commentId) => {
    setComments(prev => prev.map(c => c.id === commentId ? { ...c, isPinned: !c.isPinned } : c));
    setCommentMoreMenu(null);
  };

  // === IMAGE HANDLING ===
  const handleImageSelect = (e, isReply = false) => {
    const file = e.target.files[0]; if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) return;
    const url = URL.createObjectURL(file);
    if (isReply) setReplyImage({ file, url }); else setSelectedImage({ file, url });
    e.target.value = '';
  };

  // === GIF LOGIC ===
  const filteredGifs = (() => {
    if (gifSearch) return Object.values(GIF_DATA).flat().filter(g => g.title.toLowerCase().includes(gifSearch.toLowerCase()));
    return GIF_DATA[gifCategory] || [];
  })();

  // === HIGHLIGHT MENTIONS ===
  const renderText = (text) => {
    if (!text) return null;
    const parts = text.split(/(@\w+)/g);
    return parts.map((part, i) => part.startsWith('@') ? <span key={i} style={{ color: 'var(--accent-color)', fontWeight: 600 }}>{part}</span> : part);
  };

  // === REACTION TOTAL ===
  const reactionTotal = (reactions) => reactions ? Object.values(reactions).reduce((a, b) => a + (b || 0), 0) : 0;

  // === RENDER: COMMENT ITEM ===
  const renderComment = (c, isReply = false) => {
    const rk = (key) => `${c.id}-${isReply ? c.id : 'main'}-${key}`;
    return (
      <div className={`flex gap-2.5 ${isReply ? 'ml-10 mt-3' : 'mb-4'}`} style={{ opacity: 0, animation: `slideUp 0.35s ease-out forwards` }}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden" style={{ background: 'var(--bg-tertiary)' }}>
          {c.username?.[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="text-mintza-muted text-[11px] font-semibold">{renderText(`@${c.username}`)}</span>
            <span className="text-mintza-dim text-[10px]">{timeAgo(c.created_at)}</span>
            {c.isPinned && !isReply && (
              <span className="flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)]" style={{ background: 'var(--accent-glow)', color: 'var(--accent-color)' }}>
                <Pin size={8} /> Pinned
              </span>
            )}
            {c.isOwner && (
              <span className="text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>Creator</span>
            )}
            <button className="ml-auto p-0.5 rounded-full hover:bg-mintza-secondary/30 transition-colors" style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }} onClick={() => setCommentMoreMenu(c.id)}>
              <MoreHorizontal size={14} />
            </button>
          </div>

          {/* Text */}
          <p className="text-mintza-text text-[13px] leading-snug break-words mb-1">{renderText(c.text)}</p>

          {/* Image Attachment */}
          {c.image && (
            <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden cursor-pointer max-w-[240px]" onClick={() => setLightboxImage(c.image)}>
              <img src={c.image} alt="" className="w-full h-auto object-cover rounded-[var(--radius-md)] hover:opacity-90 transition-opacity" style={{ maxHeight: 180 }} />
            </div>
          )}

          {/* GIF Attachment */}
          {c.gif && (
            <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden max-w-[200px]" style={{ border: '1px solid var(--border-color)' }}>
              <img src={c.gif.url} alt={c.gif.title} className="w-full h-auto object-cover rounded-[var(--radius-md)]" style={{ maxHeight: 140 }} />
              <div className="flex items-center gap-1 px-2 py-1" style={{ background: 'var(--bg-tertiary)' }}>
                <Gif size={10} style={{ color: 'var(--text-muted)' }} />
                <span className="text-[9px] text-mintza-dim">GIF</span>
              </div>
            </div>
          )}

          {/* Reactions Bar */}
          {c.reactions && reactionTotal(c.reactions) > 0 && (
            <div className="flex items-center gap-0.5 mt-1 mb-1 flex-wrap">
              {REACTION_EMOJIS.map(re => {
                const count = c.reactions[re.key] || 0;
                if (count <= 0) return null;
                const isActive = userReactions[rk(re.key)];
                return (
                  <button key={re.key} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer border-none" style={{
                    background: isActive ? 'var(--accent-glow)' : 'color-mix(in srgb, var(--bg-tertiary) 60%, transparent)',
                    border: isActive ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                    transform: isActive ? 'scale(1.05)' : 'scale(1)'
                  }} onClick={() => toggleReaction(isReply ? c.parentId || comments.find(x => x.replies?.includes(c))?.id : c.id, isReply ? c.id : null, re.key)}>
                    <span>{re.emoji}</span>
                    <span className="text-[9px] font-medium" style={{ color: isActive ? 'var(--accent-color)' : 'var(--text-muted)' }}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-4 mt-1">
            <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => toggleReaction(isReply ? comments.find(x => x.replies?.includes(c))?.id : c.id, isReply ? c.id : null, 'heart')}>
              <Heart size={11} fill={userReactions[rk('heart')] ? 'currentColor' : 'none'} className={userReactions[rk('heart')] ? 'text-[var(--danger-color)]' : ''} />
              <span>{c.likes > 0 ? formatCount(c.likes) : ''}</span>
            </button>
            {!isReply && (
              <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => { setReplyingTo(c.id); setReplyText(''); setReplyImage(null); setReplyGif(null); }}>
                <Reply size={11} /> Reply
              </button>
            )}
            <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => { navigator.clipboard?.writeText(c.text); }}>
              <Copy size={11} />
            </button>
          </div>

          {/* Reply count toggle */}
          {!isReply && c.replies && c.replies.length > 0 && (
            <button className="flex items-center gap-1 text-mintza-accent text-[11px] font-medium mt-2 p-0 bg-transparent border-none cursor-pointer" onClick={() => setExpandedReplies(prev => ({ ...prev, [c.id]: !prev[c.id] }))}>
              {expandedReplies[c.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {c.replies.length} {c.replies.length === 1 ? 'reply' : 'replies'}
            </button>
          )}

          {/* Inline Reply Input */}
          {!isReply && replyingTo === c.id && (
            <div className="mt-2 p-2 rounded-[var(--radius-md)]" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] text-mintza-muted">Replying to <strong className="text-mintza-text">@{c.username}</strong></span>
                <button className="ml-auto text-mintza-dim cursor-pointer p-0 bg-transparent border-none" onClick={() => { setReplyingTo(null); setReplyImage(null); setReplyGif(null); }}><X size={12} /></button>
              </div>
              {replyImage && (
                <div className="relative mb-2 inline-block">
                  <img src={replyImage.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" />
                  <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: 'var(--danger-color)', border: 'none', cursor: 'pointer' }} onClick={() => setReplyImage(null)}><X size={10} /></button>
                </div>
              )}
              {replyGif && (
                <div className="relative mb-2 inline-block">
                  <img src={replyGif.url} alt="" className="h-14 rounded-[var(--radius-sm)] object-cover" style={{ border: '1px solid var(--border-color)' }} />
                  <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: 'var(--danger-color)', border: 'none', cursor: 'pointer' }} onClick={() => setReplyGif(null)}><X size={10} /></button>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }} onClick={() => replyImageInputRef.current?.click()}><Image size={16} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }} onClick={() => setShowGifPicker('reply')}><Gif size={16} /></button>
                <input className="flex-1 bg-transparent border-none text-mintza-text text-[12px] outline-none placeholder-mintza-muted" style={{ padding: '4px 0', minWidth: 0, width: '100%' }} placeholder="Write a reply..." value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === 'Enter' && postReply(c.id)} />
                <button className="w-7 h-7 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all" style={replyText.trim() || replyImage || replyGif ? { background: 'var(--accent-color)', color: '#fff' } : { background: 'var(--bg-hover)', color: 'var(--text-dim)' }} onClick={() => postReply(c.id)}><Send size={12} /></button>
              </div>
              <input type="file" ref={replyImageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, true)} />
            </div>
          )}

          {/* Expanded Replies */}
          {!isReply && expandedReplies[c.id] && c.replies?.map(r => renderComment({ ...r, parentId: c.id }, true))}
        </div>
      </div>
    );
  };

  // === RENDER: ATTACHMENT PREVIEW BAR ===
  const renderAttachmentBar = (image, gif, clearImage, clearGif) => {
    if (!image && !gif) return null;
    return (
      <div className="flex gap-2 mb-2">
        {image && (
          <div className="relative">
            <img src={image.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" style={{ border: '1px solid var(--border-color)' }} />
            <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: 'var(--danger-color)', border: 'none', cursor: 'pointer', fontSize: 10 }} onClick={clearImage}><X size={10} /></button>
          </div>
        )}
        {gif && (
          <div className="relative">
            <img src={gif.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" style={{ border: '1px solid var(--border-color)' }} />
            <div className="absolute bottom-0.5 left-0.5 flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] text-white" style={{ background: 'rgba(0,0,0,0.7)' }}><Gif size={7} />GIF</div>
            <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: 'var(--danger-color)', border: 'none', cursor: 'pointer', fontSize: 10 }} onClick={clearGif}><X size={10} /></button>
          </div>
        )}
      </div>
    );
  };

  // === LOADING / EMPTY ===
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-mintza-dark text-mintza-text">
        <div className="flex flex-col items-center gap-4"><Loader2 className="animate-spin w-10 h-10 text-mintza-accent" /><p className="text-mintza-muted text-sm">Loading feed...</p></div>
      </div>
    );
  }
  if (!loading && videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-mintza-dark text-mintza-text px-8 text-center">
        <Video size={48} className="text-mintza-muted mb-4" /><h2 className="text-xl font-bold mb-2">No Videos Found</h2>
        <p className="text-mintza-muted text-sm">No videos available right now.</p>
        <button onClick={() => navigate('/upload')} className="mt-6 px-6 py-2.5 rounded-[var(--radius-full)] font-semibold text-white transition-all hover:scale-105 active:scale-95" style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--shadow-glow)' }}>Upload First Video</button>
      </div>
    );
  }

  // === MAIN RENDER ===
  return (
    <div className="fixed inset-0 bg-mintza-dark overflow-hidden select-none font-sans">
      <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, false)} />

      {/* === VIEWPORT === */}
      <div ref={containerRef} className="absolute inset-0 overflow-hidden" style={{ zIndex: 'var(--z-base)' }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        <div className="h-full will-change-transform" style={{ transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`, transition: isAnimating ? 'transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none' }}>
          {videos.map((video, idx) => (
            <div key={video.id} className="relative w-full bg-mintza-secondary overflow-hidden" style={{ height: '100dvh' }}>
              {!videoErrors[idx] ? (
                <video ref={el => { videoRefs.current[idx] = el; }} src={video.video_url} loop playsInline muted={needsTap ? true : isMuted} preload="auto" className="absolute inset-0 w-full h-full object-cover block" onClick={e => handleVideoTap(e, video)} onError={() => setVideoErrors(p => ({ ...p, [idx]: true }))} />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-mintza-secondary text-mintza-muted gap-3"><Video size={40} className="opacity-30" /><span className="text-xs opacity-60">Video unavailable</span></div>
              )}
              <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none" style={{ zIndex: 5, background: 'linear-gradient(to bottom, color-mix(in srgb, var(--bg-primary) 60%, transparent), transparent)' }} />
              <div className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{ zIndex: 5, background: 'linear-gradient(to top, color-mix(in srgb, var(--bg-primary) 85%, transparent) 0%, color-mix(in srgb, var(--bg-primary) 30%, transparent) 50%, transparent 100%)', height: '55%' }} />
              {idx === currentIndex && <div className="absolute left-0 right-0 h-[2px]" style={{ bottom: 'var(--bottom-nav-height)', background: 'color-mix(in srgb, var(--text-primary) 15%, transparent)', zIndex: 'var(--z-sticky)' }}><div className="h-full rounded-sm" style={{ width: `${progress}%`, background: 'var(--accent-color)', transition: 'width 0.1s linear' }} /></div>}
              {idx === currentIndex && needsTap && (
                <div className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer" style={{ zIndex: 30, background: 'color-mix(in srgb, var(--bg-primary) 30%, transparent)' }} onClick={unlockAndPlay}>
                  <div className="glass w-20 h-20 rounded-full flex items-center justify-center mb-4 hover:scale-105 transition-transform" style={{ border: '1px solid var(--border-color)' }}><Play size={36} className="text-mintza-text ml-1" fill="currentColor" /></div>
                  <span className="text-mintza-text text-sm font-medium" style={{ opacity: 0.8 }}>Tap to play</span>
                </div>
              )}
              {/* Sidebar */}
              <div className="absolute right-2.5 flex flex-col items-center gap-5" style={{ bottom: 'calc(var(--bottom-nav-height) + 60px)', zIndex: 10 }}>
                <div className="flex flex-col items-center mb-1"><div className="relative mb-1.5"><img src={video.avatar || video.profile_url || "https://via.placeholder.com/150"} className="w-11 h-11 rounded-full object-cover cursor-pointer hover:scale-105 transition-transform" style={{ border: '2px solid var(--text-primary)' }} alt="" onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }} />{!video.id.startsWith("mock_") && <button className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white cursor-pointer hover:scale-110 transition-transform" style={{ background: 'var(--accent-color)', border: '2px solid var(--bg-primary)' }} onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }}><UserPlus size={10} /></button>}</div></div>
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={e => handleLike(e, video)}><Heart size={30} className={`drop-shadow-lg hover:scale-110 transition-transform ${video.is_liked ? 'text-[var(--danger-color)]' : 'text-mintza-text'}`} fill={video.is_liked ? 'currentColor' : 'none'} style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }} /><span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.likes)}</span></button>
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => setActiveModal('comments')}><MessageCircle size={30} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }} /><span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.comments_count || 0)}</span></button>
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => setActiveModal('share')}><Share2 size={30} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }} /><span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">Share</span></button>
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => setShowVideoMore(true)}><Bookmark size={28} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }} /><span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">Save</span></button>
              </div>
              {/* Info */}
              <div className="absolute left-3 right-20" style={{ bottom: 'calc(var(--bottom-nav-height) + 16px)', zIndex: 10, textShadow: '0 1px 3px color-mix(in srgb, var(--bg-primary) 70%, transparent)' }}>
                <h3 className="text-[15px] font-bold mb-1.5 cursor-pointer hover:underline underline-offset-2 text-mintza-text" onClick={() => goToProfile(video.user_id)}>@{video.username || video.handle}</h3>
                <p className="text-[13px] leading-snug mb-2.5 line-clamp-2 text-mintza-text">{video.caption || video.description}</p>
                <div className="flex items-center gap-2 text-[12px] text-mintza-text"><Music size={13} /><span className="truncate max-w-[200px]">{video.sound_name || 'Original Sound'}</span></div>
              </div>
              {video.id.startsWith("mock_") && <div className="glass absolute top-[56px] left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-full)] text-[10px] text-mintza-muted" style={{ zIndex: 20, border: '1px solid var(--border-color)' }}><Video size={9} /><span>Preview</span></div>}
              {idx === currentIndex && videos.length > 0 && <div className="glass absolute top-[56px] left-1/2 -translate-x-1/2 text-[11px] px-3 py-1 rounded-[var(--radius-full)] tabular-nums" style={{ zIndex: 20, border: '1px solid var(--border-color)' }}><span className="text-mintza-text font-bold">{currentIndex + 1}</span><span className="text-mintza-dim mx-0.5">/</span><span className="text-mintza-muted">{videos.length}</span></div>}
              <button className="glass absolute top-[56px] right-4 w-9 h-9 rounded-full flex items-center justify-center text-mintza-text cursor-pointer hover:scale-105 active:scale-90 transition-all" style={{ zIndex: 20, border: '1px solid var(--border-color)' }} onClick={e => { e.stopPropagation(); setIsMuted(!isMuted); }}>{isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            </div>
          ))}
        </div>
      </div>

      {/* === BOTTOM NAV === */}
      <nav className="absolute bottom-0 left-0 right-0 flex justify-around items-center" style={{ height: 'var(--bottom-nav-height)', background: 'linear-gradient(to top, color-mix(in srgb, var(--bg-primary) 95%, transparent) 60%, transparent)', zIndex: 'var(--z-sticky)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {[[Home, "Home", "/"], [Radio, "Live", "/lives"], [MessageSquare, "Messages", "/messages"], [User, "Profile", "/profile"]].map(([Icon, label, to], i) => (
          <Link key={to} to={to} className="flex flex-col items-center justify-center text-mintza-muted text-[10px] gap-0.5 w-12 hover:text-mintza-text transition-colors no-underline"><Icon size={22} /><span>{label}</span></Link>
        ))}
        <div className="relative -bottom-[18px]"><Link to="/uploads" className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center no-underline hover:scale-105 active:scale-95 transition-transform" style={{ background: 'var(--accent-gradient)', boxShadow: 'var(--shadow-glow)' }}><Upload size={22} className="text-white" /></Link></div>
      </nav>

      {/* === COMMENTS MODAL === */}
      {activeModal === 'comments' && (
        <div className="modal-backdrop" style={{ alignItems: 'flex-end', padding: 0 }} onClick={() => { setActiveModal(null); setReplyingTo(null); setCommentMoreMenu(null); }}>
          <div className="modal-bottom-sheet max-w-[500px] mx-auto flex flex-col" style={{ maxHeight: '80vh' }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between shrink-0" style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <span className="text-mintza-text text-[14px] font-bold">{formatCount(currentVideo?.comments_count || 0)} comments</span>
                <div className="flex rounded-[var(--radius-full)] overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                  {['top', 'newest'].map(s => (
                    <button key={s} className="px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors" style={{ background: commentSort === s ? 'var(--accent-glow)' : 'transparent', color: commentSort === s ? 'var(--accent-color)' : 'var(--text-muted)', border: 'none', borderRight: s === 'top' ? '1px solid var(--border-color)' : 'none' }} onClick={() => setCommentSort(s)}>{s === 'top' ? 'Top' : 'Newest'}</button>
                  ))}
                </div>
              </div>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => { setActiveModal(null); setReplyingTo(null); }}><X size={18} /></button>
            </div>
            {/* List */}
            <div className="flex-1 overflow-y-auto no-scrollbar" style={{ padding: '12px 16px' }}>
              {sortedComments().length > 0 ? sortedComments().map(c => renderComment(c)) : (
                <div className="flex flex-col items-center justify-center h-40 text-mintza-muted text-sm gap-2"><MessageCircle size={30} className="opacity-20" /><p>No comments yet.</p><p className="text-[11px] opacity-50">Be the first!</p></div>
              )}
            </div>
            {/* Input */}
            <div className="shrink-0" style={{ padding: '10px 12px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}>
              {renderAttachmentBar(selectedImage, selectedGif, () => setSelectedImage(null), () => setSelectedGif(null))}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }} onClick={() => imageInputRef.current?.click()}><Image size={18} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)' }} onClick={() => setShowGifPicker('comment')}><Gif size={18} /></button>
                <Smile size={18} className="text-mintza-muted shrink-0 cursor-pointer" />
                <input className="flex-1 bg-mintza-secondary/10 border-none rounded-[var(--radius-full)] px-4 py-2.5 text-[13px] text-mintza-text outline-none placeholder-mintza-muted transition-colors" placeholder="Add comment..." value={commentText} onChange={e => setCommentText(e.target.value)} onKeyDown={e => e.key === 'Enter' && postComment()} />
                <button className="w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all" style={commentText.trim() || selectedImage || selectedGif ? { background: 'var(--accent-color)', color: '#fff', transform: 'scale(1.05)' } : { background: 'var(--bg-tertiary)', color: 'var(--text-dim)' }} onClick={postComment}><Send size={15} /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === SHARE MODAL === */}
      {activeModal === 'share' && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-content w-[90%] max-w-[380px] p-5" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-1"><h3 className="text-mintza-text text-[15px] font-bold">Share to</h3><button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setActiveModal(null)}><X size={18} /></button></div>
            <div className="grid grid-cols-4 gap-3 mt-5">
              {[
                { name: 'Copy Link', icon: '🔗', bg: 'var(--text-muted)' },
                { name: 'WhatsApp', icon: '💬', bg: '#25D366' },
                { name: 'Instagram', icon: '📷', bg: '#E1306C' },
                { name: 'Twitter', icon: '🐦', bg: '#1DA1F2' },
                { name: 'Facebook', icon: '📘', bg: '#1877F2' },
                { name: 'Messenger', icon: '✈️', bg: '#0084FF' },
                { name: 'Telegram', icon: '✈️', bg: '#0088cc' },
                { name: 'SMS', icon: '💬', bg: '#34C759' },
              ].map((app, i) => (
                <button key={i} className="flex flex-col items-center gap-1.5 bg-transparent border-none text-mintza-text cursor-pointer p-1 hover:scale-105 active:scale-95 transition-transform" onClick={() => { if (app.name === 'Copy Link') navigator.clipboard?.writeText(window.location.href); setActiveModal(null); }}>
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-lg" style={{ background: `color-mix(in srgb, ${app.bg} 15%, transparent)` }}>{app.icon}</div>
                  <span className="text-[9px] text-mintza-muted">{app.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 pt-4 flex flex-col gap-1" style={{ borderTop: '1px solid var(--border-color)' }}>
              {[
                { icon: Bookmark, label: 'Save Video', color: 'var(--accent-color)' },
                { icon: Scissors, label: 'Create Duet', color: 'var(--info-color)' },
                { icon: Zap, label: 'Create Reaction', color: 'var(--warning-color)' },
                { icon: Flag, label: 'Report', color: 'var(--danger-color)' },
              ].map((item, i) => (
                <button key={i} className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => setActiveModal(null)}>
                  <item.icon size={18} style={{ color: item.color }} />
                  <span className="text-[13px]">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === GIF PICKER MODAL === */}
      {showGifPicker && (
        <div className="modal-backdrop" onClick={() => setShowGifPicker(null)}>
          <div className="modal-bottom-sheet max-w-[500px] mx-auto flex flex-col" style={{ maxHeight: '75vh' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 shrink-0" style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)' }}>
              <div className="flex-1 flex items-center gap-2 rounded-[var(--radius-full)] px-3 py-2" style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}>
                <span className="text-mintza-dim text-sm">🔍</span>
                <input className="flex-1 bg-transparent border-none text-mintza-text text-[13px] outline-none placeholder-mintza-muted" style={{ padding: 0, minWidth: 0, width: '100%' }} placeholder="Search GIFs..." value={gifSearch} onChange={e => setGifSearch(e.target.value)} autoFocus />
                {gifSearch && <button className="text-mintza-dim cursor-pointer p-0 bg-transparent border-none" onClick={() => setGifSearch('')}><X size={14} /></button>}
              </div>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setShowGifPicker(null)}><X size={18} /></button>
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar shrink-0" style={{ padding: '8px 12px' }}>
              {GIF_CATEGORIES.map(cat => (
                <button key={cat} className="px-3 py-1.5 rounded-[var(--radius-full)] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0" style={{ background: gifCategory === cat && !gifSearch ? 'var(--accent-glow)' : 'var(--bg-tertiary)', color: gifCategory === cat && !gifSearch ? 'var(--accent-color)' : 'var(--text-muted)', border: '1px solid', borderColor: gifCategory === cat && !gifSearch ? 'var(--accent-color)' : 'var(--border-color)' }} onClick={() => { setGifCategory(cat); setGifSearch(''); }}>{cat}</button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-3 gap-1.5" style={{ padding: '8px 12px 16px' }}>
              {filteredGifs.map(g => (
                <button key={g.id} className="rounded-[var(--radius-md)] overflow-hidden cursor-pointer hover:opacity-80 active:scale-95 transition-all relative" style={{ background: 'var(--bg-tertiary)', border: (showGifPicker === 'comment' ? selectedGif?.id : replyGif?.id) === g.id ? '2px solid var(--accent-color)' : '2px solid transparent' }} onClick={() => {
                  if (showGifPicker === 'comment') setSelectedGif(g);
                  else setReplyGif(g);
                  setShowGifPicker(null);
                }}>
                  <img src={g.url} alt={g.title} className="w-full h-auto object-cover" style={{ minHeight: 80, maxHeight: 120 }} loading="lazy" />
                  {(showGifPicker === 'comment' ? selectedGif?.id : replyGif?.id) === g.id && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: 'var(--accent-color)' }}><span style={{ fontSize: 10 }}>✓</span></div>
                  )}
                </button>
              ))}
              {filteredGifs.length === 0 && <div className="col-span-3 flex flex-col items-center justify-center py-12 text-mintza-muted gap-2"><Gif size={32} className="opacity-20" /><p className="text-sm">No GIFs found</p></div>}
            </div>
          </div>
        </div>
      )}

      {/* === COMMENT MORE MENU === */}
      {commentMoreMenu && (
        <div className="modal-backdrop" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setCommentMoreMenu(null)}>
          <div className="modal-bottom-sheet max-w-[400px] mx-auto" style={{ borderRadius: 'var(--radius-2xl) var(--radius-2xl) 0 0' }} onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-1" style={{ background: 'var(--border-color)' }} />
            <div className="flex flex-col py-2">
              {[
                { icon: Pin, label: 'Pin Comment', action: () => togglePinComment(commentMoreMenu), show: true },
                { icon: Copy, label: 'Copy Text', action: () => { const c = comments.find(x => x.id === commentMoreMenu); if (c) navigator.clipboard?.writeText(c.text); setCommentMoreMenu(null); }, show: true },
                { icon: Share2, label: 'Share', action: () => { setCommentMoreMenu(null); }, show: true },
                { icon: Flag, label: 'Report', action: () => setCommentMoreMenu(null), show: true, danger: true },
                { icon: Trash2, label: 'Delete', action: () => deleteComment(commentMoreMenu), show: true, danger: true },
              ].filter(x => x.show).map((item, i) => (
                <button key={i} className="flex items-center gap-3 w-full px-5 py-3 bg-transparent border-none cursor-pointer text-left transition-colors" style={{ color: item.danger ? 'var(--danger-color)' : 'var(--text-primary)' }} onClick={item.action}>
                  <item.icon size={18} />
                  <span className="text-[14px] font-medium">{item.label}</span>
                </button>
              ))}
            </div>
            <button className="w-full py-4 text-center text-mintza-muted text-[14px] font-medium cursor-pointer bg-transparent border-none" style={{ borderTop: '1px solid var(--border-color)' }} onClick={() => setCommentMoreMenu(null)}>Cancel</button>
          </div>
        </div>
      )}

      {/* === VIDEO MORE OPTIONS === */}
      {showVideoMore && (
        <div className="modal-backdrop" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setShowVideoMore(false)}>
          <div className="modal-bottom-sheet max-w-[400px] mx-auto" style={{ borderRadius: 'var(--radius-2xl) var(--radius-2xl) 0 0' }} onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full mx-auto mt-3 mb-1" style={{ background: 'var(--border-color)' }} />
            <div className="flex flex-col py-2">
              {[
                { icon: Bookmark, label: 'Save Video' },
                { icon: Copy, label: 'Copy Link', action: () => navigator.clipboard?.writeText(window.location.href) },
                { icon: Scissors, label: 'Create Duet' },
                { icon: Zap, label: 'Create Reaction' },
                { icon: Flag, label: 'Not Interested' },
                { icon: Flag, label: 'Report Video', danger: true },
              ].map((item, i) => (
                <button key={i} className="flex items-center gap-3 w-full px-5 py-3 bg-transparent border-none cursor-pointer text-left transition-colors" style={{ color: item.danger ? 'var(--danger-color)' : 'var(--text-primary)' }} onClick={() => { item.action?.(); setShowVideoMore(false); }}>
                  <item.icon size={18} />
                  <span className="text-[14px] font-medium">{item.label}</span>
                </button>
              ))}
            </div>
            <button className="w-full py-4 text-center text-mintza-muted text-[14px] font-medium cursor-pointer bg-transparent border-none" style={{ borderTop: '1px solid var(--border-color)' }} onClick={() => setShowVideoMore(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* === IMAGE LIGHTBOX === */}
      {lightboxImage && (
        <div className="fixed inset-0 flex items-center justify-center" style={{ zIndex: 'var(--z-modal)', background: 'rgba(0,0,0,0.92)' }} onClick={() => setLightboxImage(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center text-white cursor-pointer" style={{ background: 'rgba(255,255,255,0.15)', border: 'none', zIndex: 10 }} onClick={() => setLightboxImage(null)}><X size={20} /></button>
          <img src={lightboxImage} alt="" className="max-w-[92vw] max-h-[85vh] object-contain rounded-[var(--radius-md)]" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

const formatCount = (n) => { if (!n) return '0'; if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'; return n.toString(); };
const timeAgo = (d) => { if (!d) return ''; const s = (Date.now() - new Date(d).getTime()) / 1000; if (s < 60) return 'now'; if (s < 3600) return `${Math.floor(s / 60)}m`; if (s < 86400) return `${Math.floor(s / 3600)}h`; if (s < 604800) return `${Math.floor(s / 86400)}d`; return `${Math.floor(s / 604800)}w`; };
