import React, { useState, useRef, useEffect, useCallback } from "react";
import { BACKEND } from "../utils/api";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  MoreHorizontal,
  Volume2,
  VolumeX,
  Volume1,
  X,
  Clock,
  Share2,
  ListMusic,
  Radio,
} from "lucide-react";

const AD_CONFIG = {
  SONGS_BEFORE_AD: 7,
  AD_DURATION: 15,
  AD_COOLDOWN: 0,
  PREMIUM_ROLES: ["premium", "admin", "creator"],
};

const SAMPLE_ADS = [
  {
    id: 1,
    imageUrl: "https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=800&q=80",
    title: "Upgrade to Premium",
    description: "Enjoy ad-free music, offline downloads, and unlimited skips",
    ctaText: "Get Premium",
    ctaLink: "/subscribe",
    advertiser: "Mint Music",
    brandColor: "#1DB954",
  },
  {
    id: 2,
    imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
    title: "Discover New Artists",
    description: "Explore curated playlists from emerging artists worldwide",
    ctaText: "Explore Now",
    ctaLink: "/explore",
    advertiser: "Mint Music",
    brandColor: "#7C3AED",
  },
  {
    id: 3,
    imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80",
    title: "Share Your Music",
    description: "Upload your tracks and build your audience on Mint",
    ctaText: "Start Creating",
    ctaLink: "/upload",
    advertiser: "Mint Music",
    brandColor: "#E11D48",
  },
  {
    id: 4,
    imageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
    title: "High Quality Audio",
    description: "Upgrade for lossless, Hi-Res audio on every track",
    ctaText: "Learn More",
    ctaLink: "/subscribe",
    advertiser: "Mint Music",
    brandColor: "#0EA5E9",
  },
];

export default function NowPlaying() {
  const {
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    prevTrack,
    progress,
    duration,
    seek,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    volume,
    changeVolume,
    favorites,
    addToFavorites,
    removeFromFavorites,
    setShowFull,
  } = useMusicPlayer();

  const touchStartY = useRef(null);
  const touchCurrentY = useRef(null);
  const dragOffsetY = useRef(0);
  const containerRef = useRef(null);

  const [userSubscription, setUserSubscription] = useState(null);
  const [isLoadingSubscription, setIsLoadingSubscription] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  const [songsSinceLastAd, setSongsSinceLastAd] = useState(0);
  const [showAd, setShowAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(AD_CONFIG.AD_DURATION);
  const [currentAd, setCurrentAd] = useState(null);
  const [adSkippable, setAdSkippable] = useState(false);
  const [adProgress, setAdProgress] = useState(0);
  const adTimerRef = useRef(null);
  const prevTrackIdRef = useRef(null);
  const wasPlayingBeforeAd = useRef(false);
  const songsSinceLastAdRef = useRef(0);

  // Swipe state for drag-to-dismiss
  const [isDragging, setIsDragging] = useState(false);
  const [dragY, setDragY] = useState(0);

  // ==========================================
  // FETCHING & ADS LOGIC
  // ==========================================

  const fetchUserSubscription = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("mintza_token") ||
        localStorage.getItem("token");
      if (!token) {
        setIsPremium(false);
        setIsLoadingSubscription(false);
        return;
      }

      const response = await fetch(`${BACKEND}/api/user/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setIsPremium(false);
          setUserSubscription({ plan: "free", role: "user" });
        }
        setIsLoadingSubscription(false);
        return;
      }

      const data = await response.json();
      const user = data.user || data;

      setUserSubscription({
        plan: user.subscription_plan || "free",
        role: user.role || "user",
        expires: user.subscription_expires || null,
      });

      const hasPremiumRole = AD_CONFIG.PREMIUM_ROLES.includes(
        (user.role || "").toLowerCase()
      );
      const hasPremiumPlan =
        (user.subscription_plan || "").toLowerCase() !== "free";
      const notExpired = user.subscription_expires
        ? new Date(user.subscription_expires) > new Date()
        : false;

      setIsPremium(hasPremiumRole || (hasPremiumPlan && notExpired));
    } catch (err) {
      console.error("Failed to fetch subscription:", err);
      setIsPremium(false);
    } finally {
      setIsLoadingSubscription(false);
    }
  }, []);

  const fetchAds = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("mintza_token") ||
        localStorage.getItem("token");
      const response = await fetch(`${BACKEND}/api/ads/music`, {
        method: "GET",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (response.ok) {
        const data = await response.json();
        if (data.ads && data.ads.length > 0) return data.ads;
      }
    } catch (err) {
      console.error("Failed to fetch ads, using fallback:", err);
    }
    return null;
  }, []);

  const reportAdImpression = useCallback(
    async (adId) => {
      try {
        const token =
          localStorage.getItem("mintza_token") ||
          localStorage.getItem("token");
        if (!token) return;
        await fetch(`${BACKEND}/api/ads/impression`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            adId,
            placement: "music_player",
            trackId: currentTrack?.id,
          }),
        });
      } catch (err) {
        console.error("Failed to report ad impression:", err);
      }
    },
    [currentTrack]
  );

  const reportAdClick = useCallback(
    async (adId) => {
      try {
        const token =
          localStorage.getItem("mintza_token") ||
          localStorage.getItem("token");
        if (!token) return;
        await fetch(`${BACKEND}/api/ads/click`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            adId,
            placement: "music_player",
            trackId: currentTrack?.id,
          }),
        });
      } catch (err) {
        console.error("Failed to report ad click:", err);
      }
    },
    [currentTrack]
  );

  const triggerAd = useCallback(async () => {
    wasPlayingBeforeAd.current = playing;
    if (playing) togglePlay();

    const backendAds = await fetchAds();
    let selectedAd =
      backendAds && backendAds.length > 0
        ? backendAds[Math.floor(Math.random() * backendAds.length)]
        : SAMPLE_ADS[Math.floor(Math.random() * SAMPLE_ADS.length)];

    setCurrentAd(selectedAd);
    setShowAd(true);
    reportAdImpression(selectedAd.id);
  }, [playing, togglePlay, fetchAds, reportAdImpression]);

  const closeAd = useCallback(() => {
    if (adTimerRef.current) clearInterval(adTimerRef.current);
    setShowAd(false);
    setSongsSinceLastAd(0);
    songsSinceLastAdRef.current = 0;
    setAdSkippable(false);
    setAdProgress(0);
    setCurrentAd(null);

    if (wasPlayingBeforeAd.current) {
      togglePlay();
      wasPlayingBeforeAd.current = false;
    }
  }, [togglePlay]);

  // ==========================================
  // HANDLERS
  // ==========================================

  const handleTogglePlay = useCallback(() => {
    if (showAd) return;
    togglePlay();
  }, [showAd, togglePlay]);
  const handleNextTrack = useCallback(() => {
    if (showAd) return;
    nextTrack();
  }, [showAd, nextTrack]);
  const handlePrevTrack = useCallback(() => {
    if (showAd) return;
    prevTrack();
  }, [showAd, prevTrack]);
  const handleSeek = useCallback(
    (value) => {
      if (showAd) return;
      seek(value);
    },
    [showAd, seek]
  );

  // Swipe down to dismiss
  const handleTouchStart = useCallback((e) => {
    if (showAd) return;
    touchStartY.current = e.touches[0].clientY;
    touchCurrentY.current = e.touches[0].clientY;
    setIsDragging(false);
  }, [showAd]);

  const handleTouchMove = useCallback(
    (e) => {
      if (showAd || touchStartY.current === null) return;
      const currentY = e.touches[0].clientY;
      touchCurrentY.current = currentY;
      const diff = currentY - touchStartY.current;

      if (diff > 10) {
        setIsDragging(true);
        // Dampen the drag for a smooth feel
        const dampened = diff * 0.4;
        setDragY(dampened);
      }
    },
    [showAd]
  );

  const handleTouchEnd = useCallback(() => {
    if (showAd) return;

    if (isDragging) {
      const diff = touchCurrentY.current - touchStartY.current;
      if (diff > 120) {
        setShowFull(false);
      }
    }

    setDragY(0);
    setIsDragging(false);
    touchStartY.current = null;
    touchCurrentY.current = null;
  }, [showAd, isDragging, setShowFull]);

  const handleAdCtaClick = useCallback(() => {
    if (currentAd?.id) reportAdClick(currentAd.id);
    if (currentAd?.ctaLink) {
      closeAd();
      window.open(currentAd.ctaLink, "_blank");
    }
  }, [currentAd, closeAd, reportAdClick]);

  // ==========================================
  // CAPACITOR / PWA: NATIVE MEDIA SESSION
  // ==========================================

  useEffect(() => {
    if (!currentTrack || !("mediaSession" in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title || "Unknown Title",
      artist: currentTrack.artist || "Unknown Artist",
      album: currentTrack.album || "Mint Music",
      artwork: [
        {
          src:
            currentTrack.cover ||
            currentTrack.thumbnail ||
            "https://picsum.photos/512",
          sizes: "512x512",
          type: "image/jpeg",
        },
      ],
    });

    const actions = [
      ["play", handleTogglePlay],
      ["pause", handleTogglePlay],
      ["previoustrack", handlePrevTrack],
      ["nexttrack", handleNextTrack],
    ];

    actions.forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (e) {
        console.warn(`MediaSession action ${action} not supported`);
      }
    });

    try {
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        seek(details.seekTime);
      });
    } catch (e) {}

    return () => {
      actions.forEach(([action]) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch (e) {}
      });
      try {
        navigator.mediaSession.setActionHandler("seekto", null);
      } catch (e) {}
    };
  }, [
    currentTrack,
    handleTogglePlay,
    handleNextTrack,
    handlePrevTrack,
    seek,
  ]);

  useEffect(() => {
    if ("mediaSession" in navigator && duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: Math.max(0, duration),
          playbackRate: 1.0,
          position: Math.max(0, progress),
        });
      } catch (e) {}
    }
  }, [progress, duration]);

  // ==========================================
  // STANDARD EFFECTS
  // ==========================================

  useEffect(() => {
    if (!currentTrack) return;
    if (
      prevTrackIdRef.current !== null &&
      prevTrackIdRef.current !== currentTrack.id
    ) {
      const newCount = songsSinceLastAdRef.current + 1;
      songsSinceLastAdRef.current = newCount;
      setSongsSinceLastAd(newCount);

      if (
        !isPremium &&
        !isLoadingSubscription &&
        newCount >= AD_CONFIG.SONGS_BEFORE_AD
      ) {
        triggerAd();
      }
    }
    prevTrackIdRef.current = currentTrack.id;
  }, [currentTrack?.id, isPremium, isLoadingSubscription, triggerAd]);

  useEffect(() => {
    fetchUserSubscription();
  }, [fetchUserSubscription]);

  useEffect(() => {
    if (!showAd) return;
    setAdCountdown(AD_CONFIG.AD_DURATION);
    setAdSkippable(false);
    setAdProgress(0);

    adTimerRef.current = setInterval(() => {
      setAdCountdown((prev) => {
        const newCount = prev - 1;
        setAdProgress(
          ((AD_CONFIG.AD_DURATION - newCount) / AD_CONFIG.AD_DURATION) * 100
        );
        if (newCount <= 0) {
          clearInterval(adTimerRef.current);
          closeAd();
          return 0;
        }
        if (newCount <= 5) setAdSkippable(true);
        return newCount;
      });
    }, 1000);

    return () => {
      if (adTimerRef.current) clearInterval(adTimerRef.current);
    };
  }, [showAd, closeAd]);

  // Prevent body scroll when open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // ==========================================
  // RENDER PREP
  // ==========================================

  if (!currentTrack) return null;

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatAdTime = (seconds) => {
    if (seconds <= 0) return "0s";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, "0")}` : `${s}s`;
  };

  const isFavorited = favorites.includes(currentTrack.id);
  const progressPercent = duration > 0 ? (progress / duration) * 100 : 0;

  // ==========================================
  // SPOTIFY-STYLE FULL PAGE AD
  // ==========================================

  if (showAd && currentAd) {
    return (
      <div className="fixed inset-0 z-[100] bg-black text-white overflow-hidden select-none">
        {/* Background image with heavy overlay */}
        <div className="absolute inset-0">
          <img
            src={currentAd.imageUrl}
            alt=""
            className="w-full h-full object-cover scale-110 blur-2xl opacity-30"
          />
          <div className="absolute inset-0 bg-black/70" />
        </div>

        {/* Top bar */}
        <div
          className="relative z-10 flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]"
          style={{ paddingBottom: "1rem" }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: currentAd.brandColor || "#1DB954" }}
            />
            <span className="text-xs font-medium text-gray-400 uppercase tracking-widest">
              {currentAd.advertiser || "Sponsored"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-full px-3 py-1.5">
              <Clock size={12} className="text-gray-300" />
              <span className="text-xs font-mono text-white">
                {formatAdTime(adCountdown)}
              </span>
            </div>

            {adSkippable ? (
              <button
                onClick={closeAd}
                className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md hover:bg-white/20 rounded-full px-3 py-1.5 transition active:scale-95"
              >
                <X size={14} />
                <span className="text-xs font-medium">Skip</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Progress bar at very top */}
        <div className="absolute top-0 left-0 right-0 z-20 h-[3px] bg-white/10">
          <div
            className="h-full rounded-r-full transition-all duration-1000 ease-linear"
            style={{
              width: `${adProgress}%`,
              backgroundColor: currentAd.brandColor || "#1DB954",
            }}
          />
        </div>

        {/* Ad content - vertically centered */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full px-8 -mt-8">
          {/* Ad image */}
          <div className="w-full max-w-[340px] aspect-square rounded-2xl overflow-hidden shadow-2xl mb-8">
            <img
              src={currentAd.imageUrl}
              alt={currentAd.title}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Ad text */}
          <div className="w-full max-w-[340px] text-center mb-8">
            <h2 className="text-2xl font-extrabold mb-3 leading-tight">
              {currentAd.title}
            </h2>
            <p className="text-base text-gray-400 leading-relaxed">
              {currentAd.description}
            </p>
          </div>

          {/* CTA Button */}
          <button
            onClick={handleAdCtaClick}
            className="w-full max-w-[340px] py-4 rounded-full font-bold text-base transition-all active:scale-[0.97]"
            style={{
              backgroundColor: currentAd.brandColor || "#1DB954",
              color: "#000",
            }}
          >
            {currentAd.ctaText || "Learn More"}
          </button>

          {/* Skip hint */}
          {!adSkippable ? (
            <p className="mt-6 text-xs text-gray-600">
              You can skip in {adCountdown}s
            </p>
          ) : (
            <button
              onClick={closeAd}
              className="mt-6 text-sm text-gray-400 hover:text-white transition"
            >
              Skip ad ›
            </button>
          )}
        </div>

        {/* Bottom premium CTA */}
        <div
          className="absolute bottom-0 left-0 right-0 z-10 text-center pb-[max(2rem,env(safe-area-inset-bottom))]"
        >
          <p className="text-[11px] text-gray-600">
            {AD_CONFIG.SONGS_BEFORE_AD} songs between ads ·{" "}
            <button
              onClick={handleAdCtaClick}
              className="underline underline-offset-2 hover:text-gray-400 transition"
              style={{ color: currentAd.brandColor || "#1DB954" }}
            >
              Go ad-free
            </button>
          </p>
        </div>

        <style>{`
          @keyframes ad-fade-in {
            from { opacity: 0; transform: scale(1.02); }
            to { opacity: 1; transform: scale(1); }
          }
          .fixed.z-\\[100\\] {
            animation: ad-fade-in 0.4s ease-out;
          }
        `}</style>
      </div>
    );
  }

  // ==========================================
  // SPOTIFY-STYLE NOW PLAYING
  // ==========================================

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 text-white overflow-hidden select-none"
      style={{
        transform: isDragging ? `translateY(${dragY}px)` : "translateY(0)",
        transition: isDragging ? "none" : "transform 0.3s ease-out",
        willChange: isDragging ? "transform" : "auto",
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background - extracted colors from album art with heavy blur */}
      <div className="absolute inset-0 bg-black">
        <img
          src={currentTrack.cover || currentTrack.thumbnail}
          alt=""
          className="w-full h-full object-cover scale-150 blur-[100px] opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/60 to-black/95" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex flex-col h-full max-w-lg mx-auto">
        {/* ===== TOP BAR ===== */}
        <div
          className="flex items-center justify-between px-4 shrink-0"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <button
            onClick={() => setShowFull(false)}
            className="p-2 -ml-2 active:scale-90 transition-transform"
          >
            <ChevronDown size={28} strokeWidth={1.5} />
          </button>

          <div className="text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
              Playing from
            </p>
            <p className="text-xs font-semibold text-white mt-0.5 truncate max-w-[200px]">
              {currentTrack.album || "Mint Music"}
            </p>
          </div>

          <button className="p-2 -mr-2 active:scale-90 transition-transform">
            <MoreHorizontal size={24} strokeWidth={1.5} />
          </button>
        </div>

        {/* ===== ALBUM ART ===== */}
        <div className="flex-1 flex items-center justify-center px-10 min-h-0">
          <div className="w-full aspect-square max-w-[360px] rounded-lg overflow-hidden shadow-[0_8px_60px_rgba(0,0,0,0.6)]">
            <img
              src={currentTrack.cover || currentTrack.thumbnail}
              alt={currentTrack.title || "Album art"}
              className="w-full h-full object-cover bg-gray-800"
              draggable={false}
            />
          </div>
        </div>

        {/* ===== TRACK INFO ===== */}
        <div className="shrink-0 px-6 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-extrabold truncate leading-tight">
                {currentTrack.title || "Untitled Track"}
              </h2>
              <p className="text-base text-gray-400 mt-1 truncate">
                {currentTrack.artist || "Unknown Artist"}
              </p>
            </div>

            <button
              onClick={() => {
                if (isFavorited) {
                  removeFromFavorites(currentTrack.id);
                } else {
                  addToFavorites(currentTrack.id);
                }
              }}
              className="p-1.5 -mt-0.5 shrink-0 active:scale-90 transition-transform"
            >
              <Heart
                size={24}
                className={
                  isFavorited
                    ? "text-[#1DB954]"
                    : "text-gray-400 hover:text-white"
                }
                fill={isFavorited ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>

        {/* ===== PROGRESS BAR ===== */}
        <div className="shrink-0 px-6 mb-4">
          <div className="relative w-full h-1 bg-white/20 rounded-full group">
            {/* Buffered indicator could go here */}
            <div
              className="absolute left-0 top-0 h-full bg-white rounded-full group-hover:bg-[#1DB954] transition-colors"
              style={{ width: `${progressPercent}%` }}
            />
            {/* Draggable thumb */}
            <input
              type="range"
              value={progress}
              max={duration || 100}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            {/* Thumb dot - visible on hover/touch */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `calc(${progressPercent}% - 7px)` }}
            />
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-[11px] text-gray-400 font-mono tabular-nums">
              {formatTime(progress)}
            </span>
            <span className="text-[11px] text-gray-400 font-mono tabular-nums">
              -{formatTime(duration - progress)}
            </span>
          </div>
        </div>

        {/* ===== MAIN CONTROLS ===== */}
        <div className="shrink-0 flex items-center justify-between px-8 mb-4">
          <button
            onClick={() => setShuffle(!shuffle)}
            className={`p-2 -ml-2 transition-colors active:scale-90 ${
              shuffle ? "text-[#1DB954]" : "text-gray-400 hover:text-white"
            }`}
          >
            <Shuffle
              size={20}
              fill={shuffle ? "currentColor" : "none"}
              strokeWidth={shuffle ? 0 : 1.5}
            />
          </button>

          <button
            onClick={handlePrevTrack}
            className="p-2 text-white active:scale-90 transition-transform"
          >
            <SkipBack size={28} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            onClick={handleTogglePlay}
            className="w-16 h-16 rounded-full bg-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-xl"
          >
            {playing ? (
              <Pause size={28} fill="#000" className="ml-0" />
            ) : (
              <Play size={28} fill="#000" className="ml-1" />
            )}
          </button>

          <button
            onClick={handleNextTrack}
            className="p-2 text-white active:scale-90 transition-transform"
          >
            <SkipForward size={28} fill="currentColor" strokeWidth={0} />
          </button>

          <button
            onClick={() =>
              setRepeat(
                repeat === "none"
                  ? "all"
                  : repeat === "all"
                  ? "one"
                  : "none"
              )
            }
            className={`p-2 -mr-2 transition-colors active:scale-90 ${
              repeat !== "none"
                ? "text-[#1DB954]"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {repeat === "one" ? (
              <Repeat1
                size={20}
                fill="currentColor"
                strokeWidth={0}
              />
            ) : (
              <Repeat
                size={20}
                fill={repeat === "all" ? "currentColor" : "none"}
                strokeWidth={repeat === "all" ? 0 : 1.5}
              />
            )}
          </button>
        </div>

        {/* ===== BOTTOM ROW ===== */}
        <div
          className="shrink-0 flex items-center justify-between px-6"
          style={{
            paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
          }}
        >
          <button className="p-2 text-gray-400 hover:text-white transition active:scale-90">
            <ListMusic size={20} strokeWidth={1.5} />
          </button>

          <div className="flex items-center gap-2 w-32">
            <button
              onClick={() => changeVolume(0)}
              className="text-gray-400 hover:text-white transition"
            >
              {volume === 0 ? (
                <VolumeX size={16} strokeWidth={1.5} />
              ) : volume < 0.5 ? (
                <Volume1 size={16} strokeWidth={1.5} />
              ) : (
                <Volume2 size={16} strokeWidth={1.5} />
              )}
            </button>
            <div className="relative flex-1 h-1 bg-white/20 rounded-full group">
              <div
                className="absolute left-0 top-0 h-full bg-white rounded-full group-hover:bg-[#1DB954] transition-colors"
                style={{ width: `${volume * 100}%` }}
              />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity pointer-events-none"
                style={{ left: `calc(${volume * 100}% - 6px)` }}
              />
            </div>
          </div>

          <button className="p-2 text-gray-400 hover:text-white transition active:scale-90">
            <Share2 size={18} strokeWidth={1.5} />
          </button>
        </div>

        {/* Premium badge */}
        {!isLoadingSubscription && !isPremium && (
          <div className="absolute bottom-[max(4.5rem,calc(env(safe-area-inset-bottom)+3.5rem))] left-1/2 -translate-x-1/2">
            <span className="text-[10px] text-gray-600 font-mono">
              {Math.max(0, AD_CONFIG.SONGS_BEFORE_AD - songsSinceLastAd)} songs
              until ad
            </span>
          </div>
        )}
      </div>

      <style>{`
        /* Hide default range inputs */
        input[type="range"] {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
        }
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 0;
          height: 0;
          background: transparent;
          border: none;
          cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 0;
          height: 0;
          background: transparent;
          border: none;
          cursor: pointer;
        }
        input[type="range"]:focus {
          outline: none;
        }
        input[type="range"]::-webkit-slider-runnable-track {
          background: transparent;
          height: 0;
        }
        input[type="range"]::-moz-range-track {
          background: transparent;
          height: 0;
          border: none;
        }
      `}</style>
    </div>
  );
}
