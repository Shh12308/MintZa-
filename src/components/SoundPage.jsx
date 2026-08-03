import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft, Play, Pause, Music, Plus, Heart, MessageCircle,
  Share2, MoreHorizontal, ChevronDown, Volume2, Bookmark,
  Lock, Spinner, Disc3, Users, Film
} from "lucide-react";

const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";
const getAuthHeaders = () => {
  const token = localStorage.getItem("mintza_token");
  return { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
};

const formatCount = (n) => {
  if (!n || n <= 0) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toString();
};

/* ══════════════════════════════════════════════════════════════════════
   MOCK DATA
   ══════════════════════════════════════════════════════════════════════ */
const MOCK_SOUNDS = {
  "golden-hour-jvke": {
    id: "snd_1",
    name: "Golden Hour",
    artist: "JVKE",
    cover: "https://picsum.photos/seed/goldenhour/300/300",
    duration: "3:29",
    is_original: false,
    videos_count: 284000,
    uses_count: 1420000,
    created_by: { id: "user_jvke", username: "jvke", avatar: "https://i.pravatar.cc/150?img=33" },
  },
  "original-sound-marcus-cooks": {
    id: "snd_2",
    name: "original sound",
    artist: "marcus.cooks",
    cover: "https://i.pravatar.cc/300?img=3",
    duration: "0:58",
    is_original: true,
    videos_count: 89200,
    uses_count: 356000,
    created_by: { id: "user_marcus", username: "marcus.cooks", avatar: "https://i.pravatar.cc/150?img=3" },
  },
  "espresso-sabrina-carpenter": {
    id: "snd_3",
    name: "Espresso",
    artist: "Sabrina Carpenter",
    cover: "https://picsum.photos/seed/espresso/300/300",
    duration: "2:55",
    is_original: false,
    videos_count: 1450000,
    uses_count: 8900000,
    created_by: { id: "user_sabrina", username: "sabrina.carpenter", avatar: "https://i.pravatar.cc/150?img=44" },
  },
  "default": {
    id: "snd_default",
    name: "Trending Sound",
    artist: "Original Creator",
    cover: "https://picsum.photos/seed/defaultsound/300/300",
    duration: "0:30",
    is_original: true,
    videos_count: 52300,
    uses_count: 210000,
    created_by: { id: "user_default", username: "creator", avatar: "https://i.pravatar.cc/150?img=1" },
  },
};

const MOCK_SOUND_VIDEOS = [
  { id: "sv_1", thumbnail: "https://picsum.photos/seed/sv1/400/700", username: "sarah.creates", avatar: "https://i.pravatar.cc/150?img=1", caption: "Golden hour vibes 🌅", likes: 48200, views: 320000, video_url: "" },
  { id: "sv_2", thumbnail: "https://picsum.photos/seed/sv2/400/700", username: "jake.visuals", avatar: "https://i.pravatar.cc/150?img=11", caption: "Cinematic transitions", likes: 89300, views: 670000, video_url: "" },
  { id: "sv_3", thumbnail: "https://picsum.photos/seed/sv3/400/700", username: "luna.dances", avatar: "https://i.pravatar.cc/150?img=5", caption: "Learned this in 2 days", likes: 127400, views: 890000, video_url: "" },
  { id: "sv_4", thumbnail: "https://picsum.photos/seed/sv4/400/700", username: "mark.w", avatar: "https://i.pravatar.cc/150?img=7", caption: "POV: you finally get it right", likes: 234100, views: 1200000, video_url: "" },
  { id: "sv_5", thumbnail: "https://picsum.photos/seed/sv5/400/700", username: "mia.art", avatar: "https://i.pravatar.cc/150?img=9", caption: "Painting with coffee instead of water", likes: 67800, views: 450000, video_url: "" },
  { id: "sv_6", thumbnail: "https://picsum.photos/seed/sv6/400/700", username: "alex.explores", avatar: "https://i.pravatar.cc/150?img=8", caption: "Found this hidden spot", likes: 156000, views: 980000, video_url: "" },
  { id: "sv_7", thumbnail: "https://picsum.photos/seed/sv7/400/700", username: "jessica.m", avatar: "https://i.pravatar.cc/150?img=5", caption: "Outfit check ✨", likes: 34200, views: 210000, video_url: "" },
  { id: "sv_8", thumbnail: "https://picsum.photos/seed/sv8/400/700", username: "dev_omar", avatar: "https://i.pravatar.cc/150?img=12", caption: "Code to this beat", likes: 18900, views: 98000, video_url: "" },
  { id: "sv_9", thumbnail: "https://picsum.photos/seed/sv9/400/700", username: "sunny_days", avatar: "https://i.pravatar.cc/150?img=20", caption: "Morning routine", likes: 56700, views: 340000, video_url: "" },
  { id: "sv_10", thumbnail: "https://picsum.photos/seed/sv10/400/700", username: "filmfan99", avatar: "https://i.pravatar.cc/150?img=15", caption: "This edit took 6 hours", likes: 91200, views: 560000, video_url: "" },
  { id: "sv_11", thumbnail: "https://picsum.photos/seed/sv11/400/700", username: "lily.rose", avatar: "https://i.pravatar.cc/150?img=9", caption: "Felt cute, deleted later", likes: 44500, views: 290000, video_url: "" },
  { id: "sv_12", thumbnail: "https://picsum.photos/seed/sv12/400/700", username: "dance.master", avatar: "https://i.pravatar.cc/150?img=22", caption: "New choreo drop", likes: 201000, views: 1500000, video_url: "" },
  { id: "sv_13", thumbnail: "https://picsum.photos/seed/sv13/400/700", username: "chef.nina", avatar: "https://i.pravatar.cc/150?img=25", caption: "30 second recipe", likes: 78900, views: 520000, video_url: "" },
  { id: "sv_14", thumbnail: "https://picsum.photos/seed/sv14/400/700", username: "travel.mike", avatar: "https://i.pravatar.cc/150?img=18", caption: "Bali sunset hits different", likes: 167000, views: 1100000, video_url: "" },
  { id: "sv_15", thumbnail: "https://picsum.photos/seed/sv15/400/700", username: "comedy.king", avatar: "https://i.pravatar.cc/150?img=30", caption: "When the beat drops", likes: 334000, views: 2800000, video_url: "" },
  { id: "sv_16", thumbnail: "https://picsum.photos/seed/sv16/400/700", username: "art.inspo", avatar: "https://i.pravatar.cc/150?img=35", caption: "Speed paint challenge", likes: 29100, views: 180000, video_url: "" },
];

/* ══════════════════════════════════════════════════════════════════════
   VIDEO CARD — TikTok-style portrait card in the grid
   ══════════════════════════════════════════════════════════════════════ */
function VideoCard({ video, index, onClick }) {
  return (
    <div
      className="video-card"
      style={{ animationDelay: (index * 40) + "ms" }}
      onClick={() => onClick(video)}
    >
      {/* Thumbnail */}
      <div className="video-card-thumb">
        <img src={video.thumbnail} alt="" loading="lazy" />
        {/* Play icon overlay */}
        <div className="video-card-play">
          <Play size={20} fill="rgba(255,255,255,0.9)" style={{ color: "rgba(255,255,255,0.9)" }} />
        </div>
        {/* Views badge */}
        <div className="video-card-views">
          <Play size={9} fill="#fff" style={{ color: "#fff" }} />
          <span>{formatCount(video.views)}</span>
        </div>
      </div>
      {/* Info */}
      <div className="video-card-info">
        <div className="video-card-avatar">
          <img src={video.avatar} alt="" loading="lazy" />
        </div>
        <div className="video-card-text">
          <p className="video-card-caption">{video.caption}</p>
          <p className="video-card-username">@{video.username}</p>
        </div>
        <div className="video-card-likes">
          <Heart size={11} fill="currentColor" />
          <span>{formatCount(video.likes)}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   VIDEO PREVIEW MODAL — Tap a video to preview it
   ══════════════════════════════════════════════════════════════════════ */
function VideoPreview({ video, sound, onClose, onNavigate }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(video.likes);
  const [showHeart, setShowHeart] = useState(false);

  const handleDoubleTap = (e) => {
    if (!liked) {
      setLiked(true);
      setLikeCount(c => c + 1);
    }
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 800);
    if (navigator.vibrate) navigator.vibrate(25);
  };

  return (
    <div className="preview-overlay" onClick={onClose}>
      <div className="preview-sheet" onClick={e => e.stopPropagation()}>
        {/* Close */}
        <button className="preview-close" onClick={onClose}>
          <ArrowLeft size={20} />
        </button>

        {/* Video area */}
        <div className="preview-video" onClick={handleDoubleTap}>
          <img src={video.thumbnail} alt="" className="preview-thumbnail" />
          {showHeart && <div className="preview-heart">❤️</div>}
          <div className="preview-play-large">
            <Play size={40} fill="rgba(255,255,255,0.8)" style={{ color: "rgba(255,255,255,0.8)" }} />
          </div>
        </div>

        {/* Side actions */}
        <div className="preview-actions">
          <button
            className="preview-action-btn"
            style={{ color: liked ? "var(--danger-color)" : "#fff" }}
            onClick={() => {
              setLiked(!liked);
              setLikeCount(c => liked ? c - 1 : c + 1);
            }}
          >
            <Heart size={26} fill={liked ? "currentColor" : "none"} />
            <span>{formatCount(likeCount)}</span>
          </button>
          <button className="preview-action-btn" style={{ color: "#fff" }}>
            <MessageCircle size={26} />
            <span>{formatCount(Math.floor(video.views * 0.003))}</span>
          </button>
          <button
            className="preview-action-btn"
            style={{ color: saved ? "var(--warning-color)" : "#fff" }}
            onClick={() => setSaved(!saved)}
          >
            <Bookmark size={26} fill={saved ? "currentColor" : "none"} />
            <span>Save</span>
          </button>
          <button className="preview-action-btn" style={{ color: "#fff" }}>
            <Share2 size={26} />
            <span>Share</span>
          </button>
        </div>

        {/* Bottom info */}
        <div className="preview-bottom">
          <div className="preview-user" onClick={() => { onClose(); onNavigate(video.username); }}>
            <img src={video.avatar} alt="" className="preview-user-avatar" />
            <span className="preview-user-name">@{video.username}</span>
            <Plus size={14} style={{ color: "var(--accent-color)" }} />
          </div>
          <p className="preview-caption">{video.caption}</p>
          <div className="preview-sound-tag">
            <Music size={11} />
            <span>{sound?.name || "Original Sound"} — {sound?.artist || "Creator"}</span>
          </div>
        </div>

        {/* Use Sound CTA */}
        <button
          className="preview-use-sound"
          onClick={() => { onClose(); onNavigate("_use_sound"); }}
        >
          <Disc3 size={16} />
          Use this sound
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   MAIN SOUND PAGE
   ══════════════════════════════════════════════════════════════════════ */
export default function SoundPage() {
  const navigate = useNavigate();
  const { soundId } = useParams();
  const location = useLocation();
  const scrollRef = useRef(null);
  const sentinelRef = useRef(null);

  const [sound, setSound] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [previewVideo, setPreviewVideo] = useState(null);

  /* Parse incoming state */
  const incomingSound = location.state?.sound;

  /* ── Fetch sound info ── */
  useEffect(() => {
    const fetchSound = async () => {
      setLoading(true);
      try {
        if (incomingSound) {
          setSound(incomingSound);
        } else if (soundId) {
          const res = await axios.get(`${API_BASE}/api/sounds/${soundId}`, { headers: getAuthHeaders(), timeout: 6000 });
          if (res.data) { setSound(res.data); }
          else { setSound(MOCK_SOUNDS[soundId] || MOCK_SOUNDS["default"]); }
        } else {
          setSound(MOCK_SOUNDS["default"]);
        }
      } catch {
        setSound(MOCK_SOUNDS[soundId] || MOCK_SOUNDS["default"]);
      } finally {
        setLoading(false);
      }
    };
    fetchSound();
  }, [soundId, incomingSound]);

  /* ── Fetch videos for this sound ── */
  const fetchVideos = useCallback(async (pageNum, append = false) => {
    if (!sound) return;
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);

    try {
      const res = await axios.get(`${API_BASE}/api/sounds/${sound.id || soundId}/videos`, {
        headers: getAuthHeaders(),
        params: { page: pageNum, limit: 16 },
        timeout: 8000,
      });
      if (res.data && (res.data.videos || res.data)) {
        const fetched = res.data.videos || res.data;
        if (Array.isArray(fetched) && fetched.length > 0) {
          setVideos(prev => append ? [...prev, ...fetched] : fetched);
          setHasMore(fetched.length >= 16);
          setPage(pageNum);
          return;
        }
      }
      /* Mock fallback */
      await new Promise(r => setTimeout(r, 300));
      const mockSlice = MOCK_SOUND_VIDEOS.slice(0, pageNum * 16);
      setVideos(prev => append ? [...prev, ...mockSlice.slice(prev.length)] : mockSlice);
      setHasMore(mockSlice.length < MOCK_SOUND_VIDEOS.length);
      setPage(pageNum);
    } catch {
      await new Promise(r => setTimeout(r, 300));
      const mockSlice = MOCK_SOUND_VIDEOS.slice(0, pageNum * 16);
      setVideos(prev => append ? [...prev, ...mockSlice.slice(prev.length)] : mockSlice);
      setHasMore(mockSlice.length < MOCK_SOUND_VIDEOS.length);
      setPage(pageNum);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [sound, soundId]);

  useEffect(() => {
    if (sound) fetchVideos(1, false);
  }, [sound, fetchVideos]);

  /* ── Infinite scroll ── */
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loadingMore && !loading) {
          fetchVideos(page + 1, true);
        }
      },
      { rootMargin: "400px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loadingMore, loading, page, fetchVideos]);

  /* ── Handlers ── */
  const handlePreview = (video) => {
    setPreviewVideo(video);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const handlePreviewNavigate = (target) => {
    setPreviewVideo(null);
    if (target === "_use_sound") {
      navigate("/record");
    } else if (target) {
      navigate(`/viewprofile/${target}`);
    }
  };

  /* ── Loading state ── */
  if (loading) {
    return (
      <div className="sound-page" style={{ background: "var(--bg-primary)" }}>
        <style>{SOUND_STYLES}</style>
        <div className="sound-loading">
          <div className="sound-loading-disc">
            <Disc3 size={40} className="spin-slow" />
          </div>
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Loading sound...</p>
        </div>
      </div>
    );
  }

  if (!sound) {
    return (
      <div className="sound-page" style={{ background: "var(--bg-primary)" }}>
        <style>{SOUND_STYLES}</style>
        <div className="sound-loading">
          <Music size={40} style={{ color: "var(--text-dim)" }} />
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Sound not found</p>
          <button className="sound-back-btn" onClick={() => navigate(-1)}>Go Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="sound-page" style={{ background: "var(--bg-primary)" }}>
      <style>{SOUND_STYLES}</style>

      {/* ═══ HEADER ═══ */}
      <div className="sound-header">
        <button className="sound-back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={20} />
        </button>
        <div className="sound-header-title">
          <Music size={16} />
          <span>Sound</span>
        </div>
        <button className="sound-header-more">
          <MoreHorizontal size={20} />
        </button>
      </div>

      {/* ═══ SCROLLABLE CONTENT ═══ */}
      <div className="sound-scroll" ref={scrollRef}>
        {/* ── Sound Info Card ── */}
        <div className="sound-info-card">
          {/* Cover art with disc */}
          <div className="sound-cover-wrap">
            <div className="sound-cover-ring" />
            <div className="sound-cover">
              <img src={sound.cover} alt={sound.name} />
              {isPlaying && <div className="sound-cover-disc-overlay" />}
            </div>
            {/* Play / Pause */}
            <button
              className="sound-play-btn"
              onClick={() => setIsPlaying(!isPlaying)}
            >
              {isPlaying ? <Pause size={22} fill="#fff" /> : <Play size={22} fill="#fff" style={{ marginLeft: 2 }} />}
            </button>
          </div>

          {/* Details */}
          <div className="sound-details">
            <h1 className="sound-name">{sound.name}</h1>
            <p className="sound-artist">{sound.artist}</p>

            {sound.is_original && (
              <span className="sound-original-badge">
                <Disc3 size={10} /> Original Sound
              </span>
            )}

            <div className="sound-stats">
              <div className="sound-stat">
                <Film size={13} />
                <span className="sound-stat-num">{formatCount(sound.videos_count)}</span>
                <span className="sound-stat-label">videos</span>
              </div>
              <div className="sound-stat-divider" />
              <div className="sound-stat">
                <Users size={13} />
                <span className="sound-stat-num">{formatCount(sound.uses_count)}</span>
                <span className="sound-stat-label">uses</span>
              </div>
            </div>

            {/* Creator */}
            <div className="sound-creator" onClick={() => navigate(`/viewprofile/${sound.created_by?.id}`)}>
              <img src={sound.created_by?.avatar} alt="" className="sound-creator-avatar" />
              <div className="sound-creator-info">
                <p className="sound-creator-label">Created by</p>
                <p className="sound-creator-name">@{sound.created_by?.username}</p>
              </div>
              <button className="sound-follow-btn" onClick={(e) => { e.stopPropagation(); }}>
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Action Buttons ── */}
        <div className="sound-actions">
          <button
            className="sound-use-btn"
            onClick={() => navigate("/record", { state: { soundId: sound.id, soundName: sound.name, soundArtist: sound.artist } })}
          >
            <Disc3 size={18} />
            Use this sound
          </button>
          <button
            className={`sound-save-btn ${isSaved ? "sound-saved" : ""}`}
            onClick={() => {
              setIsSaved(!isSaved);
              if (navigator.vibrate) navigator.vibrate(15);
            }}
          >
            <Bookmark size={18} fill={isSaved ? "currentColor" : "none"} />
            {isSaved ? "Saved" : "Save"}
          </button>
          <button className="sound-share-btn" onClick={() => {
            if (navigator.clipboard) {
              navigator.clipboard.writeText(window.location.href);
            }
          }}>
            <Share2 size={18} />
          </button>
        </div>

        {/* ── Section Header ── */}
        <div className="sound-section-header">
          <div className="sound-section-left">
            <h2 className="sound-section-title">Videos using this sound</h2>
            <span className="sound-section-count">{formatCount(sound.videos_count)}</span>
          </div>
          <div className="sound-section-tabs">
            <button className="sound-tab sound-tab-active">Popular</button>
            <button className="sound-tab">Newest</button>
            <button className="sound-tab">Following</button>
          </div>
        </div>

        {/* ── Video Grid ── */}
        <div className="sound-grid">
          {videos.map((video, i) => (
            <VideoCard
              key={video.id}
              video={video}
              index={i}
              onClick={handlePreview}
            />
          ))}
        </div>

        {/* ── Load more / empty ── */}
        {loadingMore && (
          <div className="sound-load-more">
            <div className="sound-load-spinner" />
            <span>Loading more...</span>
          </div>
        )}

        {!hasMore && videos.length > 0 && (
          <div className="sound-end">
            <div className="sound-end-line" />
            <span>You've seen all videos for this sound</span>
            <div className="sound-end-line" />
          </div>
        )}

        {!loading && videos.length === 0 && (
          <div className="sound-empty">
            <Music size={40} style={{ color: "var(--text-dim)", marginBottom: 12 }} />
            <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No videos yet using this sound</p>
            <button
              className="sound-use-btn"
              style={{ marginTop: 16, display: "inline-flex" }}
              onClick={() => navigate("/record")}
            >
              <Disc3 size={16} />
              Be the first to use it
            </button>
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} style={{ height: 1 }} />

        {/* Bottom spacing for nav */}
        <div style={{ height: 80 }} />
      </div>

      {/* ═══ VIDEO PREVIEW MODAL ═══ */}
      {previewVideo && (
        <VideoPreview
          video={previewVideo}
          sound={sound}
          onClose={() => setPreviewVideo(null)}
          onNavigate={handlePreviewNavigate}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   STYLES
   ══════════════════════════════════════════════════════════════════════ */
const SOUND_STYLES = `
  @keyframes spinSlow { to { transform: rotate(360deg); } }
  @keyframes cardIn {
    from { opacity:0; transform:scale(0.92) translateY(12px); }
    to   { opacity:1; transform:scale(1) translateY(0); }
  }
  @keyframes sheetUp {
    from { transform:translateY(100%); opacity:0; }
    to   { transform:translateY(0); opacity:1; }
  }
  @keyframes heartFloat {
    0%   { opacity:0; transform:translate(-50%,-50%) scale(0.3); }
    20%  { opacity:1; transform:translate(-50%,-50%) scale(1.3) rotate(15deg); }
    50%  { transform:translate(-50%,-55%) scale(1); }
    100% { opacity:0; transform:translate(-50%,-170%) scale(0.5); }
  }
  @keyframes discPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255,43,84,0.3); }
    50%      { box-shadow: 0 0 0 10px rgba(255,43,84,0); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes fadeIn {
    from { opacity:0; }
    to   { opacity:1; }
  }

  .spin-slow { animation: spinSlow 3s linear infinite; }

  .sound-page {
    position: fixed; inset: 0; overflow: hidden;
    display: flex; flex-direction: column;
    font-family: inherit;
  }

  /* Loading */
  .sound-loading {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 16px;
  }
  .sound-loading-disc {
    width: 64px; height: 64px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--bg-tertiary); color: var(--accent-color);
  }

  /* Header */
  .sound-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px; position: relative; z-index: 10;
    background: var(--bg-primary);
    border-bottom: 1px solid var(--border-color);
  }
  .sound-back-btn {
    width: 36px; height: 36px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--bg-tertiary); border: none;
    color: var(--text-primary); cursor: pointer;
    transition: background 0.15s;
  }
  .sound-back-btn:hover { background: var(--bg-hover); }
  .sound-back-btn:active { transform: scale(0.92); }
  .sound-header-title {
    display: flex; align-items: center; gap: 6px;
    font-size: 16px; font-weight: 700;
    color: var(--text-primary);
  }
  .sound-header-more {
    width: 36px; height: 36px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: transparent; border: none;
    color: var(--text-primary); cursor: pointer;
  }

  /* Scroll */
  .sound-scroll {
    flex: 1; overflow-y: auto; overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    animation: fadeIn 0.2s ease;
  }
  .sound-scroll::-webkit-scrollbar { display: none; }

  /* ── Sound Info Card ── */
  .sound-info-card {
    display: flex; flex-direction: column; align-items: center;
    padding: 28px 20px 20px; gap: 20px;
  }

  .sound-cover-wrap {
    position: relative; width: 120px; height: 120px;
  }
  .sound-cover-ring {
    position: absolute; inset: -4px; border-radius: 50%;
    background: conic-gradient(from 0deg, #ff2d55, #ff6b35, #ffd700, #00f2ea, #ff2d55);
    animation: spinSlow 4s linear infinite;
  }
  .sound-cover {
    position: relative; width: 100%; height: 100%;
    border-radius: 50%; overflow: hidden;
    border: 3px solid var(--bg-primary);
  }
  .sound-cover img {
    width: 100%; height: 100%; object-fit: cover;
  }
  .sound-cover-disc-overlay {
    position: absolute; inset: 0; border-radius: 50%;
    background: radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.15) 100%);
    animation: spinSlow 3s linear infinite;
  }
  .sound-play-btn {
    position: absolute; bottom: -4px; right: -4px;
    width: 38px; height: 38px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--accent-color); border: 3px solid var(--bg-primary);
    color: #fff; cursor: pointer;
    transition: transform 0.2s, box-shadow 0.2s;
    box-shadow: 0 2px 12px rgba(255,43,84,0.4);
  }
  .sound-play-btn:hover { transform: scale(1.1); }
  .sound-play-btn:active { transform: scale(0.95); }

  .sound-details {
    text-align: center; display: flex; flex-direction: column;
    align-items: center; gap: 6px;
  }
  .sound-name {
    font-size: 20px; font-weight: 800;
    color: var(--text-primary); margin: 0;
    line-height: 1.2;
  }
  .sound-artist {
    font-size: 14px; color: var(--text-muted);
    margin: 0; font-weight: 500;
  }
  .sound-original-badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 3px 10px; border-radius: 20px;
    font-size: 11px; font-weight: 600;
    background: var(--accent-glow);
    color: var(--accent-color);
    border: 1px solid var(--accent-color);
    margin-top: 2px;
  }
  .sound-stats {
    display: flex; align-items: center; gap: 16px;
    margin-top: 8px; padding: 10px 24px;
    background: var(--bg-tertiary);
    border-radius: 20px;
    border: 1px solid var(--border-color);
  }
  .sound-stat {
    display: flex; align-items: center; gap: 5px;
    color: var(--text-muted);
  }
  .sound-stat-num {
    font-size: 15px; font-weight: 700;
    color: var(--text-primary);
  }
  .sound-stat-label {
    font-size: 12px;
  }
  .sound-stat-divider {
    width: 1px; height: 20px;
    background: var(--border-color);
  }

  /* Creator row */
  .sound-creator {
    display: flex; align-items: center; gap: 10px;
    margin-top: 8px; padding: 8px 14px;
    background: var(--bg-tertiary);
    border-radius: 16px;
    border: 1px solid var(--border-color);
    cursor: pointer; width: 100%; max-width: 280px;
    transition: background 0.15s;
  }
  .sound-creator:hover { background: var(--bg-hover); }
  .sound-creator-avatar {
    width: 36px; height: 36px; border-radius: 50%;
    object-fit: cover; flex-shrink: 0;
  }
  .sound-creator-info { flex: 1; text-align: left; }
  .sound-creator-label {
    font-size: 10px; color: var(--text-dim); margin: 0;
    text-transform: uppercase; letter-spacing: 0.5px; font-weight: 600;
  }
  .sound-creator-name {
    font-size: 13px; color: var(--text-primary); margin: 0;
    font-weight: 600;
  }
  .sound-follow-btn {
    width: 30px; height: 30px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: var(--accent-color); border: none;
    color: #fff; cursor: pointer; flex-shrink: 0;
    transition: transform 0.2s, box-shadow 0.2s;
  }
  .sound-follow-btn:hover {
    transform: scale(1.1);
    box-shadow: 0 0 16px rgba(255,43,84,0.4);
  }
  .sound-follow-btn:active { transform: scale(0.9); }

  /* ── Action Buttons ── */
  .sound-actions {
    display: flex; align-items: center; gap: 10px;
    padding: 0 20px 20px;
  }
  .sound-use-btn {
    flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
    padding: 12px 20px; border-radius: 12px;
    font-size: 14px; font-weight: 700;
    background: var(--accent-gradient);
    border: none; color: #fff; cursor: pointer;
    transition: transform 0.15s, box-shadow 0.15s;
    box-shadow: 0 4px 20px rgba(255,43,84,0.3);
  }
  .sound-use-btn:hover {
    transform: scale(1.02);
    box-shadow: 0 6px 28px rgba(255,43,84,0.45);
  }
  .sound-use-btn:active { transform: scale(0.97); }
  .sound-save-btn {
    display: flex; align-items: center; justify-content: center; gap: 6px;
    padding: 12px 18px; border-radius: 12px;
    font-size: 13px; font-weight: 600;
    background: var(--bg-tertiary);
    border: 1px solid var(--border-color);
    color: var(--text-muted); cursor: pointer;
    transition: all 0.2s;
  }
  .sound-save-btn:hover { background: var(--bg-hover); }
  .sound-save-btn.sound-saved {
    background: var(--accent-glow);
    color: var(--accent-color);
    border-color: var(--accent-color);
  }
  .sound-share-btn {
    width: 46px; height: 46px; border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    background: var(--bg-tertiary);
    border: 1px solid var(--border-color);
    color: var(--text-muted); cursor: pointer;
    transition: all 0.15s; flex-shrink: 0;
  }
  .sound-share-btn:hover { background: var(--bg-hover); color: var(--text-primary); }

  /* ── Section Header ── */
  .sound-section-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 4px 20px 12px; flex-wrap: wrap; gap: 8px;
  }
  .sound-section-left {
    display: flex; align-items: baseline; gap: 8px;
  }
  .sound-section-title {
    font-size: 16px; font-weight: 700;
    color: var(--text-primary); margin: 0;
  }
  .sound-section-count {
    font-size: 13px; font-weight: 600;
    color: var(--text-dim);
  }
  .sound-section-tabs {
    display: flex; gap: 2px;
    background: var(--bg-tertiary);
    border-radius: 10px; padding: 2px;
    border: 1px solid var(--border-color);
  }
  .sound-tab {
    padding: 6px 14px; border-radius: 8px;
    font-size: 12px; font-weight: 600;
    background: transparent; border: none;
    color: var(--text-dim); cursor: pointer;
    transition: all 0.2s;
  }
  .sound-tab-active {
    background: var(--bg-primary);
    color: var(--text-primary);
    box-shadow: 0 1px 4px rgba(0,0,0,0.15);
  }

  /* ── Video Grid ── */
  .sound-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2px; padding: 0 2px;
  }
  @media (min-width: 500px) {
    .sound-grid { grid-template-columns: repeat(4, 1fr); }
  }
  @media (min-width: 768px) {
    .sound-grid { grid-template-columns: repeat(5, 1fr); gap: 4px; padding: 0 4px; }
  }

  /* ── Video Card ── */
  .video-card {
    cursor: pointer; position: relative;
    opacity: 0;
    animation: cardIn 0.4s ease forwards;
  }
  .video-card-thumb {
    position: relative; width: 100%;
    aspect-ratio: 9/16; overflow: hidden;
    background: var(--bg-tertiary);
  }
  .video-card-thumb img {
    width: 100%; height: 100%; object-fit: cover;
    transition: transform 0.3s ease;
  }
  .video-card:hover .video-card-thumb img {
    transform: scale(1.05);
  }
  .video-card-play {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    opacity: 0; transition: opacity 0.2s;
    background: rgba(0,0,0,0.2);
  }
  .video-card:hover .video-card-play { opacity: 1; }
  .video-card-views {
    position: absolute; bottom: 6px; left: 6px;
    display: flex; align-items: center; gap: 3px;
    padding: 2px 6px; border-radius: 4px;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(4px);
    font-size: 10px; font-weight: 600; color: #fff;
  }
  .video-card-info {
    display: flex; align-items: flex-start; gap: 6px;
    padding: 6px 4px 8px;
  }
  .video-card-avatar {
    width: 22px; height: 22px; border-radius: 50%;
    overflow: hidden; flex-shrink: 0;
    margin-top: 1px;
  }
  .video-card-avatar img {
    width: 100%; height: 100%; object-fit: cover;
  }
  .video-card-text { flex: 1; min-width: 0; }
  .video-card-caption {
    font-size: 11px; font-weight: 500;
    color: var(--text-primary); margin: 0;
    display: -webkit-box; -webkit-line-clamp: 2;
    -webkit-box-orient: vertical; overflow: hidden;
    line-height: 1.3;
  }
  .video-card-username {
    font-size: 10px; color: var(--text-dim); margin: 2px 0 0;
  }
  .video-card-likes {
    display: flex; align-items: center; gap: 2px;
    font-size: 10px; color: var(--text-dim);
    flex-shrink: 0; margin-top: 2px;
  }

  /* ── Load More ── */
  .sound-load-more {
    display: flex; align-items: center; justify-content: center;
    gap: 10px; padding: 24px;
    color: var(--text-muted); font-size: 13px;
  }
  .sound-load-spinner {
    width: 18px; height: 18px; border-radius: 50%;
    border: 2px solid var(--border-color);
    border-top-color: var(--accent-color);
    animation: spinSlow 0.8s linear infinite;
  }

  /* ── End ── */
  .sound-end {
    display: flex; align-items: center; gap: 12px;
    padding: 28px 20px;
    color: var(--text-dim); font-size: 12px;
  }
  .sound-end-line {
    flex: 1; height: 1px;
    background: var(--border-color);
  }

  /* ── Empty ── */
  .sound-empty {
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 48px 20px;
  }

  /* ══════════════════════════════════════════════════════════════════
     VIDEO PREVIEW MODAL
     ══════════════════════════════════════════════════════════════════ */
  .preview-overlay {
    position: fixed; inset: 0; z-index: 100;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(8px);
    animation: fadeIn 0.2s ease;
  }
  .preview-sheet {
    position: absolute; bottom: 0; left: 0; right: 0;
    max-height: 85vh;
    background: var(--bg-primary);
    border-radius: 20px 20px 0 0;
    overflow: hidden;
    animation: sheetUp 0.35s cubic-bezier(0.18, 0.9, 0.32, 1);
    display: flex; flex-direction: column;
  }
  .preview-close {
    position: absolute; top: 12px; left: 12px; z-index: 10;
    width: 36px; height: 36px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,0.5); backdrop-filter: blur(10px);
    border: none; color: #fff; cursor: pointer;
  }
  .preview-video {
    position: relative; width: 100%;
    aspect-ratio: 9/16; max-height: 55vh;
    overflow: hidden; background: #000;
  }
  .preview-thumbnail {
    width: 100%; height: 100%; object-fit: cover;
  }
  .preview-play-large {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    opacity: 0.7;
  }
  .preview-heart {
    position: absolute; font-size: 80px;
    left: 50%; top: 40%;
    pointer-events: none;
    animation: heartFloat 0.8s ease forwards;
    z-index: 5;
  }

  /* Preview side actions */
  .preview-actions {
    position: absolute; right: 10px; bottom: 20px;
    display: flex; flex-direction: column; gap: 18px;
    z-index: 5;
  }
  .preview-action-btn {
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    background: none; border: none; cursor: pointer;
    color: #fff; padding: 0;
    transition: transform 0.15s;
  }
  .preview-action-btn:active { transform: scale(0.85); }
  .preview-action-btn span {
    font-size: 10px; font-weight: 600;
    text-shadow: 0 1px 3px rgba(0,0,0,0.5);
  }

  /* Preview bottom */
  .preview-bottom {
    padding: 14px 16px 8px;
  }
  .preview-user {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 8px; cursor: pointer;
  }
  .preview-user-avatar {
    width: 32px; height: 32px; border-radius: 50%;
    object-fit: cover;
  }
  .preview-user-name {
    font-size: 14px; font-weight: 700; color: #fff;
  }
  .preview-caption {
    font-size: 13px; color: rgba(255,255,255,0.85);
    margin: 0 0 6px; line-height: 1.4;
    display: -webkit-box; -webkit-line-clamp: 2;
    -webkit-box-orient: vertical; overflow: hidden;
  }
  .preview-sound-tag {
    display: flex; align-items: center; gap: 5px;
    font-size: 12px; color: rgba(255,255,255,0.6);
  }

  /* Use sound CTA */
  .preview-use-sound {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    margin: 8px 16px 16px; padding: 11px;
    border-radius: 12px; font-size: 14px; font-weight: 700;
    background: var(--accent-gradient);
    border: none; color: #fff; cursor: pointer;
    transition: transform 0.15s;
    box-shadow: 0 4px 16px rgba(255,43,84,0.3);
  }
  .preview-use-sound:hover { transform: scale(1.02); }
  .preview-use-sound:active { transform: scale(0.97); }
`;
