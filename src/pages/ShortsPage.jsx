import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Heart, MessageCircle, Share2, Music, X, Send, Smile, UserPlus,
  Volume2, VolumeX, Loader2, Video, Home, Radio, MessageSquare,
  Upload, User, Play, Image, Film, Pin, Flag, Trash2, Copy,
  Bookmark, Scissors, Zap, ChevronDown, ChevronUp, MoreHorizontal,
  Reply, Repeat, Download, Users, QrCode, Link2, Mail, Phone
} from "lucide-react";

// ============================================================
// CONFIG
// ============================================================
const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
};
const getShareUrl = (videoId) => {
  if (!videoId || videoId.startsWith("mock_")) return window.location.href;
  return `${window.location.origin}/video/${videoId}`;
};

// ============================================================
// HELPERS
// ============================================================
const formatCount = (n) => {
  if (!n || n <= 0) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toString();
};
const timeAgo = (dateStr) => {
  if (!dateStr) return "";
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return Math.floor(s / 60) + "m";
  if (s < 86400) return Math.floor(s / 3600) + "h";
  if (s < 2592000) return Math.floor(s / 86400) + "d";
  return Math.floor(s / 2592000) + "mo";
};
const REMIX_LABELS = {
  duet: "Duet with",
  reaction: "Reaction to",
  stitch: "Stitch from",
};
const REMIX_COLORS = {
  duet: "var(--info-color)",
  reaction: "var(--warning-color)",
  stitch: "var(--accent-color)",
};

// ============================================================
// CONSTANTS & MOCK DATA
// ============================================================
const REACTION_EMOJIS = [
  { key: "heart", emoji: "❤️" },
  { key: "laugh", emoji: "😂" },
  { key: "fire", emoji: "🔥" },
  { key: "wow", emoji: "😮" },
  { key: "sad", emoji: "😢" },
  { key: "clap", emoji: "👏" },
];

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

const MOCK_FRIENDS = [
  { id: "fr1", username: "jessica.m", avatar: "https://i.pravatar.cc/150?img=5" },
  { id: "fr2", username: "mark.w", avatar: "https://i.pravatar.cc/150?img=7" },
  { id: "fr3", username: "lily.rose", avatar: "https://i.pravatar.cc/150?img=9" },
  { id: "fr4", username: "dev_omar", avatar: "https://i.pravatar.cc/150?img=12" },
  { id: "fr5", username: "sunny_days", avatar: "https://i.pravatar.cc/150?img=20" },
  { id: "fr6", username: "filmfan99", avatar: "https://i.pravatar.cc/150?img=15" },
];

const MOCK_COMMUNITIES = [
  { id: "cm1", name: "Cooking Lovers", members: "12.4K", icon: "🍳" },
  { id: "cm2", name: "Dance Challenges", members: "45.2K", icon: "💃" },
  { id: "cm3", name: "Tech Reviews", members: "8.1K", icon: "📱" },
  { id: "cm4", name: "Art & Creativity", members: "23.7K", icon: "🎨" },
];

const MOCK_VIDEOS = [
  { id: "mock_1", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=1", profile_url: "https://i.pravatar.cc/150?img=1", user_id: "user_sarah", username: "sarah.creates", handle: "sarah.creates", caption: "This sunset was absolutely unreal 🌅 Caught it just in time", likes: 48200, is_liked: false, comments_count: 342, shares: 89, saves: 234, reposts: 56, sound_name: "Golden Hour - JVKE", created_at: "2025-01-15T18:30:00Z", type: "original", parent_video_id: null, allow_duets: true, allow_reactions: true, allow_stitch: true, allow_download: true, allow_comments: true },
  { id: "mock_2", video_url: "https://media.w3.org/2010/05/bunny/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=3", profile_url: "https://i.pravatar.cc/150?img=3", user_id: "user_marcus", username: "marcus.cooks", handle: "marcus.cooks", caption: "60 second ramen that tastes like it took 3 hours 🍜 Recipe in bio!", likes: 127400, is_liked: true, comments_count: 1289, shares: 2341, saves: 5670, reposts: 890, sound_name: "original sound - marcus.cooks", created_at: "2025-01-14T12:00:00Z", type: "original", parent_video_id: null, allow_duets: true, allow_reactions: true, allow_stitch: false, allow_download: true, allow_comments: true },
  { id: "mock_3", video_url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", avatar: "https://i.pravatar.cc/150?img=5", profile_url: "https://i.pravatar.cc/150?img=5", user_id: "user_luna", username: "luna.dances", handle: "luna.dances", caption: "Learned this combo in 2 days 💃🔥 Who wants a tutorial?", likes: 89300, is_liked: false, comments_count: 567, shares: 432, saves: 1230, reposts: 345, sound_name: "Espresso - Sabrina Carpenter", created_at: "2025-01-13T21:15:00Z", type: "duet", parent_video_id: "orig_abc", parent_username: "dance.master", allow_duets: true, allow_reactions: true, allow_stitch: true, allow_download: true, allow_comments: true },
  { id: "mock_4", video_url: "https://www.w3schools.com/html/mov_bbb.mp4", avatar: "https://i.pravatar.cc/150?img=8", profile_url: "https://i.pravatar.cc/150?img=8", user_id: "user_alex", username: "alex.explores", handle: "alex.explores", caption: "Found this hidden spot after 4 hours of hiking 🏔️ Worth every step", likes: 234100, is_liked: false, comments_count: 2103, shares: 5670, saves: 12340, reposts: 2340, sound_name: "Run Boy Run - Woodkid", created_at: "2025-01-12T09:45:00Z", type: "original", parent_video_id: null, allow_duets: false, allow_reactions: true, allow_stitch: true, allow_download: false, allow_comments: true },
  { id: "mock_5", video_url: "https://media.w3.org/2010/05/video/movie_300.mp4", avatar: "https://i.pravatar.cc/150?img=11", profile_url: "https://i.pravatar.cc/150?img=11", user_id: "user_mia", username: "mia.art", handle: "mia.art", caption: "Painting with coffee instead of watercolors ☕🎨 The smell is amazing", likes: 67800, is_liked: true, comments_count: 412, shares: 189, saves: 890, reposts: 123, sound_name: "Lofi Study Beats - LofiGirl", created_at: "2025-01-11T15:30:00Z", type: "reaction", parent_video_id: "orig_xyz", parent_username: "art.inspo", allow_duets: true, allow_reactions: true, allow_stitch: true, allow_download: true, allow_comments: true },
  { id: "mock_6", video_url: "https://media.w3.org/2010/05/sintel/trailer.mp4", avatar: "https://i.pravatar.cc/150?img=12", profile_url: "https://i.pravatar.cc/150?img=12", user_id: "user_jake", username: "jake.tech", handle: "jake.tech", caption: "This AI tool just changed how I edit videos forever 🤯 Link in bio", likes: 156000, is_liked: false, comments_count: 934, shares: 2340, saves: 4560, reposts: 780, sound_name: "original sound - jake.tech", created_at: "2025-01-10T20:00:00Z", type: "stitch", parent_video_id: "orig_qwe", parent_username: "tech.daily", allow_duets: true, allow_reactions: true, allow_stitch: true, allow_download: true, allow_comments: false },
];

const MOCK_COMMENTS = [
  { id: "mc_1", username: "filmfan99", text: "This is absolutely insane!! 🔥🔥 @sarah.creates you killed this one", likes: 234, created_at: "2025-01-15T19:00:00Z", isPinned: true, reactions: { heart: 234, laugh: 12, fire: 45, wow: 8, sad: 2, clap: 15 }, image: "https://picsum.photos/seed/comment1/400/300", replies: [{ id: "mr_1", username: "sarah.creates", text: "Thank you so much!! 🥰", likes: 89, created_at: "2025-01-15T19:05:00Z", isOwner: true, reactions: { heart: 89, clap: 12 } }, { id: "mr_2", username: "dev_omar", text: "Facts only", likes: 15, created_at: "2025-01-15T19:10:00Z", reactions: { fire: 15 } }] },
  { id: "mc_2", username: "jessica.m", text: "How do you even capture this?? What camera?", likes: 89, created_at: "2025-01-15T19:05:00Z", reactions: { wow: 45, heart: 30, clap: 14 }, gif: { id: "g1", url: "https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif", title: "Thumbs Up" }, replies: [{ id: "mr_3", username: "camera_nerd", text: "Looks like an iPhone 15 Pro with ProRes", likes: 34, created_at: "2025-01-15T19:08:00Z", reactions: { heart: 20, clap: 14 } }] },
  { id: "mc_3", username: "dev_omar", text: "Algorithm brought me here and I'm not disappointed", likes: 156, created_at: "2025-01-15T19:12:00Z", reactions: { heart: 100, fire: 56, clap: 30 }, replies: [] },
  { id: "mc_4", username: "lily.rose", text: "Okay this is going viral for sure 💯", likes: 67, created_at: "2025-01-15T19:20:00Z", reactions: { heart: 40, fire: 27 }, image: "https://picsum.photos/seed/comment4/400/300", replies: [] },
  { id: "mc_5", username: "mark.w", text: "Saved this immediately. Need to try this!", likes: 45, created_at: "2025-01-15T19:30:00Z", reactions: { heart: 30, clap: 15 }, replies: [] },
  { id: "mc_6", username: "sunny_days", text: "The quality is unreal 👏👏", likes: 123, created_at: "2025-01-15T19:45:00Z", reactions: { heart: 80, fire: 25, clap: 18 }, gif: { id: "g6", url: "https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif", title: "Clapping" }, replies: [{ id: "mr_4", username: "sarah.creates", text: "Thanks love! Shot on my phone haha", likes: 56, created_at: "2025-01-15T19:50:00Z", isOwner: true, reactions: { heart: 50, laugh: 6 } }] },
];

// ============================================================
// TOAST NOTIFICATION
// ============================================================
function Toast({ message, type = "success", onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 2500); return () => clearTimeout(t); }, [onClose]);
  const colors = { success: "var(--accent-color)", error: "var(--danger-color)", info: "var(--info-color)", warning: "var(--warning-color)" };
  return (
    <div style={{
      position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 9999, padding: "10px 20px", borderRadius: "var(--radius-full)",
      background: "var(--bg-secondary)", border: `1px solid ${colors[type]}`,
      color: "var(--text-primary)", fontSize: 13, fontWeight: 600,
      boxShadow: `0 4px 24px ${colors[type]}33, 0 0 0 1px ${colors[type]}22`,
      display: "flex", alignItems: "center", gap: 8,
      animation: "slideDown 0.3s ease-out", backdropFilter: "blur(20px)",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: colors[type], flexShrink: 0 }} />
      {message}
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================
export default function ShortsPage() {
  const navigate = useNavigate();

  // --- Feed state ---
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [needsTap, setNeedsTap] = useState(true);
  const [videoErrors, setVideoErrors] = useState({});

  // --- Modal state ---
  const [activeModal, setActiveModal] = useState(null); // 'comments' | 'share' | 'internalShare' | 'qrCode' | 'report'
  const [showVideoMore, setShowVideoMore] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(null); // null | 'comment' | 'reply'
  const [commentMoreMenu, setCommentMoreMenu] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);

  // --- Comments state ---
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [commentSort, setCommentSort] = useState("top");
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [expandedReplies, setExpandedReplies] = useState({});
  const [userReactions, setUserReactions] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedGif, setSelectedGif] = useState(null);
  const [replyImage, setReplyImage] = useState(null);
  const [replyGif, setReplyGif] = useState(null);
  const [gifCategory, setGifCategory] = useState("Trending");
  const [gifSearch, setGifSearch] = useState("");

  // --- New feature state ---
  const [savedVideos, setSavedVideos] = useState({}); // { videoId: true }
  const [repostedVideos, setRepostedVideos] = useState({}); // { videoId: true }
  const [toast, setToast] = useState(null);
  const [friendSearch, setFriendSearch] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportSending, setReportSending] = useState(false);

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

  // ============================================================
  // TOAST HELPER
  // ============================================================
  const showToast = useCallback((message, type = "success") => { setToast({ message, type }); }, []);

  // ============================================================
  // DATA FETCHING
  // ============================================================
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { headers: getAuthHeaders(), timeout: 8000 });
      if (res.data && (res.data.videos || res.data)) {
        const f = res.data.videos || res.data;
        if (Array.isArray(f) && f.length > 0 && f[0].video_url) { setVideos(f); return; }
      }
      await new Promise(r => setTimeout(r, 400)); setVideos(MOCK_VIDEOS);
    } catch { await new Promise(r => setTimeout(r, 400)); setVideos(MOCK_VIDEOS); }
    finally { if (isMountedRef.current) setLoading(false); }
  }, []);

  useEffect(() => { isMountedRef.current = true; fetchVideos(); return () => { isMountedRef.current = false; }; }, [fetchVideos]);

  // Fetch saved/repost status for real videos
  useEffect(() => {
    if (!videos.length) return;
    const token = localStorage.getItem("mintza_token");
    if (!token) return;
    (async () => {
      try {
        const [savedRes, repostRes] = await Promise.all([
          axios.get(`${API_BASE}/api/me/saved`, { headers: getAuthHeaders(), timeout: 5000 }).catch(() => null),
          axios.get(`${API_BASE}/api/me/reposts`, { headers: getAuthHeaders(), timeout: 5000 }).catch(() => null),
        ]);
        if (savedRes?.data) {
          const ids = Array.isArray(savedRes.data) ? savedRes.data.map(v => v.id || v.video_id) : (savedRes.data.videos || []).map(v => v.id || v.video_id);
          const map = {}; ids.forEach(id => { if (id) map[id] = true; }); setSavedVideos(map);
        }
        if (repostRes?.data) {
          const ids = Array.isArray(repostRes.data) ? repostRes.data.map(v => v.id || v.video_id) : (repostRes.data.videos || []).map(v => v.id || v.video_id);
          const map = {}; ids.forEach(id => { if (id) map[id] = true; }); setRepostedVideos(map);
        }
      } catch {}
    })();
  }, [videos]);

  // ============================================================
  // VIEW TRACKING
  // ============================================================
  useEffect(() => {
    if (currentVideo && !currentVideo.id.startsWith("mock_")) {
      const timer = setTimeout(() => {
        axios.post(`${API_BASE}/api/videos/${currentVideo.id}/view`, {}, { headers: getAuthHeaders() }).catch(() => {});
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, currentVideo]);

  // ============================================================
  // VIDEO PLAYBACK
  // ============================================================
  const goToProfile = useCallback((userId) => { if (userId && !userId.startsWith("mock_")) navigate(`/viewprofile/${userId}`); }, [navigate]);
  const unlockAndPlay = useCallback(() => { setNeedsTap(false); const v = videoRefs.current[currentIndex]; if (v) { v.muted = isMuted; v.play().catch(() => {}); } }, [currentIndex, isMuted]);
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
    const update = () => { const v = videoRefs.current[currentIndex]; if (v && v.duration && isFinite(v.duration) && !v.paused) setProgress((v.currentTime / v.duration) * 100); raf = requestAnimationFrame(update); };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  // ============================================================
  // SWIPE / WHEEL NAVIGATION
  // ============================================================
  const handleTouchStart = useCallback((e) => { if (activeModal || isAnimating) return; touchStartRef.current = { y: e.touches[0].clientY, time: Date.now() }; touchCurrentRef.current = { y: e.touches[0].clientY }; }, [activeModal, isAnimating]);
  const handleTouchMove = useCallback((e) => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = e.touches[0].clientY - touchStartRef.current.y; touchCurrentRef.current = { y: e.touches[0].clientY };
    let adj = diff; if (currentIndex === 0 && diff > 0) adj = diff * 0.3; else if (currentIndex === videos.length - 1 && diff < 0) adj = diff * 0.3;
    setTranslateY(adj);
  }, [currentIndex, videos.length, activeModal, isAnimating]);
  const handleTouchEnd = useCallback(() => {
    if (!touchStartRef.current || activeModal || isAnimating) return;
    const diff = (touchCurrentRef.current?.y || 0) - touchStartRef.current.y;
    const vel = Math.abs(diff) / (Date.now() - touchStartRef.current.time);
    if (Math.abs(diff) > window.innerHeight * 0.2 || vel > 0.5) {
      if (diff < 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1);
      else if (diff > 0 && currentIndex > 0) animateToSlide(currentIndex - 1); else snapBack();
    } else snapBack();
    touchStartRef.current = null; touchCurrentRef.current = null;
  }, [currentIndex, videos.length, activeModal, isAnimating]);
  const animateToSlide = useCallback((ni) => { setIsAnimating(true); setTranslateY((ni > currentIndex ? -1 : 1) * window.innerHeight); setTimeout(() => { if (isMountedRef.current) { setCurrentIndex(ni); setTranslateY(0); setIsAnimating(false); setProgress(0); } }, 250); }, [currentIndex]);
  const snapBack = useCallback(() => { setIsAnimating(true); setTranslateY(0); setTimeout(() => { if (isMountedRef.current) setIsAnimating(false); }, 250); }, []);
  const handleWheel = useCallback((e) => {
    if (activeModal || isAnimating) return; e.preventDefault(); if (wheelTimerRef.current) return;
    if (Math.abs(e.deltaY) > 50) { wheelTimerRef.current = setTimeout(() => { wheelTimerRef.current = null; if (e.deltaY > 0 && currentIndex < videos.length - 1) animateToSlide(currentIndex + 1); else if (e.deltaY < 0 && currentIndex > 0) animateToSlide(currentIndex - 1); }, 150); }
  }, [currentIndex, videos.length, activeModal, isAnimating, animateToSlide]);
  useEffect(() => { const el = containerRef.current; if (!el) return; el.addEventListener('wheel', handleWheel, { passive: false }); return () => { el.removeEventListener('wheel', handleWheel); if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current); }; }, [handleWheel]);

  // ============================================================
  // VIDEO TAP (play/pause / double-tap like)
  // ============================================================
  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault(); if (needsTap) { unlockAndPlay(); return; }
    const now = Date.now();
    if (now - lastTapRef.current < 300) { lastTapRef.current = 0; handleLike(null, video); }
    else { lastTapRef.current = now; const v = videoRefs.current[currentIndex]; if (v) v.paused ? v.play() : v.pause(); }
  }, [currentIndex, needsTap, unlockAndPlay]);

  // ============================================================
  // LIKE
  // ============================================================
  const handleLike = async (e, video) => {
    e?.stopPropagation(); const w = video.is_liked;
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: (v.likes || 0) + (w ? -1 : 1), is_liked: !w } : v));
    if (!video.id.startsWith("mock_")) { try { await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); } catch {} }
  };

  // ============================================================
  // SAVE (toggle)
  // ============================================================
  const handleSave = async (video) => {
    const isSaved = savedVideos[video.id];
    setSavedVideos(prev => ({ ...prev, [video.id]: !isSaved }));
    if (!video.id.startsWith("mock_")) {
      try {
        if (isSaved) { await axios.delete(`${API_BASE}/api/videos/${video.id}/save`, { headers: getAuthHeaders() }); showToast("Removed from saved", "info"); }
        else { await axios.post(`${API_BASE}/api/videos/${video.id}/save`, {}, { headers: getAuthHeaders() }); showToast("Saved to collection", "success"); }
      } catch { showToast("Couldn't save. Try again.", "error"); setSavedVideos(prev => ({ ...prev, [video.id]: isSaved })); }
    } else { showToast(isSaved ? "Removed from saved" : "Saved to collection", isSaved ? "info" : "success"); }
  };

  // ============================================================
  // REPOST (toggle)
  // ============================================================
  const handleRepost = async (video) => {
    const isReposted = repostedVideos[video.id];
    setRepostedVideos(prev => ({ ...prev, [video.id]: !isReposted }));
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, reposts: (v.reposts || 0) + (isReposted ? -1 : 1) } : v));
    if (!video.id.startsWith("mock_")) {
      try {
        if (isReposted) { await axios.delete(`${API_BASE}/api/videos/${video.id}/repost`, { headers: getAuthHeaders() }); showToast("Repost removed", "info"); }
        else { await axios.post(`${API_BASE}/api/videos/${video.id}/repost`, {}, { headers: getAuthHeaders() }); showToast("Reposted to your profile", "success"); }
      } catch { showToast("Couldn't repost. Try again.", "error"); setRepostedVideos(prev => ({ ...prev, [video.id]: isReposted })); }
    } else { showToast(isReposted ? "Repost removed" : "Reposted to your profile", isReposted ? "info" : "success"); }
  };

  // ============================================================
  // SHARE
  // ============================================================
  const logShare = async (videoId) => {
    if (!videoId || videoId.startsWith("mock_")) return;
    try { await axios.post(`${API_BASE}/api/videos/${videoId}/share`, {}, { headers: getAuthHeaders() }); } catch {}
    setVideos(prev => prev.map(v => v.id === videoId ? { ...v, shares: (v.shares || 0) + 1 } : v));
  };

  const handleNativeShare = async (video) => {
    const url = getShareUrl(video.id);
    if (navigator.share) {
      try {
        await navigator.share({ title: video.caption || "Watch this video on Mintza", text: video.caption || "", url });
        await logShare(video.id);
        return;
      } catch (err) { if (err.name === "AbortError") return; }
    }
    // Fallback: copy link
    try { await navigator.clipboard.writeText(url); showToast("Link copied to clipboard", "success"); } catch { showToast("Couldn't copy link", "error"); }
    await logShare(video.id);
  };

  const handleCopyLink = async (video) => {
    const url = getShareUrl(video.id);
    try { await navigator.clipboard.writeText(url); showToast("Link copied to clipboard", "success"); } catch { showToast("Couldn't copy link", "error"); }
    await logShare(video.id);
    setActiveModal(null);
  };

  const shareToExternal = (platform, video) => {
    const url = getShareUrl(video.id);
    const text = `${video.caption || ""} — Watch on Mintza`;
    const shareUrls = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text + " " + url)}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      messenger: `fb-messenger://share/?link=${encodeURIComponent(url)}`,
      sms: `sms:?body=${encodeURIComponent(text + " " + url)}`,
      email: `mailto:?subject=${encodeURIComponent("Check out this video on Mintza")}&body=${encodeURIComponent(text + "\n\n" + url)}`,
    };
    if (platform === "instagram") {
      navigator.clipboard?.writeText(url);
      showToast("Link copied — open Instagram and paste", "info");
    } else if (shareUrls[platform]) {
      window.open(shareUrls[platform], "_blank", "noopener,noreferrer");
    }
    logShare(video.id);
    setActiveModal(null);
  };

  // ============================================================
  // INTERNAL SHARE (friends / communities)
  // ============================================================
  const handleInternalShare = async (target, video) => {
    if (!video) return;
    if (target.type === "friend") {
      if (!video.id.startsWith("mock_")) {
        try {
          await axios.post(`${API_BASE}/api/messages/share-video`, { videoId: video.id, conversationId: target.id }, { headers: getAuthHeaders() });
          showToast(`Sent to @${target.username}`, "success");
        } catch { showToast("Couldn't send. Try again.", "error"); }
      } else { showToast(`Sent to @${target.username}`, "success"); }
    } else if (target.type === "community") {
      showToast(`Shared to ${target.name}`, "success");
    }
    setActiveModal(null);
  };

  // ============================================================
  // DOWNLOAD
  // ============================================================
  const handleDownload = async (video) => {
    if (video.allow_download === false) { showToast("Creator has disabled downloads", "warning"); return; }
    if (video.id.startsWith("mock_")) { showToast("Download not available for preview", "info"); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${video.id}/download`, { headers: getAuthHeaders(), timeout: 15000 });
      const downloadUrl = res.data?.url || res.data?.download_url;
      if (downloadUrl) {
        const a = document.createElement("a"); a.href = downloadUrl; a.download = `mintza_${video.id}.mp4`; a.target = "_blank"; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast("Download started", "success");
      } else { showToast("Download not available", "error"); }
    } catch (err) {
      if (err.response?.status === 403) showToast("Creator has disabled downloads", "warning");
      else showToast("Download failed. Try again.", "error");
    }
    setActiveModal(null);
  };

  // ============================================================
  // REMIX: Duet / Reaction / Stitch
  // ============================================================
  const handleRemix = (mode, video) => {
    const permKey = `allow_${mode}s`;
    if (video[permKey] === false) {
      const labels = { duet: "Duets", reaction: "Reactions", stitch: "Stitches" };
      showToast(`Creator has disabled ${labels[mode]}`, "warning");
      setActiveModal(null);
      return;
    }
    setActiveModal(null);
    navigate(`/record?mode=${mode}&video=${video.id}`);
  };

  // ============================================================
  // REPORT
  // ============================================================
  const handleReport = async () => {
    if (!currentVideo || !reportReason.trim()) return;
    setReportSending(true);
    try {
      if (!currentVideo.id.startsWith("mock_")) {
        await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/report`, { reason: reportReason }, { headers: getAuthHeaders() });
      }
      showToast("Report submitted. We'll review it.", "success");
      setActiveModal(null); setReportReason("");
    } catch { showToast("Couldn't submit report", "error"); }
    finally { setReportSending(false); }
  };

  // ============================================================
  // COMMENTS
  // ============================================================
  const fetchComments = async () => {
    if (!currentVideo) return;
    if (currentVideo.id.startsWith("mock_")) { await new Promise(r => setTimeout(r, 200)); setComments(MOCK_COMMENTS); return; }
    try { const res = await axios.get(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { headers: getAuthHeaders(), timeout: 5000 }); setComments(res.data?.comments || MOCK_COMMENTS); } catch { setComments(MOCK_COMMENTS); }
  };
  useEffect(() => { if (activeModal === "comments") fetchComments(); }, [activeModal]);

  const sortedComments = useCallback(() => {
    const sorted = [...comments]; const pinned = sorted.filter(c => c.isPinned); const rest = sorted.filter(c => !c.isPinned);
    if (commentSort === "top") rest.sort((a, b) => (b.likes || 0) - (a.likes || 0)); else rest.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [...pinned, ...rest];
  }, [comments, commentSort]);

  const postComment = async () => {
    if ((!commentText.trim() && !selectedImage && !selectedGif) || !currentVideo) return;
    const c = { id: `cmt_${Date.now()}`, username: "You", text: commentText, likes: 0, created_at: new Date().toISOString(), isOwner: true, reactions: {}, image: selectedImage?.url || null, gif: selectedGif || null, replies: [] };
    setComments(prev => [c, ...prev]); setCommentText(""); setSelectedImage(null); setSelectedGif(null);
    if (!currentVideo.id.startsWith("mock_")) { try { await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() }); } catch {} }
  };

  const postReply = async (parentId) => {
    if ((!replyText.trim() && !replyImage && !replyGif) || !parentId) return;
    const r = { id: `rep_${Date.now()}`, username: "You", text: replyText, likes: 0, created_at: new Date().toISOString(), isOwner: true, reactions: {}, image: replyImage?.url || null, gif: replyGif || null };
    setComments(prev => prev.map(c => c.id === parentId ? { ...c, replies: [...(c.replies || []), r] } : c));
    setReplyText(""); setReplyingTo(null); setReplyImage(null); setReplyGif(null); setExpandedReplies(prev => ({ ...prev, [parentId]: true }));
  };

  const toggleReaction = (commentId, replyId, reactionKey) => {
    const rk = `${commentId}-${replyId || "main"}-${reactionKey}`;
    setUserReactions(prev => {
      const next = { ...prev, [rk]: !prev[rk] };
      if (!replyId) { setComments(cs => cs.map(c => { if (c.id !== commentId) return c; const rx = { ...(c.reactions || {}) }; rx[reactionKey] = (rx[reactionKey] || 0) + (next[rk] ? 1 : -1); return { ...c, reactions: rx }; })); }
      else { setComments(cs => cs.map(c => { if (c.id !== commentId) return c; return { ...c, replies: (c.replies || []).map(r => { if (r.id !== replyId) return r; const rx = { ...(r.reactions || {}) }; rx[reactionKey] = (rx[reactionKey] || 0) + (next[rk] ? 1 : -1); return { ...r, reactions: rx }; }); }; })); }
      return next;
    });
  };

  const deleteComment = (commentId, replyId) => {
    if (!replyId) setComments(prev => prev.filter(c => c.id !== commentId));
    else setComments(prev => prev.map(c => c.id === commentId ? { ...c, replies: (c.replies || []).filter(r => r.id !== replyId) } : c));
    setCommentMoreMenu(null);
  };

  const togglePinComment = (commentId) => { setComments(prev => prev.map(c => c.id === commentId ? { ...c, isPinned: !c.isPinned } : c)); setCommentMoreMenu(null); };

  const handleImageSelect = (e, isReply = false) => {
    const file = e.target.files[0]; if (!file) return; if (!file.type.startsWith("image/")) return; if (file.size > 10 * 1024 * 1024) return;
    const url = URL.createObjectURL(file); if (isReply) setReplyImage({ file, url }); else setSelectedImage({ file, url }); e.target.value = "";
  };

  const filteredGifs = (() => { if (gifSearch) return Object.values(GIF_DATA).flat().filter(g => g.title.toLowerCase().includes(gifSearch.toLowerCase())); return GIF_DATA[gifCategory] || []; })();

  const renderText = (text) => { if (!text) return null; const parts = text.split(/(@\w+)/g); return parts.map((part, i) => part.startsWith("@") ? <span key={i} style={{ color: "var(--accent-color)", fontWeight: 600 }}>{part}</span> : part); };
  const reactionTotal = (reactions) => reactions ? Object.values(reactions).reduce((a, b) => a + (b || 0), 0) : 0;

  // ============================================================
  // RENDER: COMMENT ITEM
  // ============================================================
  const renderComment = (c, isReply = false) => {
    const rk = (key) => `${c.id}-${isReply ? c.id : "main"}-${key}`;
    return (
      <div className={`flex gap-2.5 ${isReply ? "ml-10 mt-3" : "mb-4"}`} style={{ opacity: 0, animation: "slideUp 0.35s ease-out forwards" }}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden" style={{ background: "var(--bg-tertiary)" }}>{c.username?.[0]?.toUpperCase()}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="text-mintza-muted text-[11px] font-semibold">{renderText(`@${c.username}`)}</span>
            <span className="text-mintza-dim text-[10px]">{timeAgo(c.created_at)}</span>
            {c.isPinned && !isReply && <span className="flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)]" style={{ background: "var(--accent-glow)", color: "var(--accent-color)" }}><Pin size={8} /> Pinned</span>}
            {c.isOwner && <span className="text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium" style={{ background: "var(--bg-tertiary)", color: "var(--text-muted)" }}>Creator</span>}
            <button className="ml-auto p-0.5 rounded-full hover:bg-mintza-secondary/30 transition-colors" style={{ background: "transparent", border: "none", color: "var(--text-dim)", cursor: "pointer" }} onClick={() => setCommentMoreMenu(c.id)}><MoreHorizontal size={14} /></button>
          </div>
          <p className="text-mintza-text text-[13px] leading-snug break-words mb-1">{renderText(c.text)}</p>
          {c.image && <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden cursor-pointer max-w-[240px]" onClick={() => setLightboxImage(c.image)}><img src={c.image} alt="" className="w-full h-auto object-cover rounded-[var(--radius-md)] hover:opacity-90 transition-opacity" style={{ maxHeight: 180 }} /></div>}
          {c.gif && <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden max-w-[200px]" style={{ border: "1px solid var(--border-color)" }}><img src={c.gif.url} alt={c.gif.title} className="w-full h-auto object-cover rounded-[var(--radius-md)]" style={{ maxHeight: 140 }} /><div className="flex items-center gap-1 px-2 py-1" style={{ background: "var(--bg-tertiary)" }}><Film size={10} style={{ color: "var(--text-muted)" }} /><span className="text-[9px] text-mintza-dim">GIF</span></div></div>}
          {c.reactions && reactionTotal(c.reactions) > 0 && (
            <div className="flex items-center gap-0.5 mt-1 mb-1 flex-wrap">
              {REACTION_EMOJIS.map(re => { const count = c.reactions[re.key] || 0; if (count <= 0) return null; const isActive = userReactions[rk(re.key)]; return (
                <button key={re.key} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer border-none" style={{ background: isActive ? "var(--accent-glow)" : "color-mix(in srgb, var(--bg-tertiary) 60%, transparent)", border: isActive ? "1px solid var(--accent-color)" : "1px solid var(--border-color)", transform: isActive ? "scale(1.05)" : "scale(1)" }} onClick={() => toggleReaction(isReply ? c.parentId || comments.find(x => x.replies?.includes(c))?.id : c.id, isReply ? c.id : null, re.key)}><span>{re.emoji}</span><span className="text-[9px] font-medium" style={{ color: isActive ? "var(--accent-color)" : "var(--text-muted)" }}>{count}</span></button>
              ); })}
            </div>
          )}
          <div className="flex items-center gap-4 mt-1">
            <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => toggleReaction(isReply ? comments.find(x => x.replies?.includes(c))?.id : c.id, isReply ? c.id : null, "heart")}><Heart size={11} fill={userReactions[rk("heart")] ? "currentColor" : "none"} className={userReactions[rk("heart")] ? "text-[var(--danger-color)]" : ""} /><span>{c.likes > 0 ? formatCount(c.likes) : ""}</span></button>
            {!isReply && <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => { setReplyingTo(c.id); setReplyText(""); setReplyImage(null); setReplyGif(null); }}><Reply size={11} /> Reply</button>}
            <button className="flex items-center gap-1 text-mintza-dim text-[10px] cursor-pointer hover:text-mintza-text transition-colors p-0 bg-transparent border-none" onClick={() => { navigator.clipboard?.writeText(c.text); showToast("Comment copied", "info"); }}><Copy size={11} /></button>
          </div>
          {!isReply && c.replies && c.replies.length > 0 && <button className="flex items-center gap-1 text-mintza-accent text-[11px] font-medium mt-2 p-0 bg-transparent border-none cursor-pointer" onClick={() => setExpandedReplies(prev => ({ ...prev, [c.id]: !prev[c.id] }))}>{expandedReplies[c.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}{c.replies.length} {c.replies.length === 1 ? "reply" : "replies"}</button>}
          {!isReply && replyingTo === c.id && (
            <div className="mt-2 p-2 rounded-[var(--radius-md)]" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }}>
              <div className="flex items-center gap-2 mb-2"><span className="text-[10px] text-mintza-muted">Replying to <strong className="text-mintza-text">@{c.username}</strong></span><button className="ml-auto text-mintza-dim cursor-pointer p-0 bg-transparent border-none" onClick={() => { setReplyingTo(null); setReplyImage(null); setReplyGif(null); }}><X size={12} /></button></div>
              {replyImage && <div className="relative mb-2 inline-block"><img src={replyImage.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" /><button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer" }} onClick={() => setReplyImage(null)}><X size={10} /></button></div>}
              {replyGif && <div className="relative mb-2 inline-block"><img src={replyGif.url} alt="" className="h-14 rounded-[var(--radius-sm)] object-cover" style={{ border: "1px solid var(--border-color)" }} /><button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer" }} onClick={() => setReplyGif(null)}><X size={10} /></button></div>}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => replyImageInputRef.current?.click()}><Image size={16} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => setShowGifPicker("reply")}><Film size={16} /></button>
                <input className="flex-1 bg-transparent border-none text-mintza-text text-[12px] outline-none placeholder-mintza-muted" style={{ padding: "4px 0", minWidth: 0, width: "100%" }} placeholder="Write a reply..." value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => e.key === "Enter" && postReply(c.id)} />
                <button className="w-7 h-7 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all" style={replyText.trim() || replyImage || replyGif ? { background: "var(--accent-color)", color: "#fff" } : { background: "var(--bg-hover)", color: "var(--text-dim)" }} onClick={() => postReply(c.id)}><Send size={12} /></button>
              </div>
              <input type="file" ref={replyImageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, true)} />
            </div>
          )}
          {!isReply && expandedReplies[c.id] && c.replies?.map(r => renderComment({ ...r, parentId: c.id }, true))}
        </div>
      </div>
    );
  };

  const renderAttachmentBar = (image, gif, clearImage, clearGif) => {
    if (!image && !gif) return null;
    return (
      <div className="flex gap-2 mb-2">
        {image && <div className="relative"><img src={image.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" style={{ border: "1px solid var(--border-color)" }} /><button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer", fontSize: 10 }} onClick={clearImage}><X size={10} /></button></div>}
        {gif && <div className="relative"><img src={gif.url} alt="" className="h-16 rounded-[var(--radius-sm)] object-cover" style={{ border: "1px solid var(--border-color)" }} /><div className="absolute bottom-0.5 left-0.5 flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] text-white" style={{ background: "rgba(0,0,0,0.7)" }}><Film size={7} />GIF</div><button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer", fontSize: 10 }} onClick={clearGif}><X size={10} /></button></div>}
      </div>
    );
  };

  // ============================================================
  // REMIX BADGE
  // ============================================================
  const renderRemixBadge = (video) => {
    if (!video.type || video.type === "original" || !video.parent_username) return null;
    const label = REMIX_LABELS[video.type];
    const color = REMIX_COLORS[video.type];
    if (!label) return null;
    return (
      <button
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-full)] text-[11px] font-semibold mb-2 cursor-pointer hover:opacity-80 transition-opacity"
        style={{ background: `${color}18`, color, border: `1px solid ${color}33` }}
        onClick={(e) => { e.stopPropagation(); if (video.parent_video_id) navigate(`/video/${video.parent_video_id}`); }}
      >
        <Scissors size={10} />
        {label} @{video.parent_username}
      </button>
    );
  };

  // ============================================================
  // COMMENT MORE MENU
  // ============================================================
  const renderCommentMoreMenu = () => {
    if (!commentMoreMenu) return null;
    return (
      <div className="modal-backdrop" style={{ padding: 0 }} onClick={() => setCommentMoreMenu(null)}>
        <div className="glass" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "4px", minWidth: 160, zIndex: 9999, boxShadow: "var(--shadow-lg)" }} onClick={e => e.stopPropagation()}>
          <button className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { togglePinComment(commentMoreMenu); }}><Pin size={14} /> {comments.find(c => c.id === commentMoreMenu)?.isPinned ? "Unpin" : "Pin"} comment</button>
          <button className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-[var(--radius-sm)] text-[13px] cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" style={{ color: "var(--danger-color)" }} onClick={() => deleteComment(commentMoreMenu)}><Trash2 size={14} /> Delete</button>
        </div>
      </div>
    );
  };

  // ============================================================
  // LIGHTBOX
  // ============================================================
  const renderLightbox = () => {
    if (!lightboxImage) return null;
    return (
      <div className="modal-backdrop" style={{ alignItems: "center", justifyContent: "center", padding: 24 }} onClick={() => setLightboxImage(null)}>
        <img src={lightboxImage} alt="" className="max-w-full max-h-full object-contain rounded-[var(--radius-md)]" style={{ boxShadow: "var(--shadow-lg)" }} onClick={e => e.stopPropagation()} />
      </div>
    );
  };

  // ============================================================
  // LOADING / EMPTY STATES
  // ============================================================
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
        <button onClick={() => navigate("/upload")} className="mt-6 px-6 py-2.5 rounded-[var(--radius-full)] font-semibold text-white transition-all hover:scale-105 active:scale-95" style={{ background: "var(--accent-gradient)", boxShadow: "var(--shadow-glow)" }}>Upload First Video</button>
      </div>
    );
  }

  // ============================================================
  // MAIN RENDER
  // ============================================================
  return (
    <div className="fixed inset-0 bg-mintza-dark overflow-hidden select-none font-sans">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, false)} />

      {/* ===== FEED ===== */}
      <div ref={containerRef} className="absolute inset-0 overflow-hidden" style={{ zIndex: "var(--z-base)" }} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        <div className="h-full will-change-transform" style={{ transform: `translateY(calc(-${currentIndex * 100}dvh + ${translateY}px))`, transition: isAnimating ? "transform 0.25s cubic-bezier(0.25, 0.1, 0.25, 1)" : "none" }}>
          {videos.map((video, idx) => (
            <div key={video.id} className="relative w-full bg-mintza-secondary overflow-hidden" style={{ height: "100dvh" }}>
              {/* Video element */}
              {!videoErrors[idx] ? (
                <video ref={el => { videoRefs.current[idx] = el; }} src={video.video_url} loop playsInline muted={needsTap ? true : isMuted} preload="auto" className="absolute inset-0 w-full h-full object-cover block" onClick={e => handleVideoTap(e, video)} onError={() => setVideoErrors(p => ({ ...p, [idx]: true }))} />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-mintza-secondary text-mintza-muted gap-3"><Video size={40} className="opacity-30" /><span className="text-xs opacity-60">Video unavailable</span></div>
              )}

              {/* Gradient overlays */}
              <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none" style={{ zIndex: 5, background: "linear-gradient(to bottom, color-mix(in srgb, var(--bg-primary) 60%, transparent), transparent)" }} />
              <div className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{ zIndex: 5, background: "linear-gradient(to top, color-mix(in srgb, var(--bg-primary) 85%, transparent) 0%, color-mix(in srgb, var(--bg-primary) 30%, transparent) 50%, transparent 100%)", height: "55%" }} />

              {/* Progress bar */}
              {idx === currentIndex && <div className="absolute left-0 right-0 h-[2px]" style={{ bottom: "var(--bottom-nav-height)", background: "color-mix(in srgb, var(--text-primary) 15%, transparent)", zIndex: "var(--z-sticky)" }}><div className="h-full rounded-sm" style={{ width: `${progress}%`, background: "var(--accent-color)", transition: "width 0.1s linear" }} /></div>}

              {/* Tap to play overlay */}
              {idx === currentIndex && needsTap && (
                <div className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer" style={{ zIndex: 30, background: "color-mix(in srgb, var(--bg-primary) 30%, transparent)" }} onClick={unlockAndPlay}>
                  <div className="glass w-20 h-20 rounded-full flex items-center justify-center mb-4 hover:scale-105 transition-transform" style={{ border: "1px solid var(--border-color)" }}><Play size={36} className="text-mintza-text ml-1" fill="currentColor" /></div>
                  <span className="text-mintza-text text-sm font-medium" style={{ opacity: 0.8 }}>Tap to play</span>
                </div>
              )}

              {/* ===== RIGHT ACTION BAR ===== */}
              <div className="absolute right-2.5 flex flex-col items-center gap-4" style={{ bottom: "calc(var(--bottom-nav-height) + 60px)", zIndex: 10 }}>
                {/* Avatar */}
                <div className="flex flex-col items-center mb-1">
                  <div className="relative mb-1.5">
                    <img src={video.avatar || video.profile_url || "https://via.placeholder.com/150"} className="w-11 h-11 rounded-full object-cover cursor-pointer hover:scale-105 transition-transform" style={{ border: "2px solid var(--text-primary)" }} alt="" onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }} />
                    {!video.id.startsWith("mock_") && <button className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-white cursor-pointer hover:scale-110 transition-transform" style={{ background: "var(--accent-color)", border: "2px solid var(--bg-primary)" }} onClick={e => { e.stopPropagation(); goToProfile(video.user_id); }}><UserPlus size={10} /></button>}
                  </div>
                </div>

                {/* Like */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={e => handleLike(e, video)}>
                  <Heart size={30} className={`drop-shadow-lg hover:scale-110 transition-transform ${video.is_liked ? "text-[var(--danger-color)]" : "text-mintza-text"}`} fill={video.is_liked ? "currentColor" : "none"} style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                  <span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.likes)}</span>
                </button>

                {/* Comments */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => setActiveModal("comments")}>
                  <MessageCircle size={30} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                  <span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.comments_count || 0)}</span>
                </button>

                {/* Repost */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => handleRepost(video)}>
                  <Repeat size={28} className={`hover:scale-110 transition-transform ${repostedVideos[video.id] ? "text-[var(--accent-color)]" : "text-mintza-text"}`} style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                  <span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.reposts || 0)}</span>
                </button>

                {/* Share */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => handleNativeShare(video)}>
                  <Share2 size={30} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                  <span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.shares || 0)}</span>
                </button>

                {/* Save */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => handleSave(video)}>
                  <Bookmark size={28} className={`hover:scale-110 transition-transform ${savedVideos[video.id] ? "text-[var(--warning-color)]" : "text-mintza-text"}`} fill={savedVideos[video.id] ? "currentColor" : "none"} style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                  <span className="text-[11px] font-semibold drop-shadow-md text-mintza-text">{formatCount(video.saves || 0)}</span>
                </button>

                {/* More */}
                <button className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform" onClick={() => setShowVideoMore(true)}>
                  <MoreHorizontal size={28} className="text-mintza-text hover:scale-110 transition-transform" style={{ filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.6))" }} />
                </button>
              </div>

              {/* ===== BOTTOM INFO ===== */}
              <div className="absolute left-3 right-20" style={{ bottom: "calc(var(--bottom-nav-height) + 16px)", zIndex: 10, textShadow: "0 1px 3px color-mix(in srgb, var(--bg-primary) 70%, transparent)" }}>
                <h3 className="text-[15px] font-bold mb-1 cursor-pointer hover:underline underline-offset-2 text-mintza-text" onClick={() => goToProfile(video.user_id)}>@{video.username || video.handle}</h3>
                {renderRemixBadge(video)}
                <p className="text-[13px] leading-snug mb-2.5 line-clamp-2 text-mintza-text">{video.caption || video.description}</p>
                <div className="flex items-center gap-2 text-[12px] text-mintza-text"><Music size={13} /><span className="truncate max-w-[200px]">{video.sound_name || "Original Sound"}</span></div>
              </div>

              {/* Preview badge */}
              {video.id.startsWith("mock_") && <div className="glass absolute top-[56px] left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-full)] text-[10px] text-mintza-muted" style={{ zIndex: 20, border: "1px solid var(--border-color)" }}><Video size={9} /><span>Preview</span></div>}

              {/* Slide counter */}
              {idx === currentIndex && videos.length > 0 && <div className="glass absolute top-[56px] left-1/2 -translate-x-1/2 text-[11px] px-3 py-1 rounded-[var(--radius-full)] tabular-nums" style={{ zIndex: 20, border: "1px solid var(--border-color)" }}><span className="text-mintza-text font-bold">{currentIndex + 1}</span><span className="text-mintza-dim mx-0.5">/</span><span className="text-mintza-muted">{videos.length}</span></div>}

              {/* Mute toggle */}
              <button className="glass absolute top-[56px] right-4 w-9 h-9 rounded-full flex items-center justify-center text-mintza-text cursor-pointer hover:scale-105 active:scale-90 transition-all" style={{ zIndex: 20, border: "1px solid var(--border-color)" }} onClick={e => { e.stopPropagation(); setIsMuted(!isMuted); }}>{isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            </div>
          ))}
        </div>
      </div>

      {/* ===== BOTTOM NAV ===== */}
      <nav className="absolute bottom-0 left-0 right-0 flex justify-around items-center" style={{ height: "var(--bottom-nav-height)", background: "linear-gradient(to top, color-mix(in srgb, var(--bg-primary) 95%, transparent) 60%, transparent)", zIndex: "var(--z-sticky)", paddingBottom: "env(safe-area-inset-bottom)" }}>
        {[[Home, "Home", "/"], [Radio, "Live", "/lives"], [MessageSquare, "Messages", "/messages"], [User, "Profile", "/profile"]].map(([Icon, label, to]) => (
          <Link key={to} to={to} className="flex flex-col items-center justify-center text-mintza-muted text-[10px] gap-0.5 w-12 hover:text-mintza-text transition-colors no-underline"><Icon size={22} /><span>{label}</span></Link>
        ))}
        <div className="relative -bottom-[18px]"><Link to="/uploads" className="w-12 h-12 rounded-[var(--radius-md)] flex items-center justify-center no-underline hover:scale-105 active:scale-95 transition-transform" style={{ background: "var(--accent-gradient)", boxShadow: "var(--shadow-glow)" }}><Upload size={22} className="text-white" /></Link></div>
      </nav>

      {/* ===== COMMENTS MODAL ===== */}
      {activeModal === "comments" && (
        <div className="modal-backdrop" style={{ alignItems: "flex-end", padding: 0 }} onClick={() => { setActiveModal(null); setReplyingTo(null); setCommentMoreMenu(null); }}>
          <div className="modal-bottom-sheet max-w-[500px] mx-auto flex flex-col" style={{ maxHeight: "80vh" }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between shrink-0" style={{ padding: "14px 16px", borderBottom: "1px solid var(--border-color)" }}>
              <div className="flex items-center gap-3">
                <span className="text-mintza-text text-[14px] font-bold">{formatCount(currentVideo?.comments_count || 0)} comments</span>
                <div className="flex rounded-[var(--radius-full)] overflow-hidden" style={{ border: "1px solid var(--border-color)" }}>
                  {["top", "newest"].map(s => (<button key={s} className="px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors" style={{ background: commentSort === s ? "var(--accent-glow)" : "transparent", color: commentSort === s ? "var(--accent-color)" : "var(--text-muted)", border: "none", borderRight: s === "top" ? "1px solid var(--border-color)" : "none" }} onClick={() => setCommentSort(s)}>{s === "top" ? "Top" : "Newest"}</button>))}
                </div>
              </div>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => { setActiveModal(null); setReplyingTo(null); }}><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar" style={{ padding: "12px 16px" }}>
              {sortedComments().length > 0 ? sortedComments().map(c => renderComment(c)) : (<div className="flex flex-col items-center justify-center h-40 text-mintza-muted text-sm gap-2"><MessageCircle size={30} className="opacity-20" /><p>No comments yet.</p><p className="text-[11px] opacity-50">Be the first!</p></div>)}
            </div>
            <div className="shrink-0" style={{ padding: "10px 12px", borderTop: "1px solid var(--border-color)", background: "var(--bg-secondary)" }}>
              {renderAttachmentBar(selectedImage, selectedGif, () => setSelectedImage(null), () => setSelectedGif(null))}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => imageInputRef.current?.click()}><Image size={18} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => setShowGifPicker("comment")}><Film size={18} /></button>
                <Smile size={18} className="text-mintza-muted shrink-0 cursor-pointer" />
                <input className="flex-1 bg-mintza-secondary/10 border-none rounded-[var(--radius-full)] px-4 py-2.5 text-[13px] text-mintza-text outline-none placeholder-mintza-muted transition-colors" placeholder="Add comment..." value={commentText} onChange={e => setCommentText(e.target.value)} onKeyDown={e => e.key === "Enter" && postComment()} />
                <button className="w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all" style={commentText.trim() || selectedImage || selectedGif ? { background: "var(--accent-color)", color: "#fff", transform: "scale(1.05)" } : { background: "var(--bg-tertiary)", color: "var(--text-dim)" }} onClick={postComment}><Send size={15} /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== SHARE SHEET (redesigned) ===== */}
      {activeModal === "share" && currentVideo && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-content w-[92%] max-w-[400px] p-0 overflow-hidden" style={{ borderRadius: "var(--radius-lg)" }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-2">
              <h3 className="text-mintza-text text-[16px] font-bold">Share to</h3>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setActiveModal(null)}><X size={18} /></button>
            </div>

            {/* Copy Link — prominent */}
            <div className="px-5 py-2">
              <button className="flex items-center gap-3 w-full p-3 rounded-[var(--radius-md)] cursor-pointer border-none text-left transition-all hover:scale-[1.02] active:scale-[0.98]" style={{ background: "var(--accent-glow)", border: "1px solid var(--accent-color)" }} onClick={() => handleCopyLink(currentVideo)}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "var(--accent-color)" }}><Link2 size={18} className="text-white" /></div>
                <div className="flex-1"><div className="text-[13px] font-semibold text-mintza-text">Copy Link</div><div className="text-[10px] text-mintza-muted truncate max-w-[220px]">{getShareUrl(currentVideo.id)}</div></div>
                <Copy size={16} style={{ color: "var(--accent-color)" }} />
              </button>
            </div>

            {/* External platforms grid */}
            <div className="px-5 pt-3 pb-2">
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { name: "WhatsApp", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" fill="#25D366"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.832-1.438A9.955 9.955 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" fill="#25D366"/></svg>, bg: "#25D366", key: "whatsapp" },
                  { name: "Instagram", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="5" stroke="#E1306C" strokeWidth="2"/><circle cx="12" cy="12" r="5" stroke="#E1306C" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1.5" fill="#E1306C"/></svg>, bg: "#E1306C", key: "instagram" },
                  { name: "X", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>, bg: "#000", key: "twitter" },
                  { name: "Facebook", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>, bg: "#1877F2", key: "facebook" },
                  { name: "Telegram", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="#0088cc"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0h-.056zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>, bg: "#0088cc", key: "telegram" },
                  { name: "Messenger", icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="#0084FF"><path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.907 1.452 5.496 3.727 7.21V22l3.405-1.868c.902.25 1.853.384 2.838.384h.03C17.523 20.516 22 16.371 22 11.243 22 6.145 17.523 2 12 2zm1.386 10.846l-2.6 2.78-3.035-3.247L3.3 15.6l5.7-6.085 3.035 3.247 3.455-3.678L20.1 8.6l-6.714 6.246z"/></svg>, bg: "#0084FF", key: "messenger" },
                  { name: "SMS", icon: <Phone size={20} />, bg: "#34C759", key: "sms" },
                  { name: "Email", icon: <Mail size={20} />, bg: "#FF9500", key: "email" },
                ].map((app) => (
                  <button key={app.key} className="flex flex-col items-center gap-1.5 bg-transparent border-none text-mintza-text cursor-pointer p-1.5 hover:scale-105 active:scale-95 transition-transform rounded-[var(--radius-md)]" style={{ background: "transparent" }} onClick={() => shareToExternal(app.key, currentVideo)}>
                    <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${app.bg}18`, color: app.bg }}>{app.icon}</div>
                    <span className="text-[10px] text-mintza-muted leading-tight">{app.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Internal share */}
            <div className="px-5 pt-3 pb-1">
              <button className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => { setActiveModal("internalShare"); setFriendSearch(""); }}>
                <Users size={18} style={{ color: "var(--accent-color)" }} /><span className="text-[13px]">Send to Friend</span>
              </button>
            </div>

            {/* Remix options */}
            <div className="px-5 py-1">
              <div className="text-[10px] font-semibold text-mintza-dim uppercase tracking-wider mb-1.5 px-1">Remix</div>
              {[
                { icon: Scissors, label: "Create Duet", color: "var(--info-color)", mode: "duet", perm: "allow_duets" },
                { icon: Zap, label: "Create Reaction", color: "var(--warning-color)", mode: "reaction", perm: "allow_reactions" },
                { icon: Film, label: "Create Stitch", color: "var(--accent-color)", mode: "stitch", perm: "allow_stitch" },
              ].map((item) => {
                const disabled = currentVideo[item.perm] === false;
                return (
                  <button key={item.mode} className={`flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none cursor-pointer transition-colors text-left ${disabled ? "opacity-40" : "hover:bg-mintza-secondary/30"}`} style={{ color: disabled ? "var(--text-dim)" : "var(--text-primary)" }} onClick={() => !disabled && handleRemix(item.mode, currentVideo)}>
                    <item.icon size={18} style={{ color: item.color }} /><span className="text-[13px]">{item.label}</span>{disabled && <span className="text-[10px] text-mintza-dim ml-auto">Disabled</span>}
                  </button>
                );
              })}
            </div>

            {/* Other */}
            <div className="px-5 pt-1 pb-4" style={{ borderTop: "1px solid var(--border-color)" }}>
              <button className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => { setActiveModal("qrCode"); }}>
                <QrCode size={18} style={{ color: "var(--text-muted)" }} /><span className="text-[13px]">QR Code</span>
              </button>
              <button className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => handleDownload(currentVideo)}>
                <Download size={18} style={{ color: "var(--text-muted)" }} /><span className="text-[13px]">Download Video</span>{currentVideo.allow_download === false && <span className="text-[10px] text-mintza-dim ml-auto">Disabled</span>}
              </button>
              <button className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" style={{ color: "var(--danger-color)" }} onClick={() => { setActiveModal("report"); setReportReason(""); }}>
                <Flag size={18} /><span className="text-[13px]">Report</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== INTERNAL SHARE (Friends & Communities) ===== */}
      {activeModal === "internalShare" && currentVideo && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-content w-[92%] max-w-[400px] p-0 overflow-hidden" style={{ borderRadius: "var(--radius-lg)" }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <h3 className="text-mintza-text text-[16px] font-bold">Send to</h3>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setActiveModal(null)}><X size={18} /></button>
            </div>

            {/* Search */}
            <div className="px-5 pb-3">
              <div className="flex items-center gap-2 rounded-[var(--radius-full)] px-3 py-2.5" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }}>
                <span className="text-mintza-dim text-sm">🔍</span>
                <input className="flex-1 bg-transparent border-none text-mintza-text text-[13px] outline-none placeholder-mintza-muted" style={{ padding: 0, minWidth: 0, width: "100%" }} placeholder="Search friends..." value={friendSearch} onChange={e => setFriendSearch(e.target.value)} autoFocus />
              </div>
            </div>

            {/* Friends list */}
            <div className="px-2 max-h-[40vh] overflow-y-auto no-scrollbar">
              <div className="text-[10px] font-semibold text-mintza-dim uppercase tracking-wider px-3 py-1.5">Friends</div>
              {MOCK_FRIENDS.filter(f => !friendSearch || f.username.toLowerCase().includes(friendSearch.toLowerCase())).map(friend => (
                <button key={friend.id} className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => handleInternalShare({ type: "friend", ...friend }, currentVideo)}>
                  <img src={friend.avatar} className="w-10 h-10 rounded-full object-cover" alt="" />
                  <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">@{friend.username}</div><div className="text-[10px] text-mintza-muted">Friend</div></div>
                  <Send size={16} style={{ color: "var(--accent-color)" }} />
                </button>
              ))}

              {/* Communities */}
              <div className="text-[10px] font-semibold text-mintza-dim uppercase tracking-wider px-3 py-1.5 mt-2">Communities</div>
              {MOCK_COMMUNITIES.filter(c => !friendSearch || c.name.toLowerCase().includes(friendSearch.toLowerCase())).map(community => (
                <button key={community.id} className="flex items-center gap-3 w-full p-2.5 rounded-[var(--radius-md)] bg-transparent border-none text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors text-left" onClick={() => handleInternalShare({ type: "community", ...community }, currentVideo)}>
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }}>{community.icon}</div>
                  <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold truncate">{community.name}</div><div className="text-[10px] text-mintza-muted">{community.members} members</div></div>
                  <Send size={16} style={{ color: "var(--accent-color)" }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== QR CODE MODAL ===== */}
      {activeModal === "qrCode" && currentVideo && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-content w-[85%] max-w-[320px] p-6 text-center" onClick={e => e.stopPropagation()}>
            <h3 className="text-mintza-text text-[16px] font-bold mb-4">QR Code</h3>
            <div className="inline-block p-3 rounded-[var(--radius-lg)] mb-4" style={{ background: "#fff", border: "1px solid var(--border-color)" }}>
              <img src={`https://chart.googleapis.com/chart?chs=200x200&cht=qr&chl=${encodeURIComponent(getShareUrl(currentVideo.id))}&choe=UTF-8`} alt="QR Code" className="w-[200px] h-[200px]" style={{ imageRendering: "pixelated" }} />
            </div>
            <p className="text-mintza-muted text-[11px] mb-4 break-all leading-relaxed">{getShareUrl(currentVideo.id)}</p>
            <button className="w-full py-2.5 rounded-[var(--radius-full)] font-semibold text-white text-[13px] border-none cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98]" style={{ background: "var(--accent-gradient)" }} onClick={() => handleCopyLink(currentVideo)}>Copy Link</button>
          </div>
        </div>
      )}

      {/* ===== REPORT MODAL ===== */}
      {activeModal === "report" && currentVideo && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-content w-[90%] max-w-[380px] p-5" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4"><h3 className="text-mintza-text text-[16px] font-bold">Report Video</h3><button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setActiveModal(null)}><X size={18} /></button></div>
            <p className="text-mintza-muted text-[12px] mb-3">Why are you reporting this video?</p>
            <textarea className="w-full rounded-[var(--radius-md)] p-3 text-[13px] text-mintza-text outline-none resize-none" rows={3} style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }} placeholder="Describe the issue..." value={reportReason} onChange={e => setReportReason(e.target.value)} />
            <button className="w-full mt-3 py-2.5 rounded-[var(--radius-full)] font-semibold text-white text-[13px] border-none cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50" style={{ background: "var(--danger-color)" }} disabled={!reportReason.trim() || reportSending} onClick={handleReport}>{reportSending ? <Loader2 size={16} className="animate-spin inline-block" /> : "Submit Report"}</button>
          </div>
        </div>
      )}

      {/* ===== VIDEO MORE MENU (three dots) ===== */}
      {showVideoMore && currentVideo && (
        <div className="modal-backdrop" style={{ padding: 0 }} onClick={() => setShowVideoMore(false)}>
          <div className="glass" style={{ position: "absolute", right: 16, bottom: "calc(var(--bottom-nav-height) + 200px)", background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "4px", minWidth: 200, zIndex: 9999, boxShadow: "var(--shadow-lg)" }} onClick={e => e.stopPropagation()}>
            <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); handleSave(currentVideo); }}>
              <Bookmark size={16} style={{ color: savedVideos[currentVideo.id] ? "var(--warning-color)" : "var(--text-muted)" }} />
              {savedVideos[currentVideo.id] ? "Unsave Video" : "Save Video"}
            </button>
            <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); handleDownload(currentVideo); }}>
              <Download size={16} style={{ color: "var(--text-muted)" }} /> Download Video
            </button>
            <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); handleCopyLink(currentVideo); }}>
              <Link2 size={16} style={{ color: "var(--text-muted)" }} /> Copy Link
            </button>
            <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); setActiveModal("qrCode"); }}>
              <QrCode size={16} style={{ color: "var(--text-muted)" }} /> QR Code
            </button>
            {currentVideo.type && currentVideo.type !== "original" && currentVideo.parent_video_id && (
              <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); navigate(`/video/${currentVideo.parent_video_id}`); }}>
                <Video size={16} style={{ color: "var(--text-muted)" }} /> View Original
              </button>
            )}
            {currentVideo.type && currentVideo.type !== "original" && (
              <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] text-mintza-text cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" onClick={() => { setShowVideoMore(false); }}>
                <Scissors size={16} style={{ color: REMIX_COLORS[currentVideo.type] || "var(--text-muted)" }} /> View All {currentVideo.type === "duet" ? "Duets" : currentVideo.type === "reaction" ? "Reactions" : "Stitches"}
              </button>
            )}
            <div style={{ height: 1, background: "var(--border-color)", margin: "4px 8px" }} />
            <button className="flex items-center gap-3 w-full px-4 py-3 rounded-[var(--radius-sm)] text-[13px] cursor-pointer hover:bg-mintza-secondary/30 transition-colors bg-transparent border-none text-left" style={{ color: "var(--danger-color)" }} onClick={() => { setShowVideoMore(false); setActiveModal("report"); setReportReason(""); }}>
              <Flag size={16} /> Report
            </button>
          </div>
        </div>
      )}

      {/* ===== GIF PICKER ===== */}
      {showGifPicker && (
        <div className="modal-backdrop" onClick={() => setShowGifPicker(null)}>
          <div className="modal-bottom-sheet max-w-[500px] mx-auto flex flex-col" style={{ maxHeight: "75vh" }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 shrink-0" style={{ padding: "14px 16px", borderBottom: "1px solid var(--border-color)" }}>
              <div className="flex-1 flex items-center gap-2 rounded-[var(--radius-full)] px-3 py-2" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }}>
                <span className="text-mintza-dim text-sm">🔍</span>
                <input className="flex-1 bg-transparent border-none text-mintza-text text-[13px] outline-none placeholder-mintza-muted" style={{ padding: 0, minWidth: 0, width: "100%" }} placeholder="Search GIFs..." value={gifSearch} onChange={e => setGifSearch(e.target.value)} autoFocus />
                {gifSearch && <button className="text-mintza-dim cursor-pointer p-0 bg-transparent border-none" onClick={() => setGifSearch("")}><X size={14} /></button>}
              </div>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setShowGifPicker(null)}><X size={18} /></button>
            </div>
            <div className="flex gap-1 overflow-x-auto no-scrollbar shrink-0" style={{ padding: "8px 12px" }}>
              {GIF_CATEGORIES.map(cat => (
                <button key={cat} className="px-3 py-1.5 rounded-[var(--radius-full)] text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0" style={{ background: gifCategory === cat && !gifSearch ? "var(--accent-glow)" : "var(--bg-tertiary)", color: gifCategory === cat && !gifSearch ? "var(--accent-color)" : "var(--text-muted)", border: "1px solid", borderColor: gifCategory === cat && !gifSearch ? "var(--accent-color)" : "var(--border-color)" }} onClick={() => { setGifCategory(cat); setGifSearch(""); }}>{cat}</button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar" style={{ padding: "8px 12px" }}>
              <div className="grid grid-cols-3 gap-2">
                {filteredGifs.map(gif => (
                  <button key={gif.id} className="rounded-[var(--radius-md)] overflow-hidden cursor-pointer border-none p-0 hover:scale-[1.03] active:scale-[0.97] transition-transform" style={{ background: "transparent" }} onClick={() => {
                    if (showGifPicker === "reply") setReplyGif({ id: gif.id, url: gif.url, title: gif.title });
                    else setSelectedGif({ id: gif.id, url: gif.url, title: gif.title });
                    setShowGifPicker(null);
                  }}>
                    <img src={gif.url} alt={gif.title} className="w-full h-20 object-cover rounded-[var(--radius-md)]" loading="lazy" />
                    <div className="text-[9px] text-mintza-dim mt-0.5 truncate">{gif.title}</div>
                  </button>
                ))}
                {filteredGifs.length === 0 && <div className="col-span-3 text-center text-mintza-dim text-sm py-8">No GIFs found</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== COMMENT MORE MENU ===== */}
      {renderCommentMoreMenu()}

      {/* ===== LIGHTBOX ===== */}
      {renderLightbox()}
    </div>
  );
}
