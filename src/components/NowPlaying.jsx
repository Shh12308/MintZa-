import React, { useState, useRef, useEffect, useCallback } from "react";
import { BACKEND } from "../utils/api";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import {
  Minimize, Play, Pause, SkipBack, SkipForward,
  Shuffle, Repeat, Repeat1, Heart, MoreHorizontal,
  Volume2, VolumeX, Volume1, X, Clock
} from "lucide-react";

// Ad configuration
const AD_CONFIG = {
  SONGS_BEFORE_AD: 7,        // Show ad every 7 songs
  AD_DURATION: 15,            // 15 second ad
  AD_COOLDOWN: 0,             // Cooldown after ad (seconds)
  PREMIUM_ROLES: ["premium", "admin", "creator"], // Roles exempt from ads
};

// Sample ad data (in production, fetch from backend)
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
    trackHistory, // We'll need this to count songs
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  // Backend & subscription state
  const [userSubscription, setUserSubscription] = useState(null);
  const [isLoadingSubscription, setIsLoadingSubscription] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  // Ad state
  const [songsSinceLastAd, setSongsSinceLastAd] = useState(0);
  const [showAd, setShowAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(AD_CONFIG.AD_DURATION);
  const [currentAd, setCurrentAd] = useState(null);
  const [adSkippable, setAdSkippable] = useState(false);
  const adTimerRef = useRef(null);
  const prevTrackIdRef = useRef(null);
  const wasPlayingBeforeAd = useRef(false);

  // ==========================================
  // FETCH USER SUBSCRIPTION FROM BACKEND
  // ==========================================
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
        // If 401/403, user is not authenticated — treat as free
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

      // Check if user has premium access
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

  // ==========================================
  // FETCH ADS FROM BACKEND (optional)
  // ==========================================
  const fetchAds = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BACKEND}/api/ads/music`, {
        method: "GET",
        headers: token ? { "Authorization": `Bearer ${token}` } : {},
      });

      if (response.ok) {
        const data = await response.json();
        if (data.ads && data.ads.length > 0) {
          return data.ads;
        }
      }
    } catch (err) {
      console.error("Failed to fetch ads, using fallback:", err);
    }
    return null;
  }, []);

  // ==========================================
  // REPORT AD IMPRESSION TO BACKEND
  // ==========================================
  const reportAdImpression = useCallback(async (adId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      await fetch(`${BACKEND}/api/ads/impression`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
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
  }, [currentTrack]);

  // ==========================================
  // REPORT AD CLICK TO BACKEND
  // ==========================================
  const reportAdClick = useCallback(async (adId) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      await fetch(`${BACKEND}/api/ads/click`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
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
  }, [currentTrack]);

  // ==========================================
  // TRACK SONG CHANGES FOR AD TRIGGERING
  // ==========================================
  useEffect(() => {
    if (!currentTrack) return;

    // Only count when track actually changes (not on re-render)
    if (prevTrackIdRef.current !== null && prevTrackIdRef.current !== currentTrack.id) {
      const newCount = songsSinceLastAd + 1;
      setSongsSinceLastAd(newCount);

      // Trigger ad for free users after N songs
      if (!isPremium && !isLoadingSubscription && newCount >= AD_CONFIG.SONGS_BEFORE_AD) {
        triggerAd();
      }
    }

    prevTrackIdRef.current = currentTrack.id;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id]);

  // ==========================================
  // INITIAL LOAD
  // ==========================================
  useEffect(() => {
    fetchUserSubscription();
  }, [fetchUserSubscription]);

  // ==========================================
  // AD TIMER LOGIC
  // ==========================================
  useEffect(() => {
    if (!showAd) return;

    setAdCountdown(AD_CONFIG.AD_DURATION);
    setAdSkippable(false);

    adTimerRef.current = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          // Ad time is up — auto close
          clearInterval(adTimerRef.current);
          closeAd();
          return 0;
        }
        // Allow skip after 5 seconds
        if (prev === 5) {
          setAdSkippable(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (adTimerRef.current) clearInterval(adTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAd]);

  // ==========================================
  // TRIGGER AD
  // ==========================================
  const triggerAd = useCallback(async () => {
    // Pause current playback
    wasPlayingBeforeAd.current = playing;
    if (playing) togglePlay();

    // Try fetching real ads from backend first
    const backendAds = await fetchAds();

    if (backendAds && backendAds.length > 0) {
      const randomAd = backendAds[Math.floor(Math.random() * backendAds.length)];
      setCurrentAd(randomAd);
    } else {
      // Fallback to sample ads
      const randomAd = SAMPLE_ADS[Math.floor(Math.random() * SAMPLE_ADS.length)];
      setCurrentAd(randomAd);
    }

    setShowAd(true);
    reportAdImpression(currentAd?.id || 0);
  }, [playing, togglePlay, fetchAds, reportAdImpression, currentAd]);

  // ==========================================
  // CLOSE AD
  // ==========================================
  const closeAd = useCallback(() => {
    if (adTimerRef.current) clearInterval(adTimerRef.current);
    setShowAd(false);
    setSongsSinceLastAd(0);
    setAdSkippable(false);
    setCurrentAd(null);

    // Resume playback if it was playing before ad
    if (wasPlayingBeforeAd.current) {
      togglePlay();
      wasPlayingBeforeAd.current = false;
    }
  }, [togglePlay]);

  // ==========================================
  // HANDLE AD CTA CLICK
  // ==========================================
  const handleAdCtaClick = useCallback(() => {
    if (currentAd?.id) {
      reportAdClick(currentAd.id);
    }
    if (currentAd?.ctaLink) {
      closeAd();
      window.open(currentAd.ctaLink, "_blank");
    }
  }, [currentAd, closeAd, reportAdClick]);

  // ==========================================
  // INTERCEPT NEXT/PREV TO PREVENT SKIP DURING AD
  // ==========================================
  const handleNextTrack = useCallback(() => {
    if (showAd) return; // Block during ad
    nextTrack();
  }, [showAd, nextTrack]);

  const handlePrevTrack = useCallback(() => {
    if (showAd) return; // Block during ad
    prevTrack();
  }, [showAd, prevTrack]);

  const handleTogglePlay = useCallback(() => {
    if (showAd) return; // Block during ad
    togglePlay();
  }, [showAd, togglePlay]);

  const handleSeek = useCallback((value) => {
    if (showAd) return; // Block during ad
    seek(value);
  }, [showAd, seek]);

  // ==========================================
  // SWIPE HANDLERS
  // ==========================================
  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);

  const handleTouchEnd = () => {
    if (showAd) return; // Block swipe during ad
    if (touchStartY === null || touchEndY === null) return;
    const diff = touchStartY - touchEndY;
    if (diff > 50) handleNextTrack();
    else if (diff < -50) handlePrevTrack();
    setTouchStartY(null);
    setTouchEndY(null);
  };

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

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-50"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Blurred Background */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-40"
        style={{ backgroundImage: `url(${currentTrack.cover || currentTrack.thumbnail})` }}
      />

      {/* Close Button */}
      <button
        className="absolute top-6 left-4 z-10 p-2 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700 transition"
        onClick={() => setShowFull(false)}
      >
        <Minimize size={24} />
      </button>

      {/* Premium Badge (top right) */}
      {!isLoadingSubscription && (
        <div className="absolute top-6 right-4 z-10">
          {isPremium ? (
            <span className="px-3 py-1 bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-bold rounded-full">
              ✦ PREMIUM
            </span>
          ) : (
            <span className="px-3 py-1 bg-gray-800/80 backdrop-blur text-gray-300 text-xs font-medium rounded-full">
              Free • {AD_CONFIG.SONGS_BEFORE_AD - songsSinceLastAd} songs until ad
            </span>
          )}
        </div>
      )}

      <div className="z-10 w-full h-full flex flex-col p-6 max-w-lg mx-auto">
        <div className="h-12"></div>

        {/* Album Art */}
        <div className="flex-1 flex items-center justify-center w-full">
          <img
            src={currentTrack.cover || currentTrack.thumbnail}
            alt={currentTrack.title}
            className={`w-full aspect-square object-cover rounded-2xl shadow-2xl bg-gray-800 transition-all duration-300 ${
              showAd ? "scale-90 opacity-50 blur-sm" : ""
            }`}
          />
        </div>

        {/* Track Info */}
        <div className={`text-center mt-6 mb-4 transition-all duration-300 ${showAd ? "opacity-30" : ""}`}>
          <h2 className="text-2xl font-bold mb-1 truncate">{currentTrack.title}</h2>
          <p className="text-lg text-gray-300">{currentTrack.artist}</p>
        </div>

        {/* Progress Bar */}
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

        {/* Controls */}
        <div className={`w-full flex items-center justify-between px-4 mb-8 transition-all duration-300 ${showAd ? "opacity-30 pointer-events-none" : ""}`}>
          <button
            onClick={() => setShuffle(!shuffle)}
            className={`p-3 rounded-full transition ${shuffle ? "text-blue-500" : "text-gray-400 hover:text-white"}`}
          >
            <Shuffle size={24} fill={shuffle ? "currentColor" : "none"} />
          </button>
          <button onClick={handlePrevTrack} className="p-3 text-gray-300 hover:text-white">
            <SkipBack size={28} fill="currentColor" />
          </button>
          <button
            onClick={handleTogglePlay}
            className="p-5 rounded-full bg-white text-black hover:scale-105 transition shadow-lg shadow-white/20"
          >
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} className="ml-1" fill="currentColor" />}
          </button>
          <button onClick={handleNextTrack} className="p-3 text-gray-300 hover:text-white">
            <SkipForward size={28} fill="currentColor" />
          </button>
          <button
            onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
            className={`p-3 rounded-full transition ${repeat !== "none" ? "text-blue-500" : "text-gray-400 hover:text-white"}`}
          >
            {repeat === "one" ? <Repeat1 size={24} fill="currentColor" /> : <Repeat size={24} fill={repeat === "all" ? "currentColor" : "none"} />}
          </button>
        </div>

        {/* Bottom Actions */}
        <div className={`w-full flex items-center justify-between px-4 transition-all duration-300 ${showAd ? "opacity-30 pointer-events-none" : ""}`}>
          <button
            onClick={() => {
              if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id);
              else addToFavorites(currentTrack.id);
            }}
            className={`transition ${favorites.includes(currentTrack.id) ? "text-red-500" : "text-gray-400"}`}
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

      {/* ========================================== */}
      {/* AD OVERLAY (Spotify-style) */}
      {/* ========================================== */}
      {showAd && currentAd && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-fade-in">
          <div className="w-full max-w-sm mx-4">
            {/* Ad countdown bar at top */}
            <div className="w-full h-1 bg-gray-800 rounded-full mb-6 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-1000 ease-linear"
                style={{ width: `${((AD_CONFIG.AD_DURATION - adCountdown) / AD_CONFIG.AD_DURATION) * 100}%` }}
              />
            </div>

            {/* Ad Card */}
            <div className="bg-gradient-to-b from-gray-900 to-gray-950 rounded-3xl overflow-hidden shadow-2xl border border-gray-800">
              {/* Ad Image */}
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={currentAd.imageUrl}
                  alt={currentAd.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />

                {/* Timer Badge */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/70 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <Clock size={12} className="text-gray-400" />
                  <span className="text-xs font-mono text-white">{formatAdTime(adCountdown)}</span>
                </div>

                {/* Ad Label */}
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300">
                    Ad
                  </span>
                </div>

                {/* Advertiser */}
                <div className="absolute bottom-3 left-3">
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                    {currentAd.advertiser || "Sponsored"}
                  </span>
                </div>
              </div>

              {/* Ad Content */}
              <div className="p-5">
                <h3 className="text-xl font-bold mb-2">{currentAd.title}</h3>
                <p className="text-sm text-gray-400 mb-5 leading-relaxed">
                  {currentAd.description}
                </p>

                {/* CTA Button */}
                <button
                  onClick={handleAdCtaClick}
                  className="w-full py-3.5 bg-white text-black font-bold rounded-full hover:bg-gray-100 active:scale-[0.98] transition-all"
                >
                  {currentAd.ctaText || "Learn More"}
                </button>

                {/* Skip / Close */}
                <div className="mt-4 flex items-center justify-center gap-3">
                  {adSkippable ? (
                    <button
                      onClick={closeAd}
                      className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition"
                    >
                      <X size={14} />
                      Skip Ad
                    </button>
                  ) : (
                    <span className="text-xs text-gray-600">
                      Skippable in {adCountdown}s
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Songs remaining hint */}
            <p className="text-center text-[11px] text-gray-600 mt-4">
              {AD_CONFIG.SONGS_BEFORE_AD} songs between ads •{" "}
              <button
                onClick={handleAdCtaClick}
                className="text-green-500 hover:text-green-400 underline underline-offset-2"
              >
                Go ad-free
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Fade-in animation style */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
