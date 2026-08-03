import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Heart, MessageCircle, Share2, Music, X, Send, Smile, UserPlus,
  Volume2, VolumeX, Loader2, Video, Home, Radio, MessageSquare,
  Upload, User, Play, Image, Film, Pin, Flag, Trash2, Copy,
  Bookmark, Scissors, Zap, ChevronDown, ChevronUp, MoreHorizontal,
  Reply, Repeat, Download, Users, QrCode, Link2, Mail, Phone,
  Plus, Eye
} from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
};
const getShareUrl = (videoId) => {
  if (!videoId || videoId.startsWith("mock_")) return window.location.href;
  return `${window.location.origin}/video/${videoId}`;
};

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
const REMIX_LABELS = { duet: "Duet with", reaction: "Reaction to", stitch: "Stitch from" };
const REMIX_COLORS = { duet: "var(--info-color)", reaction: "var(--warning-color)", stitch: "var(--accent-color)" };

const REACTION_EMOJIS = [
  { key: "heart", emoji: "❤️" }, { key: "laugh", emoji: "😂" },
  { key: "fire", emoji: "🔥" }, { key: "wow", emoji: "😮" },
  { key: "sad", emoji: "😢" }, { key: "clap", emoji: "👏" },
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

const SHARE_PLATFORMS = [
  { name: "WhatsApp", label: "W", bg: "#25D366", key: "whatsapp" },
  { name: "Instagram", label: "IG", bg: "#E1306C", key: "instagram" },
  { name: "X", label: "X", bg: "#000000", key: "twitter" },
  { name: "Facebook", label: "f", bg: "#1877F2", key: "facebook" },
  { name: "Telegram", label: "T", bg: "#0088cc", key: "telegram" },
  { name: "Messenger", label: "M", bg: "#0084FF", key: "messenger" },
  { name: "SMS", label: "SMS", bg: "#34C759", key: "sms" },
  { name: "Email", label: "@", bg: "#FF9500", key: "email" },
];

function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 2500); return () => clearTimeout(t); }, [onClose]);
  const colors = { success: "var(--accent-color)", error: "var(--danger-color)", info: "var(--info-color)", warning: "var(--warning-color)" };
  const c = colors[type] || colors.success;
  return (
    <div style={{
      position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
      zIndex: 9999, padding: "10px 20px", borderRadius: "var(--radius-full)",
      background: "var(--bg-secondary)", border: "1px solid " + c,
      color: "var(--text-primary)", fontSize: 13, fontWeight: 600,
      boxShadow: "0 4px 24px " + c + "33",
      display: "flex", alignItems: "center", gap: 8,
      animation: "toastSlide 0.3s ease-out", backdropFilter: "blur(20px)",
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c, flexShrink: 0 }} />
      {message}
    </div>
  );
}

export default function ShortsPage() {
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [translateY, setTranslateY] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [needsTap, setNeedsTap] = useState(true);
  const [videoErrors, setVideoErrors] = useState({});
  const [activeModal, setActiveModal] = useState(null);
  const [shareTab, setShareTab] = useState("send");
  const [showVideoMore, setShowVideoMore] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(null);
  const [commentMoreMenu, setCommentMoreMenu] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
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
  const [savedVideos, setSavedVideos] = useState({});
  const [repostedVideos, setRepostedVideos] = useState({});
  const [toast, setToast] = useState(null);
  const [friendSearch, setFriendSearch] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [reportSending, setReportSending] = useState(false);

  /* ── Animation states ── */
  const [heartAnimation, setHeartAnimation] = useState(null);
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [likeAnimating, setLikeAnimating] = useState({});
  const [saveAnimating, setSaveAnimating] = useState({});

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

  const showToast = useCallback((message, type) => { setToast({ message, type: type || "success" }); }, []);

  /* ── Fetch videos ── */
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
    } catch {
      await new Promise(r => setTimeout(r, 400));
      setVideos(MOCK_VIDEOS);
    } finally { if (isMountedRef.current) setLoading(false); }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    fetchVideos();
    return () => { isMountedRef.current = false; };
  }, [fetchVideos]);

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
        if (savedRes && savedRes.data) {
          const ids = Array.isArray(savedRes.data) ? savedRes.data.map(v => v.id || v.video_id) : ((savedRes.data.videos || []).map(v => v.id || v.video_id));
          const map = {}; ids.forEach(id => { if (id) map[id] = true; }); setSavedVideos(map);
        }
        if (repostRes && repostRes.data) {
          const ids = Array.isArray(repostRes.data) ? repostRes.data.map(v => v.id || v.video_id) : ((repostRes.data.videos || []).map(v => v.id || v.video_id));
          const map = {}; ids.forEach(id => { if (id) map[id] = true; }); setRepostedVideos(map);
        }
      } catch { /* ignore */ }
    })();
  }, [videos]);

  /* ── View tracking ── */
  useEffect(() => {
    if (currentVideo && !currentVideo.id.startsWith("mock_")) {
      const timer = setTimeout(() => {
        axios.post(`${API_BASE}/api/videos/${currentVideo.id}/view`, {}, { headers: getAuthHeaders() }).catch(() => {});
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [currentIndex, currentVideo]);

  /* ── Playback ── */
  const goToProfile = useCallback((userId) => {
    if (userId && !userId.startsWith("mock_")) navigate(`/viewprofile/${userId}`);
  }, [navigate]);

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

  useEffect(() => {
    if (videos.length > 0 && !loading && !needsTap) playVideoAtIndex(currentIndex);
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

  /* ── Swipe navigation (with video zoom during drag) ── */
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

  /* #4 — Faster TikTok swipe: 0.18s with snappy cubic-bezier */
  const animateToSlide = useCallback((ni) => {
    setIsAnimating(true);
    setTranslateY((ni > currentIndex ? -1 : 1) * window.innerHeight);
    setTimeout(() => {
      if (isMountedRef.current) {
        setCurrentIndex(ni);
        setTranslateY(0);
        setIsAnimating(false);
        setProgress(0);
      }
    }, 180);
  }, [currentIndex]);

  const snapBack = useCallback(() => {
    setIsAnimating(true);
    setTranslateY(0);
    setTimeout(() => { if (isMountedRef.current) setIsAnimating(false); }, 180);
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
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    };
  }, [handleWheel]);

  /* ── Video tap (#1 — Double-tap heart burst) ── */
  const handleVideoTap = useCallback((e, video) => {
    e.preventDefault();
    if (needsTap) { unlockAndPlay(); return; }
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      /* #1 — Show big heart at tap position */
      const id = Date.now();
      setHeartAnimation({ id, x: e.clientX, y: e.clientY });
      setTimeout(() => setHeartAnimation(null), 900);
      handleLike(null, video);
    } else {
      lastTapRef.current = now;
      const v = videoRefs.current[currentIndex];
      if (v) v.paused ? v.play() : v.pause();
    }
  }, [currentIndex, needsTap, unlockAndPlay]);

  /* ── Like (#2 bounce + #3 floating hearts) ── */
  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const wasLiked = video.is_liked;
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: (v.likes || 0) + (wasLiked ? -1 : 1), is_liked: !wasLiked } : v));
    if (!wasLiked) {
      /* #2 — Trigger bounce animation */
      setLikeAnimating(prev => ({ ...prev, [video.id]: true }));
      setTimeout(() => setLikeAnimating(prev => ({ ...prev, [video.id]: false })), 500);
      /* #3 — Spawn floating hearts */
      const hearts = Array.from({ length: 6 + Math.floor(Math.random() * 5) }, (_, i) => ({
        id: Date.now() + i,
        x: 15 + Math.random() * 35,
        delay: i * 70,
        emoji: ["❤️", "💕", "💗", "💖", "♥️"][Math.floor(Math.random() * 5)],
      }));
      setFloatingHearts(hearts);
      setTimeout(() => setFloatingHearts([]), 1800);
      /* Haptic feedback where supported */
      if (navigator.vibrate) navigator.vibrate(30);
    }
    if (!video.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${video.id}/like`, {}, { headers: getAuthHeaders() }); } catch { /* ignore */ }
    }
  };

  /* ── Save (#12 — Bookmark bounce) ── */
  const handleSave = async (video) => {
    const isSaved = !!savedVideos[video.id];
    setSavedVideos(prev => ({ ...prev, [video.id]: !isSaved }));
    if (!isSaved) {
      /* #12 — Trigger bookmark bounce */
      setSaveAnimating(prev => ({ ...prev, [video.id]: true }));
      setTimeout(() => setSaveAnimating(prev => ({ ...prev, [video.id]: false })), 550);
      if (navigator.vibrate) navigator.vibrate(20);
    }
    if (!video.id.startsWith("mock_")) {
      try {
        if (isSaved) {
          await axios.delete(`${API_BASE}/api/videos/${video.id}/save`, { headers: getAuthHeaders() });
          showToast("Removed from saved", "info");
        } else {
          await axios.post(`${API_BASE}/api/videos/${video.id}/save`, {}, { headers: getAuthHeaders() });
          showToast("Saved to collection", "success");
        }
      } catch {
        showToast("Could not save. Try again.", "error");
        setSavedVideos(prev => ({ ...prev, [video.id]: isSaved }));
      }
    } else {
      showToast(isSaved ? "Removed from saved" : "Saved to collection", isSaved ? "info" : "success");
    }
  };

  /* ── Repost ── */
  const handleRepost = async (video) => {
    const isReposted = !!repostedVideos[video.id];
    setRepostedVideos(prev => ({ ...prev, [video.id]: !isReposted }));
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, reposts: (v.reposts || 0) + (isReposted ? -1 : 1) } : v));
    if (!isReposted && navigator.vibrate) navigator.vibrate(20);
    if (!video.id.startsWith("mock_")) {
      try {
        if (isReposted) {
          await axios.delete(`${API_BASE}/api/videos/${video.id}/repost`, { headers: getAuthHeaders() });
          showToast("Repost removed", "info");
        } else {
          await axios.post(`${API_BASE}/api/videos/${video.id}/repost`, {}, { headers: getAuthHeaders() });
          showToast("Reposted to your profile", "success");
        }
      } catch {
        showToast("Could not repost. Try again.", "error");
        setRepostedVideos(prev => ({ ...prev, [video.id]: isReposted }));
      }
    } else {
      showToast(isReposted ? "Repost removed" : "Reposted to your profile", isReposted ? "info" : "success");
    }
  };

  /* ── Share helpers ── */
  const logShare = async (videoId) => {
    if (!videoId || videoId.startsWith("mock_")) return;
    try { await axios.post(`${API_BASE}/api/videos/${videoId}/share`, {}, { headers: getAuthHeaders() }); } catch { /* ignore */ }
    setVideos(prev => prev.map(v => v.id === videoId ? { ...v, shares: (v.shares || 0) + 1 } : v));
  };

  const handleNativeShare = async (video) => {
    const url = getShareUrl(video.id);
    if (navigator.share) {
      try { await navigator.share({ title: video.caption || "Watch this video on Mintza", text: video.caption || "", url }); await logShare(video.id); return; }
      catch (err) { if (err.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); showToast("Link copied to clipboard", "success"); } catch { showToast("Could not copy link", "error"); }
    await logShare(video.id);
  };

  const handleCopyLink = async (video) => {
    const url = getShareUrl(video.id);
    try { await navigator.clipboard.writeText(url); showToast("Link copied to clipboard", "success"); } catch { showToast("Could not copy link", "error"); }
    await logShare(video.id);
    setActiveModal(null);
  };

  const shareToExternal = (platform, video) => {
    const url = getShareUrl(video.id);
    const text = (video.caption || "") + " — Watch on Mintza";
    const links = {
      whatsapp: "https://wa.me/?text=" + encodeURIComponent(text + " " + url),
      twitter: "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(url),
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url),
      telegram: "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(text),
      messenger: "fb-messenger://share/?link=" + encodeURIComponent(url),
      sms: "sms:?body=" + encodeURIComponent(text + " " + url),
      email: "mailto:?subject=" + encodeURIComponent("Check out this video on Mintza") + "&body=" + encodeURIComponent(text + "\n\n" + url),
    };
    if (platform === "instagram") {
      navigator.clipboard && navigator.clipboard.writeText(url);
      showToast("Link copied — open Instagram and paste", "info");
    } else if (links[platform]) { window.open(links[platform], "_blank", "noopener,noreferrer"); }
    logShare(video.id);
    setActiveModal(null);
  };

  const handleInternalShare = async (target, video) => {
    if (!video) return;
    if (target.type === "friend") {
      if (!video.id.startsWith("mock_")) {
        try { await axios.post(`${API_BASE}/api/messages/share-video`, { videoId: video.id, conversationId: target.id }, { headers: getAuthHeaders() }); showToast("Sent to @" + target.username, "success"); }
        catch { showToast("Could not send. Try again.", "error"); }
      } else { showToast("Sent to @" + target.username, "success"); }
    } else if (target.type === "community") { showToast("Shared to " + target.name, "success"); }
    setActiveModal(null);
  };

  /* ── Download ── */
  const handleDownload = async (video) => {
    if (video.allow_download === false) { showToast("Creator has disabled downloads", "warning"); return; }
    if (video.id.startsWith("mock_")) { showToast("Download not available for preview", "info"); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${video.id}/download`, { headers: getAuthHeaders(), timeout: 15000 });
      const downloadUrl = (res.data && res.data.url) || (res.data && res.data.download_url);
      if (downloadUrl) {
        const a = document.createElement("a"); a.href = downloadUrl; a.download = "mintza_" + video.id + ".mp4"; a.target = "_blank";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast("Download started", "success");
      } else { showToast("Download not available", "error"); }
    } catch (err) {
      if (err.response && err.response.status === 403) showToast("Creator has disabled downloads", "warning");
      else showToast("Download failed. Try again.", "error");
    }
    setActiveModal(null);
  };

  /* ── Remix ── */
  const handleRemix = (mode, video) => {
    const permKey = "allow_" + mode + "s";
    if (video[permKey] === false) {
      const labels = { duet: "Duets", reaction: "Reactions", stitch: "Stitches" };
      showToast("Creator has disabled " + labels[mode], "warning");
      setActiveModal(null); return;
    }
    setActiveModal(null);
    navigate("/record?mode=" + mode + "&video=" + video.id);
  };

  /* ── Report ── */
  const handleReport = async () => {
    if (!currentVideo || !reportReason.trim()) return;
    setReportSending(true);
    try {
      if (!currentVideo.id.startsWith("mock_")) await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/report`, { reason: reportReason }, { headers: getAuthHeaders() });
      showToast("Report submitted. We will review it.", "success");
      setActiveModal(null); setReportReason("");
    } catch { showToast("Could not submit report", "error"); }
    finally { setReportSending(false); }
  };

  /* ── Comments ── */
  const fetchComments = async () => {
    if (!currentVideo) return;
    if (currentVideo.id.startsWith("mock_")) { await new Promise(r => setTimeout(r, 200)); setComments(MOCK_COMMENTS); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { headers: getAuthHeaders(), timeout: 5000 });
      setComments((res.data && res.data.comments) || MOCK_COMMENTS);
    } catch { setComments(MOCK_COMMENTS); }
  };

  useEffect(() => { if (activeModal === "comments") fetchComments(); }, [activeModal]);

  const sortedComments = useCallback(() => {
    const sorted = [...comments];
    const pinned = sorted.filter(c => c.isPinned);
    const rest = sorted.filter(c => !c.isPinned);
    if (commentSort === "top") rest.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    else rest.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return [...pinned, ...rest];
  }, [comments, commentSort]);

  const postComment = async () => {
    if ((!commentText.trim() && !selectedImage && !selectedGif) || !currentVideo) return;
    const c = { id: "cmt_" + Date.now(), username: "You", text: commentText, likes: 0, created_at: new Date().toISOString(), isOwner: true, reactions: {}, image: selectedImage ? selectedImage.url : null, gif: selectedGif || null, replies: [] };
    setComments(prev => [c, ...prev]);
    setCommentText(""); setSelectedImage(null); setSelectedGif(null);
    if (!currentVideo.id.startsWith("mock_")) {
      try { await axios.post(`${API_BASE}/api/videos/${currentVideo.id}/comments`, { text: commentText }, { headers: getAuthHeaders() }); } catch { /* ignore */ }
    }
  };

  const postReply = async (parentId) => {
    if ((!replyText.trim() && !replyImage && !replyGif) || !parentId) return;
    const r = { id: "rep_" + Date.now(), username: "You", text: replyText, likes: 0, created_at: new Date().toISOString(), isOwner: true, reactions: {}, image: replyImage ? replyImage.url : null, gif: replyGif || null };
    setComments(prev => prev.map(c => c.id === parentId ? { ...c, replies: [...(c.replies || []), r] } : c));
    setReplyText(""); setReplyingTo(null); setReplyImage(null); setReplyGif(null);
    setExpandedReplies(prev => ({ ...prev, [parentId]: true }));
  };

  const toggleReaction = (commentId, replyId, reactionKey) => {
    const rk = commentId + "-" + (replyId || "main") + "-" + reactionKey;
    setUserReactions(prev => {
      const next = { ...prev, [rk]: !prev[rk] };
      if (!replyId) {
        setComments(cs => cs.map(c => {
          if (c.id !== commentId) return c;
          const rx = { ...(c.reactions || {}) }; rx[reactionKey] = (rx[reactionKey] || 0) + (next[rk] ? 1 : -1);
          return { ...c, reactions: rx };
        }));
      } else {
        setComments(cs => cs.map(c => {
          if (c.id !== commentId) return c;
          return { ...c, replies: (c.replies || []).map(r => {
            if (r.id !== replyId) return r;
            const rx = { ...(r.reactions || {}) }; rx[reactionKey] = (rx[reactionKey] || 0) + (next[rk] ? 1 : -1);
            return { ...r, reactions: rx };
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

  const handleImageSelect = (e, isReply) => {
    const file = e.target.files[0]; if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 10 * 1024 * 1024) return;
    const url = URL.createObjectURL(file);
    if (isReply) setReplyImage({ file, url }); else setSelectedImage({ file, url });
    e.target.value = "";
  };

  const filteredGifs = (() => {
    if (gifSearch) return Object.values(GIF_DATA).flat().filter(g => g.title.toLowerCase().includes(gifSearch.toLowerCase()));
    return GIF_DATA[gifCategory] || [];
  })();

  const filteredFriends = friendSearch ? MOCK_FRIENDS.filter(f => f.username.toLowerCase().includes(friendSearch.toLowerCase())) : MOCK_FRIENDS;

  const renderText = (text) => {
    if (!text) return null;
    const parts = text.split(/(@\w+)/g);
    return parts.map((part, i) => part.startsWith("@") ? <span key={i} style={{ color: "var(--accent-color)", fontWeight: 600 }}>{part}</span> : part);
  };

  const reactionTotal = (reactions) => reactions ? Object.values(reactions).reduce((a, b) => a + (b || 0), 0) : 0;

  const renderRemixBadge = (video) => {
    if (!video.type || video.type === "original" || !video.parent_username) return null;
    const label = REMIX_LABELS[video.type]; const color = REMIX_COLORS[video.type];
    if (!label) return null;
    return (
      <button className="flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-full)] text-[11px] font-semibold mb-2 cursor-pointer hover:opacity-80 transition-opacity" style={{ background: color + "18", color: color, border: "1px solid " + color + "33" }} onClick={(e) => { e.stopPropagation(); if (video.parent_video_id) navigate("/video/" + video.parent_video_id); }}>
        <Scissors size={10} /> {label} @{video.parent_username}
      </button>
    );
  };

  const renderComment = (c, isReply) => {
    const rk = (key) => c.id + "-" + (isReply ? c.id : "main") + "-" + key;
    return (
      <div className={"flex gap-2.5 " + (isReply ? "ml-10 mt-3" : "mb-4")} style={{ opacity: 0, animation: "commentSlideUp 0.35s ease-out forwards" }}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden" style={{ background: "var(--bg-tertiary)" }}>
          {c.username && c.username[0] ? c.username[0].toUpperCase() : "?"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <span className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>{renderText("@" + c.username)}</span>
            <span className="text-[10px]" style={{ color: "var(--text-dim)" }}>{timeAgo(c.created_at)}</span>
            {c.isPinned && !isReply && (
              <span className="flex items-center gap-0.5 text-[9px] font-semibold px-1.5 py-0.5 rounded-[var(--radius-sm)]" style={{ background: "var(--accent-glow)", color: "var(--accent-color)" }}><Pin size={8} /> Pinned</span>
            )}
            {c.isOwner && <span className="text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium" style={{ background: "var(--bg-tertiary)", color: "var(--text-muted)" }}>Creator</span>}
            <button className="ml-auto p-0.5 rounded-full hover:opacity-70 transition-opacity" style={{ background: "transparent", border: "none", color: "var(--text-dim)", cursor: "pointer" }} onClick={() => setCommentMoreMenu(c.id)}><MoreHorizontal size={14} /></button>
          </div>
          <p className="text-[13px] leading-snug break-words mb-1" style={{ color: "var(--text-primary)" }}>{renderText(c.text)}</p>
          {c.image && (
            <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden cursor-pointer max-w-[240px]" onClick={() => setLightboxImage(c.image)}>
              <img src={c.image} alt="" className="w-full h-auto object-cover hover:opacity-90 transition-opacity" style={{ maxHeight: 180, borderRadius: "var(--radius-md)" }} />
            </div>
          )}
          {c.gif && (
            <div className="mt-1.5 mb-1.5 rounded-[var(--radius-md)] overflow-hidden max-w-[200px]" style={{ border: "1px solid var(--border-color)" }}>
              <img src={c.gif.url} alt={c.gif.title} className="w-full h-auto object-cover" style={{ maxHeight: 140, borderRadius: "var(--radius-md)" }} />
              <div className="flex items-center gap-1 px-2 py-1" style={{ background: "var(--bg-tertiary)" }}><Film size={10} style={{ color: "var(--text-muted)" }} /><span className="text-[9px]" style={{ color: "var(--text-dim)" }}>GIF</span></div>
            </div>
          )}
          {c.reactions && reactionTotal(c.reactions) > 0 && (
            <div className="flex items-center gap-0.5 mt-1 mb-1 flex-wrap">
              {REACTION_EMOJIS.map(re => {
                const count = c.reactions[re.key] || 0; if (count <= 0) return null;
                const isActive = userReactions[rk(re.key)];
                return (
                  <button key={re.key} className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] transition-all cursor-pointer" style={{ background: isActive ? "var(--accent-glow)" : "color-mix(in srgb, var(--bg-tertiary) 60%, transparent)", border: isActive ? "1px solid var(--accent-color)" : "1px solid var(--border-color)", transform: isActive ? "scale(1.05)" : "scale(1)" }} onClick={() => toggleReaction(isReply ? c.parentId : c.id, isReply ? c.id : null, re.key)}>
                    <span>{re.emoji}</span><span className="text-[9px] font-medium" style={{ color: isActive ? "var(--accent-color)" : "var(--text-muted)" }}>{count}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex items-center gap-4 mt-1">
            <button className="flex items-center gap-1 text-[10px] cursor-pointer hover:opacity-70 transition-opacity p-0 bg-transparent border-none" style={{ color: "var(--text-dim)" }} onClick={() => toggleReaction(isReply ? c.parentId : c.id, isReply ? c.id : null, "heart")}>
              <Heart size={11} fill={userReactions[rk("heart")] ? "currentColor" : "none"} style={userReactions[rk("heart")] ? { color: "var(--danger-color)" } : {}} /><span>{c.likes > 0 ? formatCount(c.likes) : ""}</span>
            </button>
            {!isReply && (
              <button className="flex items-center gap-1 text-[10px] cursor-pointer hover:opacity-70 transition-opacity p-0 bg-transparent border-none" style={{ color: "var(--text-dim)" }} onClick={() => { setReplyingTo(c.id); setReplyText(""); setReplyImage(null); setReplyGif(null); }}>
                <Reply size={11} /> Reply
              </button>
            )}
            <button className="flex items-center gap-1 text-[10px] cursor-pointer hover:opacity-70 transition-opacity p-0 bg-transparent border-none" style={{ color: "var(--text-dim)" }} onClick={() => { if (navigator.clipboard) navigator.clipboard.writeText(c.text); showToast("Comment copied", "info"); }}>
              <Copy size={11} />
            </button>
          </div>
          {!isReply && c.replies && c.replies.length > 0 && (
            <button className="flex items-center gap-1 text-[11px] font-medium mt-2 p-0 bg-transparent border-none cursor-pointer" style={{ color: "var(--accent-color)" }} onClick={() => setExpandedReplies(prev => ({ ...prev, [c.id]: !prev[c.id] }))}>
              {expandedReplies[c.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              {c.replies.length} {c.replies.length === 1 ? "reply" : "replies"}
            </button>
          )}
          {!isReply && replyingTo === c.id && (
            <div className="mt-2 p-2 rounded-[var(--radius-md)]" style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)" }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>Replying to <strong style={{ color: "var(--text-primary)" }}>@{c.username}</strong></span>
                <button className="ml-auto cursor-pointer p-0 bg-transparent border-none" style={{ color: "var(--text-dim)" }} onClick={() => { setReplyingTo(null); setReplyImage(null); setReplyGif(null); }}><X size={12} /></button>
              </div>
              {replyImage && (
                <div className="relative mb-2 inline-block">
                  <img src={replyImage.url} alt="" className="h-16 object-cover" style={{ borderRadius: "var(--radius-sm)" }} />
                  <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer" }} onClick={() => setReplyImage(null)}><X size={10} /></button>
                </div>
              )}
              {replyGif && (
                <div className="relative mb-2 inline-block">
                  <img src={replyGif.url} alt="" className="h-14 object-cover" style={{ borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }} />
                  <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px]" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer" }} onClick={() => setReplyGif(null)}><X size={10} /></button>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => replyImageInputRef.current && replyImageInputRef.current.click()}><Image size={16} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => setShowGifPicker("reply")}><Film size={16} /></button>
                <input className="flex-1 bg-transparent border-none text-[12px] outline-none" style={{ padding: "4px 0", minWidth: 0, width: "100%", color: "var(--text-primary)" }} placeholder="Write a reply..." value={replyText} onChange={e => setReplyText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") postReply(c.id); }} />
                <button className="w-7 h-7 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all" style={replyText.trim() || replyImage || replyGif ? { background: "var(--accent-color)", color: "#fff" } : { background: "var(--bg-hover)", color: "var(--text-dim)" }} onClick={() => postReply(c.id)}><Send size={12} /></button>
              </div>
              <input type="file" ref={replyImageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, true)} />
            </div>
          )}
          {!isReply && expandedReplies[c.id] && c.replies && c.replies.map(r => renderComment({ ...r, parentId: c.id }, true))}
        </div>
      </div>
    );
  };

  const renderAttachmentBar = (image, gif, clearImage, clearGif) => {
    if (!image && !gif) return null;
    return (
      <div className="flex gap-2 mb-2">
        {image && (
          <div className="relative">
            <img src={image.url} alt="" className="h-16 object-cover" style={{ borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }} />
            <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer", fontSize: 10 }} onClick={clearImage}><X size={10} /></button>
          </div>
        )}
        {gif && (
          <div className="relative">
            <img src={gif.url} alt="" className="h-16 object-cover" style={{ borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }} />
            <div className="absolute bottom-0.5 left-0.5 flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] text-white" style={{ background: "rgba(0,0,0,0.7)" }}><Film size={7} />GIF</div>
            <button className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: "var(--danger-color)", border: "none", cursor: "pointer", fontSize: 10 }} onClick={clearGif}><X size={10} /></button>
          </div>
        )}
      </div>
    );
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ background: "var(--bg-primary)" }}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="animate-spin w-10 h-10" style={{ color: "var(--accent-color)" }} />
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading feed...</p>
        </div>
      </div>
    );
  }

  /* ── Empty ── */
  if (!loading && videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen px-8 text-center" style={{ background: "var(--bg-primary)" }}>
        <Video size={48} className="mb-4" style={{ color: "var(--text-muted)" }} />
        <h2 className="text-xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>No Videos Found</h2>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>No videos available right now.</p>
        <button onClick={() => navigate("/upload")} className="mt-6 px-6 py-2.5 font-semibold text-white transition-all hover:scale-105 active:scale-95" style={{ background: "var(--accent-gradient)", borderRadius: "var(--radius-full)", boxShadow: "var(--shadow-glow)", border: "none", cursor: "pointer" }}>Upload First Video</button>
      </div>
    );
  }

  /* ================================================================
     MAIN RENDER
     ================================================================ */
  return (
    <div className="fixed inset-0 overflow-hidden select-none font-sans" style={{ background: "var(--bg-primary)" }}>

      {/* ════════════════════════════════════════════════════════════════
          ALL ANIMATION KEYFRAMES
         ════════════════════════════════════════════════════════════════ */}
      <style>{`
        /* #1 — Double-tap heart burst */
        @keyframes heartPop {
          0%   { opacity:0; transform:translate(-50%,-50%) scale(0.3); }
          20%  { opacity:1; transform:translate(-50%,-50%) scale(1.4) rotate(20deg); }
          50%  { transform:translate(-50%,-55%) scale(1); }
          100% { opacity:0; transform:translate(-50%,-180%) scale(0.6); }
        }
        .heart-pop {
          position:fixed; font-size:90px; pointer-events:none;
          transform:translate(-50%,-50%) scale(0.3) rotate(-30deg);
          animation:heartPop .9s ease forwards; z-index:9999;
        }

        /* #2 — Like button bounce */
        @keyframes likeBounce {
          0%   { transform:scale(1); }
          40%  { transform:scale(1.45); }
          70%  { transform:scale(0.9); }
          100% { transform:scale(1); }
        }
        .like-active { animation:likeBounce .45s cubic-bezier(.18,1.5,.5,1); }

        /* #3 — Floating hearts */
        @keyframes floatHeart {
          0%   { opacity:1; transform:translateY(0) scale(.5); }
          100% { opacity:0; transform:translateY(-180px) translateX(40px) scale(1.3); }
        }
        .floating-heart {
          position:absolute; animation:floatHeart 1.4s linear forwards;
          pointer-events:none; font-size:20px;
        }

        /* #6 — Caption fade-in */
        @keyframes captionIn {
          from { opacity:0; transform:translateY(18px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .caption-animate { animation:captionIn .4s ease; }

        /* #7 — Action bar stagger */
        @keyframes slideIcons {
          from { opacity:0; transform:translateX(30px); }
          to   { opacity:1; transform:translateX(0); }
        }
        .action-icon { opacity:0; animation:slideIcons .4s ease forwards; }

        /* #8 — Comments bottom sheet */
        @keyframes sheetUp {
          from { transform:translateY(100%); }
          to   { transform:translateY(0); }
        }
        .sheet-up { animation:sheetUp .35s cubic-bezier(.18,.9,.32,1); }

        /* #10 — Follow button pulse */
        @keyframes pulseFollow {
          0%   { box-shadow:0 0 0 0 rgba(255,43,84,.5); }
          70%  { box-shadow:0 0 0 14px rgba(255,43,84,0); }
          100% { box-shadow:0 0 0 0 rgba(255,43,84,0); }
        }
        .follow-pulse { animation:pulseFollow 2s infinite; }

        /* #11 — Share sheet */
        @keyframes shareUp {
          from { transform:translateY(100%); }
          to   { transform:translateY(0); }
        }
        .share-up { animation:shareUp .25s ease; }

        /* #11b — Share icon pop */
        @keyframes iconPop {
          0%   { transform:scale(.5); opacity:0; }
          70%  { transform:scale(1.1); }
          100% { transform:scale(1); opacity:1; }
        }
        .icon-pop { animation:iconPop .35s ease forwards; opacity:0; }

        /* #12 — Bookmark bounce with glow */
        @keyframes bookmarkBounce {
          0%   { transform:scale(1); filter:drop-shadow(0 0 0 transparent); }
          30%  { transform:scale(1.5); filter:drop-shadow(0 0 8px rgba(255,43,84,.6)); }
          60%  { transform:scale(.8); filter:drop-shadow(0 0 4px rgba(255,43,84,.3)); }
          100% { transform:scale(1); filter:drop-shadow(0 0 0 transparent); }
        }
        .bookmark-bounce { animation:bookmarkBounce .5s cubic-bezier(.18,1.5,.5,1); }

        /* #13 — GIF cascading fade-in */
        @keyframes gifFadeIn {
          from { opacity:0; transform:scale(.9); }
          to   { opacity:1; transform:scale(1); }
        }

        /* #14 — Profile ring rotation */
        @keyframes rotateRing {
          to { transform:rotate(360deg); }
        }

        /* #15 — Live gradient background */
        @keyframes gradientMove {
          0%   { background-position:0% 50%; }
          50%  { background-position:100% 50%; }
          100% { background-position:0% 50%; }
        }

        /* Toast */
        @keyframes toastSlide {
          from { opacity:0; transform:translateX(-50%) translateY(-20px); }
          to   { opacity:1; transform:translateX(-50%) translateY(0); }
        }

        /* Comment slide up */
        @keyframes commentSlideUp {
          from { opacity:0; transform:translateY(12px); }
          to   { opacity:1; transform:translateY(0); }
        }

        /* Overlay fade */
        @keyframes overlayFade {
          from { opacity:0; }
          to   { opacity:1; }
        }
        .overlay-fade { animation:overlayFade .2s ease; }

        /* Music disc spin */
        @keyframes discSpin {
          to { transform:rotate(360deg); }
        }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={e => handleImageSelect(e, false)} />

      {/* ═══ #1 — Double-tap heart burst ═══ */}
      {heartAnimation && (
        <div className="heart-pop" style={{ left: heartAnimation.x, top: heartAnimation.y }}>❤️</div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          VIDEO FEED
         ════════════════════════════════════════════════════════════════ */}
      <div
        ref={containerRef}
        className="absolute inset-0 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: "none" }}
      >
        {videos.map((video, index) => {
          const isActive = index === currentIndex;
          const offset = index - currentIndex;
          const dragOffset = isActive ? translateY : 0;
          /* #5 — Video zoom during swipe */
          const scale = isActive ? (1 - Math.abs(translateY) / 4000) : 1;

          return (
            <div
              key={video.id}
              style={{
                position: "absolute", inset: 0,
                transform: `translateY(${offset * 100 + (dragOffset / window.innerHeight) * 100}%) scale(${scale})`,
                /* #4 — Faster TikTok swipe transition */
                transition: isAnimating
                  ? "transform 0.18s cubic-bezier(0.22, 0.61, 0.36, 1)"
                  : "none",
                willChange: "transform",
              }}
            >
              {/* Video element */}
              {!videoErrors[video.id] ? (
                <video
                  ref={el => { videoRefs.current[index] = el; }}
                  src={video.video_url}
                  className="w-full h-full object-cover"
                  style={{ background: "#000" }}
                  loop
                  playsInline
                  preload="auto"
                  muted={needsTap || isMuted}
                  onClick={(e) => handleVideoTap(e, video)}
                  onError={() => setVideoErrors(prev => ({ ...prev, [video.id]: true }))}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center" style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" }} onClick={(e) => handleVideoTap(e, video)}>
                  <Video size={48} style={{ color: "var(--text-muted)", marginBottom: 12 }} />
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>Video unavailable</p>
                </div>
              )}

              {/* Tap to play overlay */}
              {needsTap && isActive && !videoErrors[video.id] && (
                <div
                  className="absolute inset-0 flex items-center justify-center cursor-pointer"
                  style={{ background: "rgba(0,0,0,0.3)" }}
                  onClick={(e) => handleVideoTap(e, video)}
                >
                  <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(10px)" }}>
                    <Play size={28} fill="white" style={{ color: "white", marginLeft: 3 }} />
                  </div>
                </div>
              )}

              {/* Bottom gradient overlay */}
              <div className="absolute bottom-0 left-0 right-0 pointer-events-none" style={{ height: "55%", background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)" }} />

              {/* Top-right controls */}
              <div className="absolute top-4 right-4 flex items-center gap-3" style={{ zIndex: 10 }}>
                <button
                  className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(10px)", border: "none", color: "#fff", cursor: "pointer" }}
                  onClick={() => setIsMuted(m => !m)}
                >
                  {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <button
                  className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: "rgba(0,0,0,0.35)", backdropFilter: "blur(10px)", border: "none", color: "#fff", cursor: "pointer" }}
                  onClick={(e) => { e.stopPropagation(); setShowVideoMore(v => !v); }}
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>

              {/* Video more dropdown */}
              {showVideoMore && isActive && (
                <div className="absolute top-14 right-4 rounded-[var(--radius-lg)] p-1.5 flex flex-col gap-0.5 overlay-fade" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", backdropFilter: "blur(20px)", zIndex: 20, minWidth: 180 }}>
                  <button className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-[13px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => { setShowVideoMore(false); handleCopyLink(video); }}><Link2 size={16} /> Copy Link</button>
                  <button className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-[13px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => { setShowVideoMore(false); handleDownload(video); }}><Download size={16} /> Download</button>
                  <button className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-[13px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => { setShowVideoMore(false); setActiveModal("report"); }}><Flag size={16} /> Report</button>
                  <button className="flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-[13px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => { setShowVideoMore(false); showToast("Not interested noted", "info"); }}><Eye size={16} /> Not Interested</button>
                </div>
              )}

              {/* ═══ #6 — Caption with fade-in animation ═══ */}
              <div
                key={`caption-${currentIndex}`}
                className={`absolute bottom-20 left-4 right-20 ${isActive ? "caption-animate" : ""}`}
                style={{ zIndex: 5 }}
              >
                {/* Username */}
                <button
                  className="text-[15px] font-bold mb-1 cursor-pointer"
                  style={{ background: "none", border: "none", color: "#fff", padding: 0, textAlign: "left" }}
                  onClick={() => goToProfile(video.user_id)}
                >
                  @{video.username}
                </button>

                {/* Remix badge */}
                {renderRemixBadge(video)}

                {/* Caption text */}
                <p className="text-[13px] leading-snug mb-2" style={{ color: "rgba(255,255,255,0.9)", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {renderText(video.caption)}
                </p>

                {/* Sound name */}
                <button
  className="flex items-center gap-1.5"
  style={{ color: "rgba(255,255,255,0.7)", background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left" }}
  onClick={(e) => {
    e.stopPropagation();
    navigate(`/sound/${video.id}`, {
      state: {
        sound: {
          id: video.id,
          name: video.sound_name?.includes(" - ")
            ? video.sound_name.split(" - ")[1]
            : video.sound_name,
          artist: video.sound_name?.includes(" - ")
            ? video.sound_name.split(" - ")[0]
            : video.username,
          cover: video.avatar,
          duration: "0:30",
          is_original: video.sound_name?.startsWith("original sound"),
          videos_count: video.comments_count * 8,
          uses_count: video.likes * 3,
          created_by: { id: video.user_id, username: video.username, avatar: video.avatar },
        }
      }
    });
  }}
>
  <Music size={12} />
  <span className="text-[12px] truncate" style={{ maxWidth: 200 }}>{video.sound_name}</span>
</button>
              </div>

              {/* ═══ #7, #10, #14, #15 — Action bar with stagger + gradient + ring + pulse ═══ */}
              <div
                key={`actionbar-${currentIndex}`}
                className="absolute bottom-24 right-3 flex flex-col items-center gap-5"
                style={{
                  zIndex: 10,
                  /* #15 — Subtle moving gradient behind action bar */
                  background: "linear-gradient(135deg, rgba(255,43,84,0.08) 0%, rgba(255,107,53,0.06) 25%, rgba(255,215,0,0.04) 50%, rgba(255,43,84,0.06) 75%, rgba(255,107,53,0.08) 100%)",
                  backgroundSize: "300% 300%",
                  animation: "gradientMove 6s linear infinite",
                  borderRadius: 24,
                  padding: "12px 6px",
                }}
              >
                {/* #3 — Floating hearts container */}
                {isActive && floatingHearts.map(h => (
                  <div
                    key={h.id}
                    className="floating-heart"
                    style={{ left: h.x + "%", bottom: "65%", animationDelay: h.delay + "ms" }}
                  >
                    {h.emoji}
                  </div>
                ))}

                {/* #14 — Avatar with rotating gradient ring */}
                <div className="action-icon relative mb-2" style={{ animationDelay: "0ms" }}>
                  <div className="relative" style={{ width: 48, height: 48 }}>
                    {/* Rotating ring */}
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: "conic-gradient(from 0deg, #ff2d55, #ff6b35, #ffd700, #00f2ea, #ff2d55)",
                        animation: "rotateRing 3s linear infinite",
                        padding: 2.5,
                      }}
                    >
                      <div className="w-full h-full rounded-full" style={{ background: "var(--bg-primary)" }} />
                    </div>
                    {/* Avatar */}
                    <img
                      src={video.avatar || video.profile_url}
                      alt={video.username}
                      className="absolute rounded-full object-cover"
                      style={{ inset: 3, width: 42, height: 42 }}
                      onClick={() => goToProfile(video.user_id)}
                    />
                  </div>
                  {/* #10 — Follow button with pulse */}
                  <button
                    className="follow-pulse absolute -bottom-2 left-1/2 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{
                      transform: "translateX(-50%)",
                      background: "var(--accent-color)",
                      border: "2px solid var(--bg-primary)",
                      color: "#fff",
                      cursor: "pointer",
                      fontSize: 10,
                    }}
                    onClick={() => showToast("Followed @" + video.username, "success")}
                  >
                    <UserPlus size={12} />
                  </button>
                </div>

                {/* #2 — Like button with bounce */}
                <button
                  className={`action-icon flex flex-col items-center gap-0.5 ${likeAnimating[video.id] ? "like-active" : ""}`}
                  style={{ animationDelay: "60ms", background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 0 }}
                  onClick={(e) => handleLike(e, video)}
                >
                  <Heart
                    size={28}
                    fill={video.is_liked ? "var(--danger-color)" : "none"}
                    style={{ color: video.is_liked ? "var(--danger-color)" : "#fff", transition: "color 0.15s" }}
                  />
                  <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.9)" }}>{formatCount(video.likes)}</span>
                </button>

                {/* Comment button */}
                <button
                  className="action-icon flex flex-col items-center gap-0.5"
                  style={{ animationDelay: "120ms", background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 0 }}
                  onClick={() => setActiveModal("comments")}
                >
                  <MessageCircle size={28} />
                  <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.9)" }}>{formatCount(video.comments_count)}</span>
                </button>

                {/* Repost button */}
                <button
                  className="action-icon flex flex-col items-center gap-0.5"
                  style={{ animationDelay: "180ms", background: "none", border: "none", color: repostedVideos[video.id] ? "var(--success-color)" : "#fff", cursor: "pointer", padding: 0 }}
                  onClick={() => handleRepost(video)}
                >
                  <Repeat size={26} fill={repostedVideos[video.id] ? "currentColor" : "none"} />
                  <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.9)" }}>{formatCount(video.reposts || 0)}</span>
                </button>

                {/* #12 — Bookmark/Save button with bounce */}
                <button
                  className={`action-icon flex flex-col items-center gap-0.5 ${saveAnimating[video.id] ? "bookmark-bounce" : ""}`}
                  style={{ animationDelay: "240ms", background: "none", border: "none", color: savedVideos[video.id] ? "var(--warning-color)" : "#fff", cursor: "pointer", padding: 0 }}
                  onClick={() => handleSave(video)}
                >
                  <Bookmark size={28} fill={savedVideos[video.id] ? "currentColor" : "none"} />
                  <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.9)" }}>{formatCount(video.saves || 0)}</span>
                </button>

                {/* Share button */}
                <button
                  className="action-icon flex flex-col items-center gap-0.5"
                  style={{ animationDelay: "300ms", background: "none", border: "none", color: "#fff", cursor: "pointer", padding: 0 }}
                  onClick={() => { setActiveModal("share"); setShareTab("send"); }}
                >
                  <Share2 size={26} />
                  <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.9)" }}>{formatCount(video.shares)}</span>
                </button>

                {/* Music disc */}
                <div className="action-icon" style={{ animationDelay: "360ms" }}>
                  <div
                    className="w-10 h-10 rounded-full overflow-hidden"
                    style={{ border: "2px solid rgba(255,255,255,0.3)", animation: "discSpin 4s linear infinite" }}
                  >
                    <img src={video.avatar || video.profile_url} alt="" className="w-full h-full object-cover" />
                  </div>
                </div>
              </div>

              {/* ═══ #9 — Video progress bar ═══ */}
              <div className="absolute bottom-[68px] left-0 right-0 h-[2px]" style={{ background: "rgba(255,255,255,0.15)", zIndex: 10 }}>
                <div
                  style={{
                    height: "100%",
                    width: (isActive ? progress : 0) + "%",
                    background: "var(--accent-color)",
                    /* #9 — Smooth linear progress during playback, instant reset on video change */
                    transition: isAnimating ? "none" : "width 0.05s linear",
                    opacity: 0.9,
                    borderRadius: 1,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════════════
          #8 — COMMENTS BOTTOM SHEET (spring-style animation)
         ════════════════════════════════════════════════════════════════ */}
      {activeModal === "comments" && (
        <>
          {/* Backdrop */}
          <div className="absolute inset-0 overlay-fade" style={{ background: "rgba(0,0,0,0.5)", zIndex: 50 }} onClick={() => setActiveModal(null)} />

          {/* Sheet */}
          <div
            className="sheet-up absolute bottom-0 left-0 right-0 flex flex-col"
            style={{
              height: "65%",
              background: "var(--bg-primary)",
              borderRadius: "16px 16px 0 0",
              zIndex: 51,
              border: "1px solid var(--border-color)",
              borderBottom: "none",
            }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 rounded-full" style={{ background: "var(--text-dim)", opacity: 0.4 }} />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-4 pb-3" style={{ borderBottom: "1px solid var(--border-color)" }}>
              <span className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>{formatCount(currentVideo?.comments_count || 0)} comments</span>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-full)] text-[11px] font-semibold cursor-pointer" style={{ background: commentSort === "top" ? "var(--accent-glow)" : "var(--bg-tertiary)", color: commentSort === "top" ? "var(--accent-color)" : "var(--text-muted)", border: "none" }} onClick={() => setCommentSort("top")}>Top</button>
                <button className="flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-full)] text-[11px] font-semibold cursor-pointer" style={{ background: commentSort === "newest" ? "var(--accent-glow)" : "var(--bg-tertiary)", color: commentSort === "newest" ? "var(--accent-color)" : "var(--text-muted)", border: "none" }} onClick={() => setCommentSort("newest")}>Newest</button>
                <button className="p-1 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-dim)" }} onClick={() => setActiveModal(null)}><X size={18} /></button>
              </div>
            </div>

            {/* Comments list */}
            <div className="flex-1 overflow-y-auto px-4 pt-3" style={{ WebkitOverflowScrolling: "touch" }}>
              {sortedComments().map(c => renderComment(c, false))}
              {comments.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12" style={{ color: "var(--text-dim)" }}>
                  <MessageCircle size={32} className="mb-2" />
                  <p className="text-sm">No comments yet</p>
                </div>
              )}
            </div>

            {/* Comment input */}
            <div className="px-4 py-3" style={{ borderTop: "1px solid var(--border-color)", background: "var(--bg-secondary)" }}>
              {renderAttachmentBar(selectedImage, selectedGif, () => setSelectedImage(null), () => setSelectedGif(null))}
              <div className="flex items-center gap-1.5">
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => imageInputRef.current && imageInputRef.current.click()}><Image size={18} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => setShowGifPicker("main")}><Film size={18} /></button>
                <button className="p-1.5 rounded-full cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-muted)" }} onClick={() => {}}><Smile size={18} /></button>
                <input
                  className="flex-1 bg-transparent border-none text-[13px] outline-none"
                  style={{ padding: "6px 0", minWidth: 0, width: "100%", color: "var(--text-primary)" }}
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") postComment(); }}
                />
                <button
                  className="w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer shrink-0 transition-all"
                  style={commentText.trim() || selectedImage || selectedGif ? { background: "var(--accent-color)", color: "#fff" } : { background: "var(--bg-hover)", color: "var(--text-dim)" }}
                  onClick={postComment}
                >
                  <Send size={14} />
                </button>
              </div>
              {showGifPicker === "main" && (
                <div className="mt-2 rounded-[var(--radius-md)] p-2" style={{ background: "var(--bg-primary)", border: "1px solid var(--border-color)", maxHeight: 200, overflowY: "auto" }}>
                  <div className="flex gap-1.5 mb-2 overflow-x-auto pb-1">
                    {GIF_CATEGORIES.map(cat => (
                      <button key={cat} className="px-2.5 py-1 rounded-[var(--radius-full)] text-[11px] font-medium whitespace-nowrap cursor-pointer" style={{ background: gifCategory === cat ? "var(--accent-color)" : "var(--bg-tertiary)", color: gifCategory === cat ? "#fff" : "var(--text-muted)", border: "none" }} onClick={() => { setGifCategory(cat); setGifSearch(""); }}>{cat}</button>
                    ))}
                  </div>
                  <input className="w-full bg-transparent border-none text-[12px] outline-none mb-2" style={{ color: "var(--text-primary)", padding: "4px 0", borderBottom: "1px solid var(--border-color)" }} placeholder="Search GIFs..." value={gifSearch} onChange={e => setGifSearch(e.target.value)} />
                  <div className="grid grid-cols-3 gap-1.5">
                    {/* #13 — GIF cascading fade-in */}
                    {filteredGifs.map((g, i) => (
                      <div
                        key={g.id}
                        className="rounded-[var(--radius-sm)] overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ animation: `gifFadeIn 0.25s ease ${i * 25}ms forwards`, opacity: 0 }}
                        onClick={() => { setSelectedGif(g); setShowGifPicker(null); }}
                      >
                        <img src={g.url} alt={g.title} className="w-full h-14 object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════
          #11 — SHARE SHEET (animated)
         ════════════════════════════════════════════════════════════════ */}
      {activeModal === "share" && (
        <>
          <div className="absolute inset-0 overlay-fade" style={{ background: "rgba(0,0,0,0.5)", zIndex: 50 }} onClick={() => setActiveModal(null)} />
          <div
            className="share-up absolute bottom-0 left-0 right-0 flex flex-col"
            style={{
              maxHeight: "75%",
              background: "var(--bg-primary)",
              borderRadius: "16px 16px 0 0",
              zIndex: 51,
              border: "1px solid var(--border-color)",
              borderBottom: "none",
              overflow: "hidden",
            }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 rounded-full" style={{ background: "var(--text-dim)", opacity: 0.4 }} />
            </div>

            {/* Tabs */}
            <div className="flex gap-0 px-4 mb-3" style={{ borderBottom: "1px solid var(--border-color)" }}>
              <button className="flex-1 py-2.5 text-[13px] font-semibold cursor-pointer text-center" style={{ background: "transparent", border: "none", color: shareTab === "send" ? "var(--text-primary)" : "var(--text-dim)", borderBottom: shareTab === "send" ? "2px solid var(--accent-color)" : "2px solid transparent" }} onClick={() => setShareTab("send")}>Send to</button>
              <button className="flex-1 py-2.5 text-[13px] font-semibold cursor-pointer text-center" style={{ background: "transparent", border: "none", color: shareTab === "share" ? "var(--text-primary)" : "var(--text-dim)", borderBottom: shareTab === "share" ? "2px solid var(--accent-color)" : "2px solid transparent" }} onClick={() => setShareTab("share")}>Share to</button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-4" style={{ WebkitOverflowScrolling: "touch" }}>
              {shareTab === "send" ? (
                <>
                  {/* Friend search */}
                  <input
                    className="w-full bg-transparent border-none text-[13px] outline-none mb-3"
                    style={{ color: "var(--text-primary)", padding: "8px 12px", background: "var(--bg-tertiary)", borderRadius: "var(--radius-full)" }}
                    placeholder="Search friends..."
                    value={friendSearch}
                    onChange={e => setFriendSearch(e.target.value)}
                  />
                  {/* Friends */}
                  <p className="text-[11px] font-semibold mb-2" style={{ color: "var(--text-dim)" }}>FRIENDS</p>
                  <div className="flex flex-col gap-1 mb-4">
                    {filteredFriends.map((f, i) => (
                      <button
                        key={f.id}
                        className="icon-pop flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] cursor-pointer"
                        style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left", animationDelay: (i * 30) + "ms" }}
                        onClick={() => handleInternalShare({ type: "friend", ...f }, currentVideo)}
                      >
                        <img src={f.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                        <span className="text-[13px] font-medium">@{f.username}</span>
                      </button>
                    ))}
                  </div>
                  {/* Communities */}
                  <p className="text-[11px] font-semibold mb-2" style={{ color: "var(--text-dim)" }}>COMMUNITIES</p>
                  <div className="flex flex-col gap-1">
                    {MOCK_COMMUNITIES.map((cm, i) => (
                      <button
                        key={cm.id}
                        className="icon-pop flex items-center gap-3 px-3 py-2.5 rounded-[var(--radius-md)] cursor-pointer"
                        style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left", animationDelay: ((filteredFriends.length + i) * 30) + "ms" }}
                        onClick={() => handleInternalShare({ type: "community", ...cm }, currentVideo)}
                      >
                        <span className="w-9 h-9 rounded-full flex items-center justify-center text-lg" style={{ background: "var(--bg-tertiary)" }}>{cm.icon}</span>
                        <div className="flex-1 text-left">
                          <p className="text-[13px] font-medium">{cm.name}</p>
                          <p className="text-[10px]" style={{ color: "var(--text-dim)" }}>{cm.members} members</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  {/* #11b — Share platforms with icon pop */}
                  <p className="text-[11px] font-semibold mb-3" style={{ color: "var(--text-dim)" }}>SHARE TO</p>
                  <div className="grid grid-cols-4 gap-4 mb-5">
                    {SHARE_PLATFORMS.map((p, i) => (
                      <button
                        key={p.key}
                        className="icon-pop flex flex-col items-center gap-1.5 cursor-pointer"
                        style={{ background: "transparent", border: "none", color: "var(--text-primary)", padding: 0, animationDelay: (i * 30) + "ms" }}
                        onClick={() => shareToExternal(p.key, currentVideo)}
                      >
                        <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-[13px] font-bold" style={{ background: p.bg }}>
                          {p.label}
                        </div>
                        <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>{p.name}</span>
                      </button>
                    ))}
                  </div>

                  {/* Quick actions */}
                  <p className="text-[11px] font-semibold mb-3" style={{ color: "var(--text-dim)" }}>MORE OPTIONS</p>
                  <div className="flex flex-col gap-1">
                    <button className="icon-pop flex items-center gap-3 px-3 py-3 rounded-[var(--radius-md)] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left", animationDelay: "260ms" }} onClick={() => handleCopyLink(currentVideo)}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "var(--bg-tertiary)" }}><Link2 size={16} /></div>
                      <span className="text-[13px]">Copy Link</span>
                    </button>
                    <button className="icon-pop flex items-center gap-3 px-3 py-3 rounded-[var(--radius-md)] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left", animationDelay: "290ms" }} onClick={() => handleDownload(currentVideo)}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "var(--bg-tertiary)" }}><Download size={16} /></div>
                      <span className="text-[13px]">Download Video</span>
                    </button>
                    <button className="icon-pop flex items-center gap-3 px-3 py-3 rounded-[var(--radius-md)] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left", animationDelay: "320ms" }} onClick={() => showToast("QR code coming soon", "info")}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "var(--bg-tertiary)" }}><QrCode size={16} /></div>
                      <span className="text-[13px]">QR Code</span>
                    </button>
                  </div>

                  {/* Remix options */}
                  {currentVideo && (
                    <>
                      <p className="text-[11px] font-semibold mb-3 mt-4" style={{ color: "var(--text-dim)" }}>REMIX</p>
                      <div className="flex gap-2">
                        {[
                          { mode: "duet", icon: <Users size={16} />, label: "Duet", color: "var(--info-color)" },
                          { mode: "reaction", icon: <Zap size={16} />, label: "Reaction", color: "var(--warning-color)" },
                          { mode: "stitch", icon: <Scissors size={16} />, label: "Stitch", color: "var(--accent-color)" },
                        ].map((r, i) => (
                          <button
                            key={r.mode}
                            className="icon-pop flex-1 flex flex-col items-center gap-1.5 py-3 rounded-[var(--radius-md)] cursor-pointer"
                            style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)", color: r.color, animationDelay: (350 + i * 30) + "ms" }}
                            onClick={() => handleRemix(r.mode, currentVideo)}
                          >
                            {r.icon}
                            <span className="text-[11px] font-medium">{r.label}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════
          REPORT MODAL
         ════════════════════════════════════════════════════════════════ */}
      {activeModal === "report" && (
        <>
          <div className="absolute inset-0 overlay-fade" style={{ background: "rgba(0,0,0,0.5)", zIndex: 50 }} onClick={() => { setActiveModal(null); setReportReason(""); }} />
          <div className="sheet-up absolute bottom-0 left-0 right-0 p-5" style={{ background: "var(--bg-primary)", borderRadius: "16px 16px 0 0", zIndex: 51, border: "1px solid var(--border-color)", borderBottom: "none" }}>
            <div className="flex justify-center mb-4"><div className="w-10 h-1 rounded-full" style={{ background: "var(--text-dim)", opacity: 0.4 }} /></div>
            <h3 className="text-[16px] font-bold mb-4" style={{ color: "var(--text-primary)" }}>Report Video</h3>
            <textarea
              className="w-full rounded-[var(--radius-md)] p-3 text-[13px] outline-none resize-none"
              style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-color)", color: "var(--text-primary)", minHeight: 100 }}
              placeholder="Describe the issue..."
              value={reportReason}
              onChange={e => setReportReason(e.target.value)}
            />
            <div className="flex gap-2 mt-4">
              <button className="flex-1 py-2.5 rounded-[var(--radius-full)] text-[13px] font-semibold cursor-pointer" style={{ background: "var(--bg-tertiary)", border: "none", color: "var(--text-muted)" }} onClick={() => { setActiveModal(null); setReportReason(""); }}>Cancel</button>
              <button className="flex-1 py-2.5 rounded-[var(--radius-full)] text-[13px] font-semibold text-white cursor-pointer" style={{ background: "var(--danger-color)", border: "none" }} onClick={handleReport} disabled={reportSending}>
                {reportSending ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Report"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════
          COMMENT MORE MENU
         ════════════════════════════════════════════════════════════════ */}
      {commentMoreMenu && (
        <>
          <div className="absolute inset-0" style={{ background: "transparent", zIndex: 60 }} onClick={() => setCommentMoreMenu(null)} />
          <div className="overlay-fade absolute rounded-[var(--radius-lg)] p-1 flex flex-col gap-0.5" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", backdropFilter: "blur(20px)", zIndex: 61, right: 16, top: "50%", minWidth: 150 }}>
            <button className="flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius-md)] text-[12px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => togglePinComment(commentMoreMenu)}><Pin size={14} /> Pin Comment</button>
            <button className="flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius-md)] text-[12px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--text-primary)", width: "100%", textAlign: "left" }} onClick={() => { if (navigator.clipboard) navigator.clipboard.writeText("Comment text"); showToast("Comment copied", "info"); setCommentMoreMenu(null); }}><Copy size={14} /> Copy</button>
            <button className="flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius-md)] text-[12px] cursor-pointer" style={{ background: "transparent", border: "none", color: "var(--danger-color)", width: "100%", textAlign: "left" }} onClick={() => deleteComment(commentMoreMenu)}><Trash2 size={14} /> Delete</button>
          </div>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════
          REPLY GIF PICKER
         ════════════════════════════════════════════════════════════════ */}
      {showGifPicker === "reply" && (
        <div className="absolute bottom-20 left-4 right-4 rounded-[var(--radius-md)] p-2 overlay-fade" style={{ background: "var(--bg-primary)", border: "1px solid var(--border-color)", zIndex: 55, maxHeight: 180, overflowY: "auto" }}>
          <div className="flex gap-1.5 mb-2 overflow-x-auto pb-1">
            {GIF_CATEGORIES.map(cat => (
              <button key={cat} className="px-2 py-0.5 rounded-[var(--radius-full)] text-[10px] font-medium whitespace-nowrap cursor-pointer" style={{ background: gifCategory === cat ? "var(--accent-color)" : "var(--bg-tertiary)", color: gifCategory === cat ? "#fff" : "var(--text-muted)", border: "none" }} onClick={() => { setGifCategory(cat); setGifSearch(""); }}>{cat}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1">
            {filteredGifs.map((g, i) => (
              <div key={g.id} className="rounded-[var(--radius-sm)] overflow-hidden cursor-pointer" style={{ animation: `gifFadeIn 0.25s ease ${i * 25}ms forwards`, opacity: 0 }} onClick={() => { setReplyGif(g); setShowGifPicker(null); }}>
                <img src={g.url} alt={g.title} className="w-full h-12 object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          IMAGE LIGHTBOX
         ════════════════════════════════════════════════════════════════ */}
      {lightboxImage && (
        <div className="absolute inset-0 overlay-fade flex items-center justify-center" style={{ background: "rgba(0,0,0,0.9)", zIndex: 70 }} onClick={() => setLightboxImage(null)}>
          <button className="absolute top-4 right-4 p-2 rounded-full cursor-pointer" style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", zIndex: 71 }} onClick={() => setLightboxImage(null)}><X size={20} /></button>
          <img src={lightboxImage} alt="" className="max-w-[90%] max-h-[80%] object-contain rounded-[var(--radius-md)]" />
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          BOTTOM NAVIGATION
         ════════════════════════════════════════════════════════════════ */}
      <div
        className="absolute bottom-0 left-0 right-0 flex items-center justify-around py-2"
        style={{
          background: "rgba(0,0,0,0.85)",
          backdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          zIndex: 40,
          paddingBottom: "max(8px, env(safe-area-inset-bottom))",
        }}
      >
        {[
          { icon: Home, label: "Home", path: "/shorts", active: true },
          { icon: Radio, label: "Discover", path: "/discover", active: false },
          { icon: Upload, label: "", path: "/upload", active: false, isCenter: true },
          { icon: MessageSquare, label: "Inbox", path: "/inbox", active: false },
          { icon: User, label: "Profile", path: "/profile", active: false },
        ].map(item => (
          <button
            key={item.label + item.path}
            className="flex flex-col items-center gap-0.5 cursor-pointer"
            style={{
              background: "transparent",
              border: "none",
              color: item.active ? "#fff" : "rgba(255,255,255,0.5)",
              padding: item.isCenter ? 0 : "4px 12px",
              position: "relative",
            }}
            onClick={() => { if (!item.active) navigate(item.path); }}
          >
            {item.isCenter ? (
              <div
                className="flex items-center justify-center"
                style={{
                  width: 44, height: 30,
                  background: "var(--accent-gradient)",
                  borderRadius: 8,
                  boxShadow: "0 0 20px rgba(255,43,84,0.4)",
                }}
              >
                <Plus size={22} color="#fff" strokeWidth={2.5} />
              </div>
            ) : (
              <>
                <item.icon size={22} fill={item.active ? "currentColor" : "none"} strokeWidth={item.active ? 2.5 : 1.8} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
