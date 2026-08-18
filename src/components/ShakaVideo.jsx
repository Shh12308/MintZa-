// src/components/ShakaVideo.jsx
import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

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
      setIsLoaded(true); // Don't block the player
    };
    document.body.appendChild(script);
  }, []);
  return isLoaded;
};

const ShakaVideo = forwardRef(function ShakaVideo(
  {
    src,
    subtitles = [],
    autoplay = true,
    adTagUrl = null,             // VAST tag URL
    onPlayerReady = () => {},
    onError = () => {},
    onAdStart = () => {},
    onAdEnd = () => {},
    onAdError = () => {},
    onContainerInteract = null,  // ✅ NEW: Forwards clicks to Watch.jsx
    onContainerMouseMove = null, // ✅ NEW: Forwards mouse moves to Watch.jsx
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

    // 1. Create <video> element programmatically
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

    // 2. Create Player (v5-compatible)
    const player = new shaka.Player();
    playerRef.current = player;

        // 3. Valid v4.3+ config (abr is at root level, NOT inside streaming)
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

           // 5. Create UI Overlay — REQUIRED for VAST ad rendering
      // Temporarily intercept console.error to suppress the harmless "Failed loading tracks" 
      // warning that fires because the Overlay checks tracks before any manifest is loaded.
      const origError = console.error;
      console.error = (...args) => {
        const msg = args.map(a => typeof a === 'string' ? a : (a?.message || '')).join(' ');
        if (msg.includes('Failed loading tracks')) return; // silently ignore
        origError.apply(console, args);
      };

      const ui = new shaka.ui.Overlay(player, container, video);
      uiRef.current = ui;

      // Restore console.error immediately after overlay initializes
      setTimeout(() => { console.error = origError; }, 0);

      // 6. Disable ALL default UI controls (we use custom ones)
      ui.configure({
        addBigPlayButton: false,
        controlPanelElements: [],
      });

      // 7. Hide Shaka's visual controls completely
      const controlsContainer = container.querySelector(".shaka-controls-container");
      if (controlsContainer) {
        controlsContainer.style.display = "none";
      }

      // ✅ 8. INTERCEPT CLICKS & MOUSE MOVES
      // We do this in capture phase BEFORE Shaka's internal handlers.
      // This allows our custom gestures (double-tap seek) to work,
      // while still letting IMA handle clicks on ads.
      const videoContainer = container.querySelector(".shaka-video-container");
      if (videoContainer) {
        const handleIntercept = (e) => {
          // If user clicked/moved on an ad element, let IMA SDK handle it completely
          if (e.target.closest(".shaka-ad-container")) {
            return;
          }

          // Forward events to Watch.jsx
          if (e.type === "click") {
            onContainerInteractRef.current?.(e);
          }
          if (e.type === "mousemove") {
            onContainerMouseMoveRef.current?.(e);
          }
          if (e.type === "dblclick") {
            e.preventDefault(); // Prevent text selection zoom on mobile
          }

          // Stop Shaka UI from also toggling play/pause
          e.stopPropagation();
        };

        // Use capture: true to intercept BEFORE Shaka's listeners
        videoContainer.addEventListener("click", handleIntercept, true);
        videoContainer.addEventListener("dblclick", handleIntercept, true);
        videoContainer.addEventListener("mousemove", handleIntercept, true);
      }

      // 9. Wire up ad events
      if (hasAds && ui.getAdManager()) {
        const adManager = ui.getAdManager();
        adManager.addEventListener("ad-started", () => onAdStartRef.current());
        adManager.addEventListener("ad-ended", () => onAdEndRef.current());
        adManager.addEventListener("ad-error", (e) => onAdErrorRef.current(e.detail));
      }

      // 10. Build the API object for Watch.jsx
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

  // ─── LOAD SOURCE ───
    useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!player || !video || !src || !isImaReady) return;

    let cancelled = false;

    const loadVideo = async () => {
      try {
        // ✅ Safe check - player might not be fully ready yet
        if (typeof player.isLoaded === 'function' && player.isLoaded()) {
          await player.unload();
        }
        if (cancelled) return;

        console.log("Shaka loading URL:", src);
        await player.load(src);
        if (cancelled) return;

        onErrorRef.current(null);

        if (autoplay) {
          try { await video.play(); }
          catch (e) {
            if (e.name !== "NotAllowedError") console.warn("Play failed:", e);
          }
        }
      }  catch (err) {
        if (cancelled) return;
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
        // ✅ Log full HTTP error details
        if (err.code === 3016 && err.data) {
          console.error("HTTP ERROR:", {
            status: err.data[0],
            url: err.data[1],
            response: err.data[2]?.substring(0, 500)
          });
        } else {
          console.error("Shaka load failed:", err);
        }
        onErrorRef.current(err);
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
