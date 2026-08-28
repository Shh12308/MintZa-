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
} from "lucide-react";

const AD_CONFIG = {
  SONGS_BEFORE_AD: 7,
  AD_DURATION: 15,
  PREMIUM_ROLES: ["premium", "admin", "creator"],
};

const SAMPLE_ADS = [
  {
    id: 1,
    imageUrl:
      "https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=1000&q=90",
    title: "Upgrade to Premium",
    description:
      "Enjoy ad-free music, offline downloads, and unlimited skips.",
    ctaText: "Get Premium",
    ctaLink: "/subscribe",
    advertiser: "Mint Music",
    brandColor: "#1DB954",
  },
  {
    id: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1000&q=90",
    title: "Discover New Artists",
    description:
      "Explore curated playlists from emerging artists worldwide.",
    ctaText: "Explore Now",
    ctaLink: "/explore",
    advertiser: "Mint Music",
    brandColor: "#7C3AED",
  },
  {
    id: 3,
    imageUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1000&q=90",
    title: "Share Your Music",
    description:
      "Upload your tracks and build your audience on Mint.",
    ctaText: "Start Creating",
    ctaLink: "/upload",
    advertiser: "Mint Music",
    brandColor: "#E11D48",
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

  // --------------------------------------------------
  // UI STATE
  // --------------------------------------------------

  const [userSubscription, setUserSubscription] = useState(null);
  const [isLoadingSubscription, setIsLoadingSubscription] = useState(true);
  const [isPremium, setIsPremium] = useState(false);

  const [songsSinceLastAd, setSongsSinceLastAd] = useState(0);
  const [showAd, setShowAd] = useState(false);
  const [adCountdown, setAdCountdown] = useState(AD_CONFIG.AD_DURATION);
  const [currentAd, setCurrentAd] = useState(null);
  const [adSkippable, setAdSkippable] = useState(false);
  const [adProgress, setAdProgress] = useState(0);

  const [isDragging, setIsDragging] = useState(false);
  const [dragY, setDragY] = useState(0);

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const touchStartY = useRef(null);
  const touchCurrentY = useRef(null);

  const adTimerRef = useRef(null);
  const prevTrackIdRef = useRef(null);
  const wasPlayingBeforeAd = useRef(false);
  const songsSinceLastAdRef = useRef(0);

  // --------------------------------------------------
  // SUBSCRIPTION
  // --------------------------------------------------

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
          setUserSubscription({
            plan: "free",
            role: "user",
          });
        }

        setIsLoadingSubscription(false);
        return;
      }

      const data = await response.json();
      const user = data.user || data;

      const plan = user.subscription_plan || "free";
      const role = user.role || "user";
      const expires = user.subscription_expires || null;

      setUserSubscription({
        plan,
        role,
        expires,
      });

      const hasPremiumRole = AD_CONFIG.PREMIUM_ROLES.includes(
        role.toLowerCase()
      );

      const hasPremiumPlan = plan.toLowerCase() !== "free";

      const notExpired = expires
        ? new Date(expires) > new Date()
        : false;

      setIsPremium(
        hasPremiumRole || (hasPremiumPlan && notExpired)
      );
    } catch (error) {
      console.error("Failed to fetch subscription:", error);
      setIsPremium(false);
    } finally {
      setIsLoadingSubscription(false);
    }
  }, []);

  // --------------------------------------------------
  // ADS
  // --------------------------------------------------

  const fetchAds = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("mintza_token") ||
        localStorage.getItem("token");

      const response = await fetch(`${BACKEND}/api/ads/music`, {
        method: "GET",
        headers: token
          ? {
              Authorization: `Bearer ${token}`,
            }
          : {},
      });

      if (response.ok) {
        const data = await response.json();

        if (data.ads?.length) {
          return data.ads;
        }
      }
    } catch (error) {
      console.error("Failed to fetch ads:", error);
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
      } catch (error) {
        console.error("Failed to report ad impression:", error);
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
      } catch (error) {
        console.error("Failed to report ad click:", error);
      }
    },
    [currentTrack]
  );

  const triggerAd = useCallback(async () => {
    wasPlayingBeforeAd.current = playing;

    if (playing) {
      togglePlay();
    }

    const backendAds = await fetchAds();

    const selectedAd =
      backendAds?.length > 0
        ? backendAds[
            Math.floor(Math.random() * backendAds.length)
          ]
        : SAMPLE_ADS[
            Math.floor(Math.random() * SAMPLE_ADS.length)
          ];

    setCurrentAd(selectedAd);
    setShowAd(true);

    reportAdImpression(selectedAd.id);
  }, [
    playing,
    togglePlay,
    fetchAds,
    reportAdImpression,
  ]);

  const closeAd = useCallback(() => {
    if (adTimerRef.current) {
      clearInterval(adTimerRef.current);
    }

    setShowAd(false);
    setCurrentAd(null);
    setAdCountdown(AD_CONFIG.AD_DURATION);
    setAdSkippable(false);
    setAdProgress(0);

    setSongsSinceLastAd(0);
    songsSinceLastAdRef.current = 0;

    if (wasPlayingBeforeAd.current) {
      togglePlay();
      wasPlayingBeforeAd.current = false;
    }
  }, [togglePlay]);

  // --------------------------------------------------
  // PLAYER CONTROLS
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SWIPE DOWN
  // --------------------------------------------------

  const handleTouchStart = useCallback(
    (event) => {
      if (showAd) return;

      touchStartY.current = event.touches[0].clientY;
      touchCurrentY.current = event.touches[0].clientY;

      setIsDragging(false);
    },
    [showAd]
  );

  const handleTouchMove = useCallback(
    (event) => {
      if (
        showAd ||
        touchStartY.current === null
      ) {
        return;
      }

      const currentY = event.touches[0].clientY;

      touchCurrentY.current = currentY;

      const diff = currentY - touchStartY.current;

      if (diff > 10) {
        setIsDragging(true);
        setDragY(diff * 0.4);
      }
    },
    [showAd]
  );

  const handleTouchEnd = useCallback(() => {
    if (showAd) return;

    if (isDragging) {
      const diff =
        touchCurrentY.current - touchStartY.current;

      if (diff > 120) {
        setShowFull(false);
      }
    }

    setDragY(0);
    setIsDragging(false);

    touchStartY.current = null;
    touchCurrentY.current = null;
  }, [showAd, isDragging, setShowFull]);

  // --------------------------------------------------
  // AD CTA
  // --------------------------------------------------

  const handleAdCtaClick = useCallback(() => {
    if (currentAd?.id) {
      reportAdClick(currentAd.id);
    }

    if (currentAd?.ctaLink) {
      closeAd();
      window.open(currentAd.ctaLink, "_blank");
    }
  }, [
    currentAd,
    closeAd,
    reportAdClick,
  ]);

  // --------------------------------------------------
  // MEDIA SESSION
  // --------------------------------------------------

  useEffect(() => {
    if (
      !currentTrack ||
      !("mediaSession" in navigator)
    ) {
      return;
    }

    navigator.mediaSession.metadata =
      new MediaMetadata({
        title:
          currentTrack.title ||
          "Unknown Title",
        artist:
          currentTrack.artist ||
          "Unknown Artist",
        album:
          currentTrack.album ||
          "Mint Music",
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
        navigator.mediaSession.setActionHandler(
          action,
          handler
        );
      } catch {
        // Unsupported Media Session action
      }
    });

    try {
      navigator.mediaSession.setActionHandler(
        "seekto",
        (details) => {
          seek(details.seekTime);
        }
      );
    } catch {
      // Unsupported
    }

    return () => {
      actions.forEach(([action]) => {
        try {
          navigator.mediaSession.setActionHandler(
            action,
            null
          );
        } catch {
          // noop
        }
      });

      try {
        navigator.mediaSession.setActionHandler(
          "seekto",
          null
        );
      } catch {
        // noop
      }
    };
  }, [
    currentTrack,
    handleTogglePlay,
    handleNextTrack,
    handlePrevTrack,
    seek,
  ]);

  useEffect(() => {
    if (
      "mediaSession" in navigator &&
      duration > 0
    ) {
      try {
        navigator.mediaSession.setPositionState({
          duration: Math.max(0, duration),
          playbackRate: 1,
          position: Math.min(
            Math.max(0, progress),
            duration
          ),
        });
      } catch {
        // noop
      }
    }
  }, [progress, duration]);

  // --------------------------------------------------
  // SONG COUNT / ADS
  // --------------------------------------------------

  useEffect(() => {
    if (!currentTrack) return;

    if (
      prevTrackIdRef.current !== null &&
      prevTrackIdRef.current !== currentTrack.id
    ) {
      const newCount =
        songsSinceLastAdRef.current + 1;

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
  }, [
    currentTrack?.id,
    isPremium,
    isLoadingSubscription,
    triggerAd,
  ]);

  useEffect(() => {
    fetchUserSubscription();
  }, [fetchUserSubscription]);

  // --------------------------------------------------
  // AD TIMER
  // --------------------------------------------------

  useEffect(() => {
    if (!showAd) return;

    setAdCountdown(AD_CONFIG.AD_DURATION);
    setAdSkippable(false);
    setAdProgress(0);

    adTimerRef.current = setInterval(() => {
      setAdCountdown((previous) => {
        const next = previous - 1;

        setAdProgress(
          ((AD_CONFIG.AD_DURATION - next) /
            AD_CONFIG.AD_DURATION) *
            100
        );

        if (next <= 0) {
          clearInterval(adTimerRef.current);
          closeAd();
          return 0;
        }

        if (next <= 5) {
          setAdSkippable(true);
        }

        return next;
      });
    }, 1000);

    return () => {
      if (adTimerRef.current) {
        clearInterval(adTimerRef.current);
      }
    };
  }, [showAd, closeAd]);

  // --------------------------------------------------
  // BODY LOCK
  // --------------------------------------------------

  useEffect(() => {
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  if (!currentTrack) return null;

  const formatTime = (seconds) => {
    if (!seconds || Number.isNaN(seconds)) {
      return "0:00";
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const formatAdTime = (seconds) => {
    if (seconds <= 0) return "0s";

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return mins > 0
      ? `${mins}:${secs
          .toString()
          .padStart(2, "0")}`
      : `${secs}s`;
  };

  const isFavorited = favorites.includes(
    currentTrack.id
  );

  const progressPercent =
    duration > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (progress / duration) * 100
          )
        )
      : 0;

  const albumArt =
    currentTrack.cover ||
    currentTrack.thumbnail;

  // ==================================================
  // AD SCREEN
  // ==================================================

  if (showAd && currentAd) {
    return (
      <div className="fixed inset-0 z-[100] bg-black text-white overflow-hidden select-none">
        {/* Blurred artwork background */}
        <div className="absolute inset-0">
          <img
            src={currentAd.imageUrl}
            alt=""
            className="w-full h-full object-cover scale-125 blur-[80px] opacity-30"
          />

          <div className="absolute inset-0 bg-black/75" />

          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/70 to-black" />
        </div>

        {/* Progress */}
        <div className="absolute top-0 left-0 right-0 z-30 h-[3px] bg-white/10">
          <div
            className="h-full transition-[width] duration-1000 linear"
            style={{
              width: `${adProgress}%`,
              backgroundColor:
                currentAd.brandColor ||
                "#1DB954",
            }}
          />
        </div>

        {/* Header */}
        <div
          className="relative z-10 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]"
        >
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor:
                  currentAd.brandColor ||
                  "#1DB954",
              }}
            />

            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              {currentAd.advertiser ||
                "Sponsored"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-xl">
              <Clock
                size={12}
                className="text-white/60"
              />

              <span className="text-xs font-mono">
                {formatAdTime(adCountdown)}
              </span>
            </div>

            {adSkippable && (
              <button
                onClick={closeAd}
                className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-black transition active:scale-95"
              >
                Skip
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-7 pb-20">
          <div className="w-full max-w-[360px]">
            <div className="aspect-square overflow-hidden rounded-2xl shadow-2xl">
              <img
                src={currentAd.imageUrl}
                alt={currentAd.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-8">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/40">
                Sponsored
              </p>

              <h2 className="text-3xl font-black tracking-tight">
                {currentAd.title}
              </h2>

              <p className="mt-3 text-base leading-relaxed text-white/55">
                {currentAd.description}
              </p>
            </div>

            <button
              onClick={handleAdCtaClick}
              className="mt-7 w-full rounded-full py-4 text-sm font-bold transition active:scale-[0.98]"
              style={{
                backgroundColor:
                  currentAd.brandColor ||
                  "#1DB954",
                color: "#000",
              }}
            >
              {currentAd.ctaText ||
                "Learn More"}
            </button>

            {!adSkippable && (
              <p className="mt-5 text-center text-xs text-white/30">
                Skip available in{" "}
                {adCountdown}s
              </p>
            )}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
          <button
            onClick={handleAdCtaClick}
            className="text-[11px] text-white/30 underline underline-offset-4"
          >
            Go ad-free with Premium
          </button>
        </div>
      </div>
    );
  }

  // ==================================================
  // NOW PLAYING
  // ==================================================

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black text-white select-none"
      style={{
        transform: `translateY(${dragY}px)`,
        transition: isDragging
          ? "none"
          : "transform 280ms cubic-bezier(.22,.61,.36,1)",
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* =================================================
          BACKGROUND
      ================================================= */}

      <div className="absolute inset-0 overflow-hidden">
        <img
          src={albumArt}
          alt=""
          className="absolute inset-0 h-full w-full scale-[1.25] object-cover blur-[100px] opacity-40"
        />

        <div className="absolute inset-0 bg-black/65" />

        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/45 to-black/95" />
      </div>

      {/* =================================================
          PLAYER
      ================================================= */}

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[520px] flex-col px-5">
        {/* TOP BAR */}

        <header
          className="flex shrink-0 items-center justify-between"
          style={{
            paddingTop:
              "max(0.75rem, env(safe-area-inset-top))",
          }}
        >
          <button
            onClick={() => setShowFull(false)}
            aria-label="Close player"
            className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-90"
          >
            <ChevronDown
              size={27}
              strokeWidth={1.8}
            />
          </button>

          <div className="min-w-0 px-4 text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/40">
              Playing from
            </p>

            <p className="mt-1 truncate text-xs font-semibold text-white/90">
              {currentTrack.album ||
                "Mint Music"}
            </p>
          </div>

          <button
            aria-label="More options"
            className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-90"
          >
            <MoreHorizontal
              size={25}
              strokeWidth={1.8}
            />
          </button>
        </header>

        {/* =================================================
            ARTWORK
        ================================================= */}

        <main className="flex min-h-0 flex-1 items-center justify-center py-6">
          <div className="relative w-full max-w-[390px]">
            <div
              className={`overflow-hidden rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.55)] transition-transform duration-500 ${
                playing
                  ? "scale-100"
                  : "scale-[0.985]"
              }`}
            >
              <div className="aspect-square">
                <img
                  src={albumArt}
                  alt={
                    currentTrack.title ||
                    "Album artwork"
                  }
                  draggable={false}
                  className="h-full w-full object-cover bg-neutral-900"
                />
              </div>
            </div>
          </div>
        </main>

        {/* =================================================
            TRACK INFO
        ================================================= */}

        <section className="shrink-0">
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[22px] font-bold leading-tight tracking-[-0.025em]">
                {currentTrack.title ||
                  "Untitled Track"}
              </h1>

              <p className="mt-1 truncate text-[15px] font-medium text-white/55">
                {currentTrack.artist ||
                  "Unknown Artist"}
              </p>
            </div>

            <button
              onClick={() => {
                if (isFavorited) {
                  removeFromFavorites(
                    currentTrack.id
                  );
                } else {
                  addToFavorites(
                    currentTrack.id
                  );
                }
              }}
              aria-label={
                isFavorited
                  ? "Remove from favorites"
                  : "Add to favorites"
              }
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-90"
            >
              <Heart
                size={24}
                strokeWidth={1.8}
                fill={
                  isFavorited
                    ? "#1DB954"
                    : "none"
                }
                className={
                  isFavorited
                    ? "text-[#1DB954]"
                    : "text-white/70"
                }
              />
            </button>
          </div>
        </section>

        {/* =================================================
            PROGRESS
        ================================================= */}

        <section className="mt-6 shrink-0">
          <div className="group relative h-4 flex items-center">
            <div className="absolute left-0 right-0 h-1 rounded-full bg-white/20" />

            <div
              className="absolute left-0 h-1 rounded-full bg-white transition-[width] duration-75"
              style={{
                width: `${progressPercent}%`,
              }}
            />

            <input
              aria-label="Track progress"
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={progress}
              onChange={(event) =>
                handleSeek(
                  Number(event.target.value)
                )
              }
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />

            <div
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white opacity-0 shadow transition-opacity group-hover:opacity-100"
              style={{
                left: `${progressPercent}%`,
              }}
            />
          </div>

          <div className="mt-1 flex justify-between text-[10px] font-medium tabular-nums text-white/45">
            <span>{formatTime(progress)}</span>

            <span>
              -{formatTime(
                Math.max(
                  0,
                  duration - progress
                )
              )}
            </span>
          </div>
        </section>

        {/* =================================================
            CONTROLS
        ================================================= */}

        <section className="mt-5 flex shrink-0 items-center justify-between px-1">
          <button
            onClick={() =>
              setShuffle(!shuffle)
            }
            aria-label="Shuffle"
            className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 ${
              shuffle
                ? "text-[#1DB954]"
                : "text-white/60"
            }`}
          >
            <Shuffle
              size={21}
              strokeWidth={1.8}
            />
          </button>

          <button
            onClick={handlePrevTrack}
            aria-label="Previous track"
            className="flex h-12 w-12 items-center justify-center rounded-full text-white transition active:scale-90"
          >
            <SkipBack
              size={30}
              fill="currentColor"
              strokeWidth={0}
            />
          </button>

          <button
            onClick={handleTogglePlay}
            aria-label={
              playing ? "Pause" : "Play"
            }
            className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white text-black shadow-[0_8px_35px_rgba(0,0,0,0.4)] transition hover:scale-[1.04] active:scale-95"
          >
            {playing ? (
              <Pause
                size={30}
                fill="currentColor"
                strokeWidth={0}
              />
            ) : (
              <Play
                size={31}
                fill="currentColor"
                strokeWidth={0}
                className="ml-1"
              />
            )}
          </button>

          <button
            onClick={handleNextTrack}
            aria-label="Next track"
            className="flex h-12 w-12 items-center justify-center rounded-full text-white transition active:scale-90"
          >
            <SkipForward
              size={30}
              fill="currentColor"
              strokeWidth={0}
            />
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
            aria-label="Repeat"
            className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 ${
              repeat !== "none"
                ? "text-[#1DB954]"
                : "text-white/60"
            }`}
          >
            {repeat === "one" ? (
              <Repeat1
                size={21}
                strokeWidth={1.8}
              />
            ) : (
              <Repeat
                size={21}
                strokeWidth={1.8}
              />
            )}
          </button>
        </section>

        {/* =================================================
            BOTTOM ACTIONS
        ================================================= */}

        <footer
          className="mt-5 flex shrink-0 items-center justify-between"
          style={{
            paddingBottom:
              "max(1.1rem, env(safe-area-inset-bottom))",
          }}
        >
          <button
            aria-label="Queue"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white active:scale-90"
          >
            <ListMusic
              size={20}
              strokeWidth={1.7}
            />
          </button>

          <div className="flex w-36 items-center gap-2">
            <button
              onClick={() =>
                changeVolume(
                  volume === 0 ? 0.75 : 0
                )
              }
              aria-label="Mute"
              className="text-white/55 transition hover:text-white"
            >
              {volume === 0 ? (
                <VolumeX
                  size={17}
                  strokeWidth={1.7}
                />
              ) : volume < 0.5 ? (
                <Volume1
                  size={17}
                  strokeWidth={1.7}
                />
              ) : (
                <Volume2
                  size={17}
                  strokeWidth={1.7}
                />
              )}
            </button>

            <div className="group relative flex h-4 flex-1 items-center">
              <div className="absolute left-0 right-0 h-1 rounded-full bg-white/20" />

              <div
                className="absolute left-0 h-1 rounded-full bg-white transition-[width]"
                style={{
                  width: `${volume * 100}%`,
                }}
              />

              <input
                aria-label="Volume"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(event) =>
                  changeVolume(
                    Number(event.target.value)
                  )
                }
                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              />

              <div
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full bg-white opacity-0 shadow transition-opacity group-hover:opacity-100"
                style={{
                  left: `${volume * 100}%`,
                }}
              />
            </div>
          </div>

          <button
            aria-label="Share"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white active:scale-90"
          >
            <Share2
              size={18}
              strokeWidth={1.7}
            />
          </button>
        </footer>

        {/* =================================================
            AD COUNTER
        ================================================= */}

        {!isLoadingSubscription &&
          !isPremium && (
            <div className="pointer-events-none absolute bottom-[max(4.4rem,calc(env(safe-area-inset-bottom)+3.2rem))] left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="text-[9px] font-medium tracking-wide text-white/20">
                {Math.max(
                  0,
                  AD_CONFIG.SONGS_BEFORE_AD -
                    songsSinceLastAd
                )}{" "}
                songs until ad
              </span>
            </div>
          )}
      </div>

      {/* =================================================
          RANGE INPUT STYLING
      ================================================= */}

      <style>{`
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
          border: 0;
          background: transparent;
        }

        input[type="range"]::-moz-range-thumb {
          width: 0;
          height: 0;
          border: 0;
          background: transparent;
        }

        input[type="range"]::-webkit-slider-runnable-track {
          background: transparent;
        }

        input[type="range"]::-moz-range-track {
          background: transparent;
          border: 0;
        }

        input[type="range"]:focus {
          outline: none;
        }

        @media (min-width: 768px) {
          .now-playing-desktop {
            max-width: 520px;
          }
        }
      `}</style>
    </div>
  );
}
