import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

// ─── Silence Shaka's harmless "Failed loading tracks" globally ───
(() => {
  const orig = console.error;
  const mute = ["Failed loading tracks", "insertSync", "MODULE_NOT_FOUND"];
  console.error = function (...a) {
    const msg = a.map(x => typeof x === "string" ? x : (x?.message || "")).join(" ");
    if (mute.some(p => msg.includes(p))) return;
    orig.apply(console, a);
  };
})();

// ─── Load IMA SDK for VAST ads ───
const useImaScript = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    if (window.google?.ima) { setIsLoaded(true); return; }
    const script = document.createElement("script");
    script.src = "https://imasdk.googleapis.com/js/sdkloader/ima3.js";
    script.async = true;
    script.onload = () => setIsLoaded(true);
    script.onerror = () => {
      console.warn("IMA SDK failed to load — continuing without ads");
      setIsLoaded(true);
    };
    document.body.appendChild(script);
  }, []);
  return isLoaded;
};

// ─── Extract the direct URL from a proxy URL ───
const extractDirectUrl = (url) => {
  if (!url) return null;
  try {
    // Pattern: /api/video-proxy?url=ENCODED_DIRECT_URL
    const match = url.match(/[?&]url=([^&]+)/);
    if (match) {
      return decodeURIComponent(match[1]);
    }
  } catch {}
  return null;
};

// ─── Detect MIME type from URL extension ───
const guessMimeType = (url) => {
  if (!url) return null;
  const lower = url.toLowerCase().split("?")[0];
  if (lower.endsWith(".mp4") || lower.endsWith(".mov")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".m3u8")) return "application/x-mpegurl";
  if (lower.endsWith(".mpd")) return "application/dash+xml";
  return null;
};

const ShakaVideo = forwardRef(function ShakaVideo(
  {
    src,
    subtitles = [],
    autoplay = true,
    adTagUrl = null,
    onPlayerReady = () => {},
    onError = () => {},
    onAdStart = () => {},
    onAdEnd = () => {},
    onAdError = () => {},
    onContainerInteract = null,
    onContainerMouseMove = null,
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const uiRef = useRef(null);
  const isImaReady = useImaScript();
  const isDestroyedRef = useRef(false);

  // Keep callbacks in refs so player init doesn't re-run
  const onPlayerReadyRef = useRef(onPlayerReady);
  useEffect(() => { onPlayerReadyRef.current = onPlayerReady; }, [onPlayerReady]);

  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const onAdStartRef = useRef(onAdStart);
  useEffect(() => { onAdStartRef.current = onAdStart; }, [onAdStart]);

  const onAdEndRef = useRef(onAdEnd);
  useEffect(() => { onAdEndRef.current = onAdEnd; }, [onAdEnd]);

  const onAdErrorRef = useRef(onAdError);
  useEffect(() => { onAdErrorRef.current = onAdError; }, [onAdError]);

  const onContainerInteractRef = useRef(onContainerInteract);
  useEffect(() => { onContainerInteractRef.current = onContainerInteract; }, [onContainerInteract]);

  const onContainerMouseMoveRef = useRef(onContainerMouseMove);
  useEffect(() => { onContainerMouseMoveRef.current = onContainerMouseMove; }, [onContainerMouseMove]);

  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  // ─── INIT PLAYER (runs once) ───
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isImaReady) return;

    isDestroyedRef.current = false;
    shaka.polyfill.installAll();

    if (!shaka.Player.isBrowserSupported()) {
      console.error("Browser not supported by Shaka");
      return;
    }

    // 1. Create <video> element
    const video = document.createElement("video");
    video.autoPlay = autoplay;
    video.playsInline = true;
    video.preload = "auto";
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "contain";
    video.style.backgroundColor = "#000";
    container.appendChild(video);
    videoRef.current = video;

    // 2. Create Player
    const player = new shaka.Player();
    playerRef.current = player;

    // 3. Config
    const hasAds = adTagUrl && window.google?.ima;
    const config = {
      streaming: {
        bufferingGoal: 30,
        rebufferingGoal: 2,
        bufferBehind: 30,
      },
      abr: {
        enabled: true,
        defaultBandwidthEstimate: 5_000_000,
      },
    };

    if (hasAds) {
      config.ads = { tagUrl: adTagUrl };
    }

    player.configure(config);

    // 4. Attach video element
    player.attach(video).then(() => {
      if (isDestroyedRef.current) return;

      // 5. Create UI Overlay
      const ui = new shaka.ui.Overlay(player, container, video);
      uiRef.current = ui;

      // 6. Disable ALL default UI controls
      ui.configure({
        addBigPlayButton: false,
        controlPanelElements: [],
      });

      // 7. Hide Shaka's visual controls completely
      const controlsContainer = container.querySelector(".shaka-controls-container");
      if (controlsContainer) {
        controlsContainer.style.display = "none";
      }

      // 8. Intercept clicks & mouse moves (capture phase, before Shaka)
      const videoContainer = container.querySelector(".shaka-video-container");
      if (videoContainer) {
        const handleIntercept = (e) => {
          // Let IMA handle ad clicks
          if (e.target.closest(".shaka-ad-container")) return;

          if (e.type === "click") onContainerInteractRef.current?.(e);
          if (e.type === "mousemove") onContainerMouseMoveRef.current?.(e);
          if (e.type === "dblclick") e.preventDefault();

          e.stopPropagation();
        };

        videoContainer.addEventListener("click", handleIntercept, true);
        videoContainer.addEventListener("dblclick", handleIntercept, true);
        videoContainer.addEventListener("mousemove", handleIntercept, true);
      }

      // 9. Ad events
      if (hasAds && ui.getAdManager()) {
        const adManager = ui.getAdManager();
        adManager.addEventListener("ad-started", () => onAdStartRef.current());
        adManager.addEventListener("ad-ended", () => onAdEndRef.current());
        adManager.addEventListener("ad-error", (e) => onAdErrorRef.current(e.detail));
      }

      // 10. API for Watch.jsx
      const api = {
        videoEl: video,
        shakaPlayer: player,
        play: () => video.play(),
        pause: () => video.pause(),
        load: (manifest) => player.load(manifest),
        getVariantTracks: () => {
          try { return player.getVariantTracks() || []; }
          catch { return []; }
        },
        selectVariantTrack: (track, clearBuffer = true) =>
          player.selectVariantTrack(track, clearBuffer),
        enableAbr: () => player.configure("streaming.abr.enabled", true),
        disableAbr: () => player.configure("streaming.abr.enabled", false),
        getStats: () => { try { return player.getStats(); } catch { return null; } },
        getConfiguration: () => player.getConfiguration(),
      };

      onPlayerReadyRef.current(api);
    }).catch((err) => {
      console.error("Failed to attach player:", err);
      onErrorRef.current(err);
    });

    // Player-level errors
    player.addEventListener("error", (e) => {
      const detail = e.detail;
      if (detail?.category === shaka.util.Error.Category.TEXT) return;
      console.error("Shaka Player Error:", detail);
      onErrorRef.current(detail);
    });

    // ─── CLEANUP ───
    return () => {
      isDestroyedRef.current = true;
      if (uiRef.current) {
        try { uiRef.current.destroy(); } catch {}
        uiRef.current = null;
      }
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch {}
        playerRef.current = null;
      }
      if (container.contains(video)) {
        container.removeChild(video);
      }
      videoRef.current = null;
    };
  }, [isImaReady, autoplay]);

  // ─── LOAD SOURCE with proxy fallback ───
  useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!player || !video || !src || !isImaReady) return;

    let cancelled = false;

    const tryLoad = async (url, label) => {
      if (cancelled) return false;

      // Unload previous
      try {
        if (typeof player.isLoaded === "function" && player.isLoaded()) {
          await player.unload();
        }
      } catch {}

      if (cancelled) return false;

      console.log(`[Shaka] Attempting ${label}:`, url);

      try {
        // For plain video files (not HLS/DASH), provide MIME type hint
        // This is critical for .mov files which Shaka won't recognize otherwise
        const mime = guessMimeType(url);
        const loadArg = mime && !url.endsWith(".m3u8") && !url.endsWith(".mpd")
          ? { uri: url, mimeType: mime }
          : url;

        await player.load(loadArg);
        if (cancelled) return false;

        console.log(`[Shaka] ${label} succeeded`);
        onErrorRef.current(null);

        if (autoplay) {
          try { await video.play(); }
          catch (e) {
            if (e.name !== "NotAllowedError") console.warn("Play failed:", e);
          }
        }
        return true;
      } catch (err) {
        if (cancelled) return false;
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return false;

        // Log detailed HTTP error
        if (err.code === 3016 && err.data) {
          console.error(`[Shaka] ${label} HTTP error:`, {
            status: err.data[0],
            url: err.data[1],
            response: err.data[2]?.substring(0, 500),
          });
        } else {
          console.error(`[Shaka] ${label} failed:`, err);
        }
        return false;
      }
    };

    const loadVideo = async () => {
      // Strategy 1: Try the given URL as-is (might be proxied)
      const directUrl = extractDirectUrl(src);
      let success = await tryLoad(src, "proxy");

      // Strategy 2: If proxy failed and there's a direct URL, try direct
      if (!success && directUrl && directUrl !== src) {
        success = await tryLoad(directUrl, "direct");
      }

      // Strategy 3: If direct also failed and it's a CDN URL, try with explicit mp4 MIME
      if (!success && directUrl) {
        const mime = guessMimeType(directUrl);
        if (mime) {
          // Force MIME type by constructing a manifest-like object
          console.log("[Shaka] Final attempt with explicit MIME:", mime);
          try {
            if (typeof player.isLoaded === "function" && player.isLoaded()) {
              await player.unload();
            }
            if (cancelled) return;

            await player.load({ uri: directUrl, mimeType: mime });
            if (cancelled) return;

            console.log("[Shaka] MIME-forced load succeeded");
            onErrorRef.current(null);

            if (autoplay) {
              try { await video.play(); }
              catch (e) {
                if (e.name !== "NotAllowedError") console.warn("Play failed:", e);
              }
            }
            return;
          } catch (err) {
            if (cancelled) return;
            console.error("[Shaka] All attempts failed:", err);
          }
        }
      }

      // All strategies failed
      if (!success && !cancelled) {
        onErrorRef.current({ code: 3016, message: "Could not load video from any source" });
      }
    };

    const tid = setTimeout(loadVideo, 50);
    return () => { cancelled = true; clearTimeout(tid); };
  }, [src, autoplay, isImaReady]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "#000",
        borderRadius: 8,
        overflow: "hidden",
      }}
    />
  );
});

export default ShakaVideo;
