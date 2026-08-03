import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft, Play, Pause, Music, Plus, Heart, MessageCircle,
  Share2, MoreHorizontal, Bookmark, ChevronDown,
  Disc3, Users, Film, Volume2, VolumeX, X, UserPlus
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

const REAL_VIDEO_URLS = [
  "https://media.w3.org/2010/05/sintel/trailer.mp4",
  "https://media.w3.org/2010/05/bunny/trailer.mp4",
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  "https://www.w3schools.com/html/mov_bbb.mp4",
  "https://media.w3.org/2010/05/video/movie_300.mp4",
];

const MOCK_SOUNDS = {
  "golden-hour-jvke": {
    id: "snd_1", name: "Golden Hour", artist: "JVKE",
    cover: "https://picsum.photos/seed/goldenhour/300/300",
    duration: "3:29", is_original: false,
    videos_count: 284000, uses_count: 1420000,
    created_by: { id: "user_jvke", username: "jvke", avatar: "https://i.pravatar.cc/150?img=33" },
  },
  "default": {
    id: "snd_def", name: "Trending Sound", artist: "Original Creator",
    cover: "https://picsum.photos/seed/defaultsound/300/300",
    duration: "0:30", is_original: true,
    videos_count: 52300, uses_count: 210000,
    created_by: { id: "user_def", username: "creator", avatar: "https://i.pravatar.cc/150?img=1" },
  },
};

const MOCK_USERS = [
  { username: "sarah.creates", avatar: "https://i.pravatar.cc/150?img=1", user_id: "u1" },
  { username: "jake.visuals", avatar: "https://i.pravatar.cc/150?img=11", user_id: "u2" },
  { username: "luna.dances", avatar: "https://i.pravatar.cc/150?img=5", user_id: "u3" },
  { username: "mark.w", avatar: "https://i.pravatar.cc/150?img=7", user_id: "u4" },
  { username: "mia.art", avatar: "https://i.pravatar.cc/150?img=9", user_id: "u5" },
  { username: "alex.explores", avatar: "https://i.pravatar.cc/150?img=8", user_id: "u6" },
  { username: "jessica.m", avatar: "https://i.pravatar.cc/150?img=5", user_id: "u7" },
  { username: "dev_omar", avatar: "https://i.pravatar.cc/150?img=12", user_id: "u8" },
  { username: "sunny_days", avatar: "https://i.pravatar.cc/150?img=20", user_id: "u9" },
  { username: "filmfan99", avatar: "https://i.pravatar.cc/150?img=15", user_id: "u10" },
  { username: "lily.rose", avatar: "https://i.pravatar.cc/150?img=9", user_id: "u11" },
  { username: "dance.master", avatar: "https://i.pravatar.cc/150?img=22", user_id: "u12" },
  { username: "chef.nina", avatar: "https://i.pravatar.cc/150?img=25", user_id: "u13" },
  { username: "travel.mike", avatar: "https://i.pravatar.cc/150?img=18", user_id: "u14" },
  { username: "comedy.king", avatar: "https://i.pravatar.cc/150?img=30", user_id: "u15" },
  { username: "art.inspo", avatar: "https://i.pravatar.cc/150?img=35", user_id: "u16" },
];

const MOCK_CAPTIONS = [
  "Golden hour vibes 🌅", "Cinematic transitions", "Learned this in 2 days 💃",
  "POV: you finally get it right", "Painting with coffee ☕🎨",
  "Found this hidden spot 🏔️", "Outfit check ✨", "Code to this beat 💻",
  "Morning routine", "This edit took 6 hours", "Felt cute, deleted later",
  "New choreo drop 🔥", "30 second recipe 🍜", "Bali sunset hits different",
  "When the beat drops 😂", "Speed paint challenge 🎨",
];

const MOCK_SOUND_VIDEOS = MOCK_USERS.map((u, i) => ({
  id: "sv_" + (i + 1),
  video_url: REAL_VIDEO_URLS[i % REAL_VIDEO_URLS.length],
  username: u.username,
  avatar: u.avatar,
  user_id: u.user_id,
  caption: MOCK_CAPTIONS[i % MOCK_CAPTIONS.length],
  likes: Math.floor(Math.random() * 300000) + 5000,
  comments_count: Math.floor(Math.random() * 5000) + 50,
  shares: Math.floor(Math.random() * 10000) + 100,
  saves: Math.floor(Math.random() * 20000) + 200,
  views: Math.floor(Math.random() * 2000000) + 50000,
}));

/* ══════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════════════════════════════════ */
export default function SoundPage() {
  const navigate = useNavigate();
  const { soundId } = useParams();
  const location = useLocation();

  const containerRef = useRef(null);
  const headerRef = useRef(null);
  const videoRefs = useRef([]);
  const slideRefs = useRef([]);
  const loadMoreRef = useRef(null);
  const lastTapRef = useRef(0);
  const isMountedRef = useRef(true);

  const [sound, setSound] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);

  const [activeVideoIndex, setActiveVideoIndex] = useState(-1);
  const [isMuted, setIsMuted] = useState(true);
  const [needsTap, setNeedsTap] = useState(true);
  const [showTopBar, setShowTopBar] = useState(false);
  const [isSoundSaved, setIsSoundSaved] = useState(false);

  /* Animation states */
  const [heartAnimation, setHeartAnimation] = useState(null);
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [likeAnimating, setLikeAnimating] = useState({});
  const [saveAnimating, setSaveAnimating] = useState({});
  const [likedVideos, setLikedVideos] = useState({});
  const [savedVideos, setSavedVideos] = useState({});

  const incomingSound = location.state?.sound;

  /* ── Fetch sound ── */
  useEffect(() => {
    (async () => {
      try {
        if (incomingSound) { setSound(incomingSound); }
        else if (soundId) {
          const res = await axios.get(`${API_BASE}/api/sounds/${soundId}`, { headers: getAuthHeaders(), timeout: 6000 });
          if (res.data) setSound(res.data);
          else setSound(MOCK_SOUNDS[soundId] || MOCK_SOUNDS["default"]);
        } else {
          setSound(MOCK_SOUNDS["default"]);
        }
      } catch { setSound(MOCK_SOUNDS[soundId] || MOCK_SOUNDS["default"]); }
      finally { if (isMountedRef.current) setLoading(false); }
    })();
  }, []);

  /* ── Fetch videos ── */
  const fetchVideos = useCallback(async (p, append) => {
    if (p === 1) setLoading(true); else setLoadingMore(true);
    try {
      const res = await axios.get(`${API_BASE}/api/sounds/${sound?.id || soundId}/videos`, {
        headers: getAuthHeaders(), params: { page: p, limit: 16 }, timeout: 8000,
      });
      if (res.data && (res.data.videos || res.data)) {
        const f = res.data.videos || res.data;
        if (Array.isArray(f) && f.length > 0) {
          setVideos(prev => append ? [...prev, ...f] : f);
          setHasMore(f.length >= 16); setPage(p); return;
        }
      }
      throw 0;
    } catch {
      await new Promise(r => setTimeout(r, 250));
      const slice = MOCK_SOUND_VIDEOS.slice(0, p * 16);
      setVideos(prev => append ? [...prev, ...slice.slice(prev.length)] : slice);
      setHasMore(slice.length < MOCK_SOUND_VIDEOS.length); setPage(p);
    } finally { if (isMountedRef.current) { setLoading(false); setLoadingMore(false); } }
  }, [sound, soundId]);

  useEffect(() => { if (sound) fetchVideos(1, false); }, [sound, fetchVideos]);

  /* ── IntersectionObserver: auto-play + load more ── */
  useEffect(() => {
    if (!videos.length) return;
    const container = containerRef.current;
    if (!container) return;

    /* Video visibility observer */
    const vidObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.55) {
          const idx = parseInt(entry.target.dataset.vi);
          if (!isNaN(idx)) setActiveVideoIndex(idx);
        }
      });
    }, { root: container, threshold: [0.55] });

    slideRefs.current.forEach(el => { if (el) vidObs.observe(el); });

    /* Load-more observer */
    const lmObs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore && !loadingMore && !loading) {
        fetchVideos(page + 1, true);
      }
    }, { rootMargin: "600px" });
    if (loadMoreRef.current) lmObs.observe(loadMoreRef.current);

    return () => { vidObs.disconnect(); lmObs.disconnect(); };
  }, [videos, hasMore, loadingMore, loading, page, fetchVideos]);

  /* ── Scroll: show/hide top bar ── */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => { setShowTopBar(el.scrollTop > 200); };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  /* ── Auto-play active video ── */
  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === activeVideoIndex && !needsTap) {
        v.currentTime = 0; v.muted = isMuted; v.play().catch(() => {});
      } else {
        v.pause();
      }
    });
  }, [activeVideoIndex, needsTap, isMuted]);

  /* ── Scroll to top (sound info) ── */
  const scrollToTop = () => {
    containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ── Video tap ── */
  const handleVideoTap = useCallback((e, video, index) => {
    e.preventDefault();
    if (needsTap) { setNeedsTap(false); const v = videoRefs.current[index]; if (v) { v.muted = isMuted; v.play().catch(() => {}); } return; }
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      const id = Date.now();
      setHeartAnimation({ id, x: e.clientX, y: e.clientY });
      setTimeout(() => setHeartAnimation(null), 900);
      handleLike(null, video, index);
    } else {
      lastTapRef.current = now;
      const v = videoRefs.current[index];
      if (v) v.paused ? v.play() : v.pause();
    }
  }, [needsTap, isMuted]);

  /* ── Like ── */
  const handleLike = (e, video, index) => {
    e?.stopPropagation();
    const wasLiked = likedVideos[video.id];
    setLikedVideos(prev => ({ ...prev, [video.id]: !wasLiked }));
    setVideos(prev => prev.map(v => v.id === video.id ? { ...v, likes: v.likes + (wasLiked ? -1 : 1) } : v));
    if (!wasLiked) {
      setLikeAnimating(prev => ({ ...prev, [video.id]: true }));
      setTimeout(() => setLikeAnimating(prev => ({ ...prev, [video.id]: false })), 500);
      const hearts = Array.from({ length: 6 + Math.floor(Math.random() * 4) }, (_, i) => ({
        id: Date.now() + i, x: 15 + Math.random() * 30, delay: i * 70,
        emoji: ["❤️", "💕", "💗", "💖", "♥️"][Math.floor(Math.random() * 5)],
      }));
      setFloatingHearts(hearts);
      setTimeout(() => setFloatingHearts([]), 1800);
      if (navigator.vibrate) navigator.vibrate(30);
    }
  };

  /* ── Save ── */
  const handleSave = (video) => {
    const wasSaved = savedVideos[video.id];
    setSavedVideos(prev => ({ ...prev, [video.id]: !wasSaved }));
    if (!wasSaved) {
      setSaveAnimating(prev => ({ ...prev, [video.id]: true }));
      setTimeout(() => setSaveAnimating(prev => ({ ...prev, [video.id]: false })), 550);
      if (navigator.vibrate) navigator.vibrate(20);
    }
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="sp" style={{ background: "var(--bg-primary)" }}><style>{SP_STYLES}</style>
        <div className="sp-loading"><Disc3 size={40} className="spin-slow" /><p style={{ color: "var(--text-muted)", fontSize: 14 }}>Loading sound...</p></div>
      </div>
    );
  }
  if (!sound) {
    return (
      <div className="sp" style={{ background: "var(--bg-primary)" }}><style>{SP_STYLES}</style>
        <div className="sp-loading"><Music size={40} style={{ color: "var(--text-dim)" }} /><p style={{ color: "var(--text-muted)", fontSize: 14 }}>Sound not found</p>
          <button className="sp-back-sm" onClick={() => navigate(-1)}>Go Back</button></div>
      </div>
    );
  }

  return (
    <div className="sp" style={{ background: "var(--bg-primary)" }}>
      <style>{SP_STYLES}</style>

      {/* Double-tap heart */}
      {heartAnimation && <div className="sp-heart-pop" style={{ left: heartAnimation.x, top: heartAnimation.y }}>❤️</div>}

      {/* ═══ FIXED TOP BAR (appears after scrolling) ═══ */}
      <div className={`sp-topbar ${showTopBar ? "sp-topbar-show" : ""}`}>
        <button className="sp-back-sm" onClick={() => navigate(-1)}><ArrowLeft size={18} /></button>
        <div className="sp-topbar-info" onClick={scrollToTop} style={{ cursor: "pointer" }}>
          <img src={sound.cover} alt="" className="sp-topbar-cover" />
          <div>
            <p className="sp-topbar-name">{sound.name}</p>
            <p className="sp-topbar-artist">{sound.artist}</p>
          </div>
        </div>
        <button className="sp-topbar-mute" onClick={() => setIsMuted(m => !m)}>
          {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* ═══ SCROLL CONTAINER ═══ */}
      <div ref={containerRef} className="sp-scroll">

        {/* ── Sound Info Section ── */}
        <section ref={headerRef} className="sp-info-section">
          <div className="sp-info-inner">
            {/* Back button */}
            <button className="sp-back-sm" onClick={() => navigate(-1)}><ArrowLeft size={20} /></button>

            {/* Cover + Play */}
            <div className="sp-cover-wrap">
              <div className="sp-cover-ring" />
              <div className="sp-cover"><img src={sound.cover} alt={sound.name} /></div>
              <button className="sp-cover-play" onClick={() => {
                setNeedsTap(false);
                const v = videoRefs.current[0];
                if (v) { v.muted = isMuted; v.play().catch(() => {}); }
                containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight, behavior: "smooth" });
              }}>
                <Play size={20} fill="#fff" style={{ marginLeft: 2 }} />
              </button>
            </div>

            {/* Title */}
            <h1 className="sp-sound-name">{sound.name}</h1>
            <p className="sp-sound-artist">{sound.artist}</p>
            {sound.is_original && (
              <span className="sp-original-badge"><Disc3 size={10} /> Original Sound</span>
            )}

            {/* Stats */}
            <div className="sp-stats">
              <div className="sp-stat"><Film size={13} /><b>{formatCount(sound.videos_count)}</b><span>videos</span></div>
              <div className="sp-stat-div" />
              <div className="sp-stat"><Users size={13} /><b>{formatCount(sound.uses_count)}</b><span>uses</span></div>
            </div>

            {/* Creator */}
            <div className="sp-creator-row" onClick={() => navigate(`/viewprofile/${sound.created_by?.id}`)}>
              <img src={sound.created_by?.avatar} alt="" className="sp-creator-avatar" />
              <div className="sp-creator-text">
                <p className="sp-creator-label">Created by</p>
                <p className="sp-creator-name">@{sound.created_by?.username}</p>
              </div>
              <button className="sp-follow-btn" onClick={e => { e.stopPropagation(); }}><Plus size={14} /></button>
            </div>

            {/* Actions */}
            <div className="sp-actions">
              <button className="sp-use-btn" onClick={() => navigate("/record", { state: { soundId: sound.id, soundName: sound.name, soundArtist: sound.artist } })}>
                <Disc3 size={17} /> Use this sound
              </button>
              <button className={`sp-save-btn ${isSoundSaved ? "sp-saved" : ""}`} onClick={() => setIsSoundSaved(s => !s)}>
                <Bookmark size={17} fill={isSoundSaved ? "currentColor" : "none"} />{isSoundSaved ? "Saved" : "Save"}
              </button>
              <button className="sp-share-sm" onClick={() => { if (navigator.clipboard) navigator.clipboard.writeText(window.location.href); }}>
                <Share2 size={17} />
              </button>
            </div>

            {/* Scroll hint */}
            <div className="sp-scroll-hint">
              <ChevronDown size={16} />
              <span>Scroll to see {formatCount(sound.videos_count)} videos</span>
              <ChevronDown size={16} />
            </div>
          </div>
        </section>

        {/* ── Video Slides ── */}
        {videos.map((video, index) => {
          const isActive = index === activeVideoIndex;
          return (
            <section
              key={video.id}
              className="sp-video-slide"
              data-vi={index}
              ref={el => { slideRefs.current[index] = el; }}
            >
              <video
                ref={el => { videoRefs.current[index] = el; }}
                src={video.video_url}
                className="sp-video"
                loop playsInline
                muted={needsTap || isMuted}
                preload="auto"
                onClick={e => handleVideoTap(e, video, index)}
              />

              {/* Bottom gradient */}
              <div className="sp-vid-grad" />

              {/* Tap to play */}
              {needsTap && isActive && (
                <div className="sp-tap-overlay" onClick={e => handleVideoTap(e, video, index)}>
                  <div className="sp-tap-circle"><Play size={26} fill="#fff" style={{ color: "#fff", marginLeft: 3 }} /></div>
                </div>
              )}

              {/* Floating hearts */}
              {isActive && floatingHearts.map(h => (
                <div key={h.id} className="sp-float-heart" style={{ left: h.x + "%", bottom: "60%", animationDelay: h.delay + "ms" }}>{h.emoji}</div>
              ))}

              {/* Caption (left bottom) */}
              <div className={`sp-caption ${isActive ? "sp-caption-in" : ""}`} key={`cap-${index}`}>
                <button className="sp-caption-user" onClick={() => navigate(`/viewprofile/${video.user_id}`)}>@{video.username}</button>
                <p className="sp-caption-text">{video.caption}</p>
                <div className="sp-caption-sound">
                  <Music size={11} /><span>{sound.name} — {sound.artist}</span>
                </div>
              </div>

              {/* Action bar (right side) */}
              <div className="sp-actions-r" key={`act-${index}`}>
                {/* Like */}
                <button className={`sp-act-btn action-icon ${likeAnimating[video.id] ? "like-active" : ""}`} style={{ animationDelay: "60ms" }}
                  onClick={e => handleLike(e, video, index)}>
                  <Heart size={28} fill={likedVideos[video.id] ? "var(--danger-color)" : "none"} style={{ color: likedVideos[video.id] ? "var(--danger-color)" : "#fff" }} />
                  <span>{formatCount(video.likes)}</span>
                </button>
                {/* Comment */}
                <button className="sp-act-btn action-icon" style={{ animationDelay: "120ms" }}>
                  <MessageCircle size={28} /><span>{formatCount(video.comments_count)}</span>
                </button>
                {/* Save */}
                <button className={`sp-act-btn action-icon ${saveAnimating[video.id] ? "bookmark-bounce" : ""}`} style={{ animationDelay: "180ms" }}
                  onClick={() => handleSave(video)}>
                  <Bookmark size={28} fill={savedVideos[video.id] ? "var(--warning-color)" : "none"} style={{ color: savedVideos[video.id] ? "var(--warning-color)" : "#fff" }} />
                  <span>{formatCount(video.saves)}</span>
                </button>
                {/* Share */}
                <button className="sp-act-btn action-icon" style={{ animationDelay: "240ms" }}>
                  <Share2 size={27} /><span>{formatCount(video.shares)}</span>
                </button>
                {/* Profile */}
                <div className="action-icon" style={{ animationDelay: "300ms" }}>
                  <div className="sp-act-avatar" onClick={() => navigate(`/viewprofile/${video.user_id}`)}>
                    <img src={video.avatar} alt="" />
                    <div className="sp-act-avatar-plus"><Plus size={10} /></div>
                  </div>
                </div>
              </div>

              {/* Video number */}
              <div className="sp-vid-num"><span>{index + 1} / {videos.length}</span></div>
            </section>
          );
        })}

        {/* Load more */}
        <div ref={loadMoreRef} style={{ height: 1 }} />
        {loadingMore && (
          <div className="sp-load-more"><div className="sp-spinner" /><span>Loading more...</span></div>
        )}
        {!hasMore && videos.length > 0 && (
          <div className="sp-end"><div className="sp-end-line" /><span>You've seen all videos</span><div className="sp-end-line" /></div>
        )}
        <div style={{ height: 80 }} />
      </div>

      {/* ═══ FIXED BOTTOM SOUND BAR ═══ */}
      <div className="sp-sound-bar">
        <div className="sp-sound-bar-left" onClick={scrollToTop} style={{ cursor: "pointer" }}>
          <div className="sp-sound-bar-disc">
            <img src={sound.cover} alt="" />
            {activeVideoIndex >= 0 && <div className="sp-sound-bar-spin" />}
          </div>
          <div className="sp-sound-bar-text">
            <p className="sp-sound-bar-name">{sound.name}</p>
            <p className="sp-sound-bar-artist">{sound.artist}</p>
          </div>
        </div>
        <button className="sp-sound-bar-use" onClick={() => navigate("/record", { state: { soundId: sound.id, soundName: sound.name } })}>
          <Disc3 size={15} /> Use
        </button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════
   ALL STYLES
   ══════════════════════════════════════════════════════════════════════ */
const SP_STYLES = `
  @keyframes spinSlow { to { transform: rotate(360deg); } }
  @keyframes heartPop {
    0%   { opacity:0; transform:translate(-50%,-50%) scale(.3); }
    20%  { opacity:1; transform:translate(-50%,-50%) scale(1.4) rotate(20deg); }
    50%  { transform:translate(-50%,-55%) scale(1); }
    100% { opacity:0; transform:translate(-50%,-180%) scale(.6); }
  }
  @keyframes floatHeart {
    0%   { opacity:1; transform:translateY(0) scale(.5); }
    100% { opacity:0; transform:translateY(-180px) translateX(40px) scale(1.3); }
  }
  @keyframes likeBounce {
    0%   { transform:scale(1); } 40%  { transform:scale(1.45); }
    70%  { transform:scale(.9); } 100% { transform:scale(1); }
  }
  @keyframes bookmarkBounce {
    0%   { transform:scale(1); filter:drop-shadow(0 0 0 transparent); }
    30%  { transform:scale(1.5); filter:drop-shadow(0 0 8px rgba(255,43,84,.6)); }
    60%  { transform:scale(.8); filter:drop-shadow(0 0 4px rgba(255,43,84,.3)); }
    100% { transform:scale(1); filter:drop-shadow(0 0 0 transparent); }
  }
  @keyframes slideIcons {
    from { opacity:0; transform:translateX(30px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes captionIn {
    from { opacity:0; transform:translateY(18px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
  @keyframes slideDown {
    from { opacity:0; transform:translateY(-100%); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes bounceHint {
    0%,100% { transform:translateY(0); } 50% { transform:translateY(6px); }
  }
  @keyframes discPulse {
    0%,100% { box-shadow:0 0 0 0 rgba(255,43,84,.4); }
    50%     { box-shadow:0 0 0 10px rgba(255,43,84,0); }
  }

  .spin-slow { animation:spinSlow 3s linear infinite; }
  .like-active { animation:likeBounce .45s cubic-bezier(.18,1.5,.5,1); }
  .bookmark-bounce { animation:bookmarkBounce .5s cubic-bezier(.18,1.5,.5,1); }
  .action-icon { opacity:0; animation:slideIcons .4s ease forwards; }

  /* ── Page ── */
  .sp { position:fixed; inset:0; overflow:hidden; display:flex; flex-direction:column; font-family:inherit; }

  /* ── Scroll Container ── */
  .sp-scroll {
    flex:1; overflow-y:auto; overflow-x:hidden;
    -webkit-overflow-scrolling:touch;
    scroll-snap-type:y proximity;
  }
  .sp-scroll::-webkit-scrollbar { display:none; }

  /* ── Sound Info Section ── */
  .sp-info-section {
    min-height:100vh; scroll-snap-align:start;
    display:flex; align-items:center; justify-content:center;
    padding:20px;
  }
  .sp-info-inner {
    display:flex; flex-direction:column; align-items:center;
    gap:12px; width:100%; max-width:360px;
    position:relative; animation:fadeIn .4s ease;
  }

  /* Back button (small circle) */
  .sp-back-sm {
    position:absolute; top:0; left:0;
    width:38px; height:38px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:rgba(0,0,0,.35); backdrop-filter:blur(10px);
    border:none; color:#fff; cursor:pointer;
    transition:background .15s;
  }
  .sp-back-sm:hover { background:rgba(0,0,0,.55); }
  .sp-back-sm:active { transform:scale(.9); }

  /* Loading */
  .sp-loading { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; }

  /* ── Cover Art ── */
  .sp-cover-wrap { position:relative; width:130px; height:130px; margin-top:20px; }
  .sp-cover-ring {
    position:absolute; inset:-5px; border-radius:50%;
    background:conic-gradient(from 0deg, #ff2d55, #ff6b35, #ffd700, #00f2ea, #ff2d55);
    animation:spinSlow 4s linear infinite;
  }
  .sp-cover {
    position:relative; width:100%; height:100%;
    border-radius:50%; overflow:hidden;
    border:4px solid var(--bg-primary);
  }
  .sp-cover img { width:100%; height:100%; object-fit:cover; }
  .sp-cover-play {
    position:absolute; bottom:-2px; right:-2px;
    width:40px; height:40px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:var(--accent-color); border:3px solid var(--bg-primary);
    color:#fff; cursor:pointer;
    transition:transform .2s, box-shadow .2s;
    box-shadow:0 2px 14px rgba(255,43,84,.45);
    animation:discPulse 2s infinite;
  }
  .sp-cover-play:hover { transform:scale(1.12); }
  .sp-cover-play:active { transform:scale(.92); }

  /* Text */
  .sp-sound-name { font-size:22px; font-weight:800; color:var(--text-primary); margin:4px 0 0; text-align:center; line-height:1.2; }
  .sp-sound-artist { font-size:14px; color:var(--text-muted); margin:0; font-weight:500; text-align:center; }
  .sp-original-badge {
    display:inline-flex; align-items:center; gap:4px;
    padding:3px 10px; border-radius:20px;
    font-size:11px; font-weight:600;
    background:var(--accent-glow); color:var(--accent-color);
    border:1px solid var(--accent-color);
  }

  /* Stats */
  .sp-stats {
    display:flex; align-items:center; gap:16px;
    margin-top:6px; padding:10px 28px;
    background:var(--bg-tertiary); border-radius:20px;
    border:1px solid var(--border-color);
  }
  .sp-stat { display:flex; align-items:center; gap:5px; color:var(--text-muted); }
  .sp-stat b { font-size:15px; color:var(--text-primary); font-weight:700; }
  .sp-stat span { font-size:12px; }
  .sp-stat-div { width:1px; height:20px; background:var(--border-color); }

  /* Creator */
  .sp-creator-row {
    display:flex; align-items:center; gap:10px;
    margin-top:4px; padding:10px 16px; width:100%;
    background:var(--bg-tertiary); border-radius:16px;
    border:1px solid var(--border-color); cursor:pointer;
    transition:background .15s;
  }
  .sp-creator-row:hover { background:var(--bg-hover); }
  .sp-creator-avatar { width:38px; height:38px; border-radius:50%; object-fit:cover; flex-shrink:0; }
  .sp-creator-text { flex:1; text-align:left; }
  .sp-creator-label { font-size:10px; color:var(--text-dim); margin:0; text-transform:uppercase; letter-spacing:.5px; font-weight:600; }
  .sp-creator-name { font-size:13px; color:var(--text-primary); margin:0; font-weight:600; }
  .sp-follow-btn {
    width:32px; height:32px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:var(--accent-color); border:none; color:#fff;
    cursor:pointer; flex-shrink:0;
    transition:transform .2s, box-shadow .2s;
  }
  .sp-follow-btn:hover { transform:scale(1.15); box-shadow:0 0 16px rgba(255,43,84,.4); }
  .sp-follow-btn:active { transform:scale(.9); }

  /* Action buttons */
  .sp-actions { display:flex; align-items:center; gap:10px; margin-top:8px; width:100%; }
  .sp-use-btn {
    flex:1; display:flex; align-items:center; justify-content:center; gap:8px;
    padding:12px 16px; border-radius:12px;
    font-size:14px; font-weight:700;
    background:var(--accent-gradient); border:none; color:#fff;
    cursor:pointer; transition:transform .15s, box-shadow .15s;
    box-shadow:0 4px 20px rgba(255,43,84,.3);
  }
  .sp-use-btn:hover { transform:scale(1.03); box-shadow:0 6px 28px rgba(255,43,84,.45); }
  .sp-use-btn:active { transform:scale(.96); }
  .sp-save-btn {
    display:flex; align-items:center; justify-content:center; gap:6px;
    padding:12px 16px; border-radius:12px;
    font-size:13px; font-weight:600;
    background:var(--bg-tertiary); border:1px solid var(--border-color);
    color:var(--text-muted); cursor:pointer; transition:all .2s;
  }
  .sp-save-btn.sp-saved { background:var(--accent-glow); color:var(--accent-color); border-color:var(--accent-color); }
  .sp-share-sm {
    width:46px; height:46px; border-radius:12px;
    display:flex; align-items:center; justify-content:center;
    background:var(--bg-tertiary); border:1px solid var(--border-color);
    color:var(--text-muted); cursor:pointer; flex-shrink:0;
    transition:all .15s;
  }
  .sp-share-sm:hover { background:var(--bg-hover); color:var(--text-primary); }

  /* Scroll hint */
  .sp-scroll-hint {
    display:flex; align-items:center; gap:8px; margin-top:20px;
    color:var(--text-dim); font-size:12px; font-weight:500;
    animation:bounceHint 2s ease infinite;
  }

  /* ═══ VIDEO SLIDES ═══ */
  .sp-video-slide {
    position:relative; height:100vh; width:100%;
    scroll-snap-align:start; overflow:hidden;
  }
  .sp-video { width:100%; height:100%; object-fit:cover; background:#000; display:block; }
  .sp-vid-grad {
    position:absolute; bottom:0; left:0; right:0; height:55%; pointer-events:none;
    background:linear-gradient(to top, rgba(0,0,0,.7) 0%, transparent 100%);
  }

  /* Tap overlay */
  .sp-tap-overlay {
    position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
    background:rgba(0,0,0,.3); cursor:pointer; z-index:3;
  }
  .sp-tap-circle {
    width:64px; height:64px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:rgba(255,255,255,.15); backdrop-filter:blur(10px);
  }

  /* Heart pop */
  .sp-heart-pop {
    position:fixed; font-size:90px; pointer-events:none;
    transform:translate(-50%,-50%) scale(.3) rotate(-30deg);
    animation:heartPop .9s ease forwards; z-index:9999;
  }

  /* Floating hearts */
  .sp-float-heart {
    position:absolute; animation:floatHeart 1.4s linear forwards;
    pointer-events:none; font-size:20px; z-index:5;
  }

  /* Caption (left bottom) */
  .sp-caption {
    position:absolute; bottom:80px; left:14px; right:80px; z-index:5;
  }
  .sp-caption-in { animation:captionIn .4s ease; }
  .sp-caption-user {
    display:block; font-size:15px; font-weight:700; color:#fff;
    background:none; border:none; padding:0; cursor:pointer;
    text-align:left; margin-bottom:4px;
  }
  .sp-caption-user:hover { text-decoration:underline; }
  .sp-caption-text {
    font-size:13px; color:rgba(255,255,255,.9); margin:0 0 6px;
    line-height:1.4; display:-webkit-box; -webkit-line-clamp:2;
    -webkit-box-orient:vertical; overflow:hidden;
  }
  .sp-caption-sound {
    display:flex; align-items:center; gap:5px;
    font-size:12px; color:rgba(255,255,255,.65);
  }

  /* Action bar (right side) */
  .sp-actions-r {
    position:absolute; bottom:90px; right:10px; z-index:5;
    display:flex; flex-direction:column; align-items:center; gap:18px;
    background:linear-gradient(135deg, rgba(255,43,84,.06) 0%, rgba(255,107,53,.04) 25%, rgba(255,215,0,.03) 50%, rgba(255,43,84,.04) 75%, rgba(255,107,53,.06) 100%);
    background-size:300% 300%; animation:gradientMove 6s linear infinite, fadeIn .3s ease;
    border-radius:24px; padding:12px 6px;
  }
  @keyframes gradientMove {
    0%   { background-position:0% 50%; }
    50%  { background-position:100% 50%; }
    100% { background-position:0% 50%; }
  }
  .sp-act-btn {
    display:flex; flex-direction:column; align-items:center; gap:2px;
    background:none; border:none; color:#fff; cursor:pointer; padding:0;
    transition:transform .15s;
  }
  .sp-act-btn:active { transform:scale(.85); }
  .sp-act-btn span { font-size:11px; font-weight:600; }

  /* Avatar in actions */
  .sp-act-avatar {
    position:relative; width:44px; height:44px;
    border-radius:50%; overflow:hidden; cursor:pointer;
    border:2px solid rgba(255,255,255,.3);
  }
  .sp-act-avatar img { width:100%; height:100%; object-fit:cover; }
  .sp-act-avatar-plus {
    position:absolute; bottom:-3px; left:50%; transform:translateX(-50%);
    width:18px; height:18px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:var(--accent-color); border:1.5px solid var(--bg-primary);
    color:#fff;
  }

  /* Video number */
  .sp-vid-num {
    position:absolute; top:16px; left:50%; transform:translateX(-50%);
    padding:4px 14px; border-radius:20px; z-index:5;
    background:rgba(0,0,0,.45); backdrop-filter:blur(10px);
    font-size:12px; font-weight:600; color:rgba(255,255,255,.8);
  }

  /* ═══ FIXED TOP BAR ═══ */
  .sp-topbar {
    position:fixed; top:0; left:0; right:0; z-index:50;
    display:flex; align-items:center; gap:10px;
    padding:10px 14px;
    background:rgba(0,0,0,.85); backdrop-filter:blur(20px);
    border-bottom:1px solid rgba(255,255,255,.06);
    transform:translateY(-100%);
    transition:transform .25s cubic-bezier(.22,.61,.36,1);
  }
  .sp-topbar-show { transform:translateY(0); }
  .sp-topbar-cover { width:36px; height:36px; border-radius:50%; object-fit:cover; }
  .sp-topbar-info { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
  .sp-topbar-name { font-size:13px; font-weight:700; color:#fff; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .sp-topbar-artist { font-size:11px; color:rgba(255,255,255,.55); margin:0; }
  .sp-topbar-mute {
    width:36px; height:36px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    background:rgba(255,255,255,.1); border:none; color:#fff; cursor:pointer;
  }

  /* ═══ FIXED BOTTOM SOUND BAR ═══ */
  .sp-sound-bar {
    position:fixed; bottom:0; left:0; right:0; z-index:50;
    display:flex; align-items:center; justify-content:space-between;
    padding:10px 14px;
    padding-bottom:max(10px, env(safe-area-inset-bottom));
    background:rgba(0,0,0,.88); backdrop-filter:blur(20px);
    border-top:1px solid rgba(255,255,255,.06);
  }
  .sp-sound-bar-left { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
  .sp-sound-bar-disc {
    position:relative; width:36px; height:36px;
    border-radius:50%; overflow:hidden; flex-shrink:0;
    border:1.5px solid rgba(255,255,255,.2);
  }
  .sp-sound-bar-disc img { width:100%; height:100%; object-fit:cover; }
  .sp-sound-bar-spin {
    position:absolute; inset:0; border-radius:50%;
    background:radial-gradient(circle at center, transparent 35%, rgba(0,0,0,.12) 100%);
    animation:spinSlow 3s linear infinite;
  }
  .sp-sound-bar-text { min-width:0; }
  .sp-sound-bar-name {
    font-size:13px; font-weight:700; color:#fff; margin:0;
    white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    max-width:200px;
  }
  .sp-sound-bar-artist { font-size:11px; color:rgba(255,255,255,.5); margin:0; }
  .sp-sound-bar-use {
    display:flex; align-items:center; gap:6px;
    padding:8px 18px; border-radius:10px;
    font-size:13px; font-weight:700;
    background:var(--accent-color); border:none; color:#fff;
    cursor:pointer; flex-shrink:0;
    transition:transform .15s, box-shadow .15s;
    box-shadow:0 2px 12px rgba(255,43,84,.35);
  }
  .sp-sound-bar-use:hover { transform:scale(1.05); }
  .sp-sound-bar-use:active { transform:scale(.94); }

  /* ── Load more / end ── */
  .sp-load-more {
    display:flex; align-items:center; justify-content:center; gap:10px;
    padding:28px; color:var(--text-muted); font-size:13px;
  }
  .sp-spinner {
    width:18px; height:18px; border-radius:50%;
    border:2px solid var(--border-color);
    border-top-color:var(--accent-color);
    animation:spinSlow .8s linear infinite;
  }
  .sp-end {
    display:flex; align-items:center; gap:12px;
    padding:32px 24px; color:var(--text-dim); font-size:12px;
  }
  .sp-end-line { flex:1; height:1px; background:var(--border-color); }
`;
