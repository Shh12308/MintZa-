import React, { useState, useRef, useEffect, useCallback } from "react";
import { BACKEND } from "../utils/api";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import {
  Minimize, Play, Pause, SkipBack, SkipForward,
  Shuffle, Repeat, Repeat1, Heart, MoreHorizontal,
  Volume2, VolumeX, Volume1, X, Clock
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
  },
  {
    id: 2,
    imageUrl: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80",
    title: "Discover New Artists",
    description: "Explore curated playlists from emerging artists worldwide",
    ctaText: "Explore Now",
    ctaLink: "/explore",
    advertiser: "Mint Music",
  },
  {
    id: 3,
    imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=80",
    title: "Share Your Music",
    description: "Upload your tracks and build your audience on Mint",
    ctaText: "Start Creating",
    ctaLink: "/upload",
    advertiser: "Mint Music",
  },
  {
    id: 4,
    imageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80",
    title: "High Quality Audio",
    description: "Upgrade for lossless, Hi-Res audio on every track",
    ctaText: "Learn More",
    ctaLink: "/subscribe",
    advertiser: "Mint Music",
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
    audioRef, // Need this for native fast-seek
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  const [userSubscription, setUserSubscription] = useState(null);
  const [isLoadingSubscription, setIsLoadingSubscription] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  const [songsSinceLastAd, setSongsSinceLastAd] = useState(0);
  const [showAd, setShowAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(AD_CONFIG.AD_DURATION);
  const [currentAd, setCurrentAd] = useState(null);
  const [adSkippable, setAdSkippable] = useState(false);
  const adTimerRef = useRef(null);
  const prevTrackIdRef = useRef(null);
  const wasPlayingBeforeAd = useRef(false);
  const songsSinceLastAdRef = useRef(0);

  // ==========================================
  // 🌟 CAPACITOR / PWA: NATIVE MEDIA SESSION
  // ==========================================
  // This gives you Lock Screen controls, Notification controls,
  // and prevents the OS from killing audio in the background.
  useEffect(() => {
    if (!currentTrack || !("mediaSession" in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.title || "Unknown Title",
      artist: currentTrack.artist || "Unknown Artist",
      album: "Mint Music",
      artwork: [
        { src: currentTrack.cover || currentTrack.thumbnail || "https://picsum.photos/512", sizes: "512x512", type: "image/jpeg" },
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

    // Seekbar support for lock screen (iOS 15+ & Android)
    try {
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (details.fastSeek && "fastSeek" in audioRef.current) {
          audioRef.current.fastSeek(details.seekTime);
        } else {
          audioRef.current.currentTime = details.seekTime;
        }
        seek(details.seekTime);
      });
    } catch (e) {}

    return () => {
      actions.forEach(([action]) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch (e) {}
      });
    };
  }, [currentTrack, handleTogglePlay, handleNextTrack, handlePrevTrack, seek, audioRef]);

  // Update Media Session Position State (Moves the lock-screen seekbar)
  useEffect(() => {
    if ("mediaSession" in navigator && duration > 0) {
      navigator.mediaSession.setPositionState({
        duration: Math.max(0, duration),
        playbackRate: 1.0,
        position: Math.max(0, progress),
      });
    }
  }, [progress, duration]);


  const fetchUserSubscription = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsPremium(false);
        setIsLoadingSubscription(false);
        return;
      }

      const response = await fetch(`${BACKEND}/api/user/me`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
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
      const hasPremiumPlan = (user.subscription_plan || "").toLowerCase() !== "free";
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
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND}/api/ads/music`, {
        method: "GET",
        headers: token ? { "Authorization": `Bearer ${token}` } : {},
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

  const reportAdImpression = useCallback(async (adId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      await fetch(`${BACKEND}/api/ads/impression`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ adId, placement: "music_player", trackId: currentTrack?.id }),
      });
    } catch (err) { console.error("Failed to report ad impression:", err); }
  }, [currentTrack]);

  const reportAdClick = useCallback(async (adId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      await fetch(`${BACKEND}/api/ads/click`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ adId, placement: "music_player", trackId: currentTrack?.id }),
      });
    } catch (err) { console.error("Failed to report ad click:", err); }
  }, [currentTrack]);

  const triggerAd = useCallback(async () => {
    wasPlayingBeforeAd.current = playing;
    if (playing) togglePlay();

    const backendAds = await fetchAds();
    let selectedAd;
    if (backendAds && backendAds.length > 0) {
      selectedAd = backendAds[Math.floor(Math.random() * backendAds.length)];
    } else {
      selectedAd = SAMPLE_ADS[Math.floor(Math.random() * SAMPLE_ADS.length)];
    }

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
    setCurrentAd(null);

    if (wasPlayingBeforeAd.current) {
      togglePlay();
      wasPlayingBeforeAd.current = false;
    }
  }, [togglePlay]);

  useEffect(() => {
    if (!currentTrack) return;
    if (prevTrackIdRef.current !== null && prevTrackIdRef.current !== currentTrack.id) {
      const newCount = songsSinceLastAdRef.current + 1;
      songsSinceLastAdRef.current = newCount;
      setSongsSinceLastAd(newCount);

      if (!isPremium && !isLoadingSubscription && newCount >= AD_CONFIG.SONGS_BEFORE_AD) {
        triggerAd();
      }
    }
    prevTrackIdRef.current = currentTrack.id;
  }, [currentTrack?.id, isPremium, isLoadingSubscription, triggerAd]);

  useEffect(() => { fetchUserSubscription(); }, [fetchUserSubscription]);

  useEffect(() => {
    if (!showAd) return;
    setAdCountdown(AD_CONFIG.AD_DURATION);
    setAdSkippable(false);

    adTimerRef.current = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) { clearInterval(adTimerRef.current); closeAd(); return 0; }
        if (prev === 6) setAdSkippable(true);
        return prev - 1;
      });
    }, 1000);

    return () => { if (adTimerRef.current) clearInterval(adTimerRef.current); };
  }, [showAd, closeAd]);

  const handleNextTrack = useCallback(() => { if (showAd) return; nextTrack(); }, [showAd, nextTrack]);
  const handlePrevTrack = useCallback(() => { if (showAd) return; prevTrack(); }, [showAd, prevTrack]);
  const handleTogglePlay = useCallback(() => { if (showAd) return; togglePlay(); }, [showAd, togglePlay]);
  const handleSeek = useCallback((value) => { if (showAd) return; seek(value); }, [showAd, seek]);

  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);

  const handleTouchEnd = () => {
    if (showAd) return;
    if (touchStartY === null || touchEndY === null) return;
    const diff = touchStartY - touchEndY;
    if (diff > 50) handleNextTrack();
    else if (diff < -50) handlePrevTrack();
    setTouchStartY(null);
    setTouchEndY(null);
  };

  const handleAdCtaClick = useCallback(() => {
    if (currentAd?.id) reportAdClick(currentAd.id);
    if (currentAd?.ctaLink) { closeAd(); window.open(currentAd.ctaLink, "_blank"); }
  }, [currentAd, closeAd, reportAdClick]);

  if (!currentTrack) return null;

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatAdTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, "0")}` : `${s}s`;
  };

  const isLongText = (text) => (text && text.length > 20);

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-50 overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background Blur */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-40 scale-125"
        style={{ backgroundImage: `url(${currentTrack.cover || currentTrack.thumbnail})` }}
      />

      {/* 🌟 CAPACITOR SAFE AREA: Minimize Button */}
      <button
        className="absolute top-[max(1.5rem,env(safe-area-inset-top))] left-[max(1rem,env(safe-area-inset-left))] z-10 p-2 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700 transition"
        onClick={() => setShowFull(false)}
      >
        <Minimize size={24} />
      </button>

      {/* 🌟 CAPACITOR SAFE AREA: Premium/Free Badge */}
      {!isLoadingSubscription && (
        <div className="absolute top-[max(1.5rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-10">
          {isPremium ? (
            <span className="px-3 py-1 bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-bold rounded-full">
              ✦ PREMIUM
            </span>
          ) : (
            <span className="px-3 py-1 bg-gray-800/80 backdrop-blur text-gray-300 text-xs font-medium rounded-full">
              Free • {Math.max(0, AD_CONFIG.SONGS_BEFORE_AD - songsSinceLastAd)} songs until ad
            </span>
          )}
        </div>
      )}

      <div className="z-10 w-full h-full flex flex-col p-6 max-w-lg mx-auto">
        {/* Spacer for safe area */}
        <div className="h-16"></div>

        {/* 🌟 SPOTIFY UI: Spinning Album Art */}
        <div className="flex-1 flex items-center justify-center w-full px-4">
          <div className={`w-full aspect-square relative transition-all duration-500 ${showAd ? "scale-90 opacity-50 blur-sm" : ""}`}>
            {/* Drop Shadow */}
            <div className="absolute inset-4 bg-black/50 blur-2xl rounded-full translate-y-4"></div>
            
            <img
              src={currentTrack.cover || currentTrack.thumbnail}
              alt={currentTrack.title}
              className="w-full h-full object-cover rounded-2xl shadow-2xl bg-gray-800 relative z-10 animate-spin-slow"
              style={{ 
                animationPlayState: (playing && !showAd) ? 'running' : 'paused',
                borderRadius: '10%' // Spotify style rounded corners
              }}
            />
          </div>
        </div>

        {/* 🌟 SPOTIFY UI: Marquee Text for long titles */}
        <div className={`text-center mt-8 mb-4 transition-all duration-300 ${showAd ? "opacity-30" : ""}`}>
          <div className="overflow-hidden h-8 flex items-center justify-center">
            <h2 className={`text-2xl font-bold whitespace-nowrap ${isLongText(currentTrack.title) ? 'animate-marquee' : ''}`}>
              {currentTrack.title}
            </h2>
          </div>
          <p className={`text-lg text-gray-300 mt-1 overflow-hidden h-7 flex items-center justify-center ${isLongText(currentTrack.artist) ? 'w-full' : ''}`}>
            <span className={`whitespace-nowrap ${isLongText(currentTrack.artist) ? 'animate-marquee-slow' : ''}`}>
              {currentTrack.artist}
            </span>
          </p>
        </div>

        {/* Seekbar */}
        <div className={`w-full mb-6 px-2 transition-all duration-300 ${showAd ? "opacity-30 pointer-events-none" : ""}`}>
          <input
            type="range"
            value={progress}
            max={duration || 100}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
            <span>{formatTime(progress)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className={`w-full flex items-center justify-between px-4 mb-8 transition-all duration-300 ${showAd ? "opacity-30 pointer-events-none" : ""}`}>
          <button
            onClick={() => setShuffle(!shuffle)}
            className={`p-3 rounded-full transition ${shuffle ? "text-green-500" : "text-gray-400 hover:text-white"}`}
          >
            <Shuffle size={24} fill={shuffle ? "currentColor" : "none"} />
          </button>
          <button onClick={handlePrevTrack} className="p-3 text-gray-300 hover:text-white active:scale-90 transition-transform">
            <SkipBack size={28} fill="currentColor" />
          </button>
          <button
            onClick={handleTogglePlay}
            className="p-5 rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform shadow-lg shadow-white/20"
          >
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} className="ml-1" fill="currentColor" />}
          </button>
          <button onClick={handleNextTrack} className="p-3 text-gray-300 hover:text-white active:scale-90 transition-transform">
            <SkipForward size={28} fill="currentColor" />
          </button>
          <button
            onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
            className={`p-3 rounded-full transition ${repeat !== "none" ? "text-green-500" : "text-gray-400 hover:text-white"}`}
          >
            {repeat === "one" ? <Repeat1 size={24} fill="currentColor" /> : <Repeat size={24} fill={repeat === "all" ? "currentColor" : "none"} />}
          </button>
        </div>

        {/* Bottom Utils */}
        <div className={`w-full flex items-center justify-between px-4 pb-[max(2rem,env(safe-area-inset-bottom))] transition-all duration-300 ${showAd ? "opacity-30 pointer-events-none" : ""}`}>
          <button
            onClick={() => {
              if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id);
              else addToFavorites(currentTrack.id);
            }}
            className={`transition active:scale-90 ${favorites.includes(currentTrack.id) ? "text-green-500" : "text-gray-400"}`}
          >
            <Heart size={24} fill={favorites.includes(currentTrack.id) ? "currentColor" : "none"} />
          </button>

          <div className="flex items-center gap-2 w-1/3">
            <button onClick={() => changeVolume(0)} className="text-gray-400">
              {volume === 0 ? <VolumeX size={20} /> : volume < 0.5 ? <Volume1 size={20} /> : <Volume2 size={20} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="flex-1 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer"
            />
          </div>

          <button className="text-gray-400">
            <MoreHorizontal size={24} />
          </button>
        </div>
      </div>

      {/* Ad Overlay */}
      {showAd && currentAd && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-fade-in">
          {/* Ad content remains exactly the same */}
          <div className="w-full max-w-sm mx-4">
            <div className="w-full h-1 bg-gray-800 rounded-full mb-6 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((AD_CONFIG.AD_DURATION - adCountdown) / AD_CONFIG.AD_DURATION) * 100}%` }}
              />
            </div>
            <div className="bg-gradient-to-b from-gray-900 to-gray-950 rounded-3xl overflow-hidden shadow-2xl border border-gray-800">
              <div className="relative aspect-[16/9] overflow-hidden">
                <img src={currentAd.imageUrl} alt={currentAd.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <Clock size={12} className="text-gray-400" />
                  <span className="text-xs font-mono text-white">{formatAdTime(adCountdown)}</span>
                </div>
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300">Ad</span>
                </div>
                <div className="absolute bottom-3 left-3">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">{currentAd.advertiser || "Sponsored"}</span>
                </div>
              </div>
              <div className="p-5">
                <h3 className="text-xl font-bold mb-2">{currentAd.title}</h3>
                <p className="text-sm text-gray-400 mb-5 leading-relaxed">{currentAd.description}</p>
                <button onClick={handleAdCtaClick} className="w-full py-3.5 bg-white text-black font-bold rounded-full hover:bg-gray-100 active:scale-[0.98] transition-all">
                  {currentAd.ctaText || "Learn More"}
                </button>
                <div className="mt-4 flex items-center justify-center gap-3">
                  {adSkippable ? (
                    <button onClick={closeAd} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
                      <X size={14} /> Skip Ad
                    </button>
                  ) : (
                    <span className="text-xs text-gray-600">Skippable in {adCountdown}s</span>
                  )}
                </div>
              </div>
            </div>
            <p className="text-center text-[11px] text-gray-600 mt-4">
              {AD_CONFIG.SONGS_BEFORE_AD} songs between ads •{" "}
              <button onClick={handleAdCtaClick} className="text-green-500 hover:text-green-400 underline underline-offset-2">
                Go ad-free
              </button>
            </p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        
        /* 🌟 SPOTIFY UI: Slow continuous spin */
        @keyframes spin-slow {
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 10s linear infinite;
        }

        /* 🌟 SPOTIFY UI: Marquee scrolling text */
        @keyframes marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 10s linear infinite;
        }
        .animate-marquee-slow {
          animation: marquee 15s linear infinite;
        }
      `}</style>
    </div>
  );
}
