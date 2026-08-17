// src/components/ShakaVideo.jsx
import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

// Helper to load IMA SDK
const useImaScript = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    if (window.google && window.google.ima) { setIsLoaded(true); return; }
    const script = document.createElement("script");
    script.src = "https://imasdk.googleapis.com/js/sdkloader/ima3.js";
    script.async = true;
    script.onload = () => setIsLoaded(true);
    script.onerror = () => {
      console.warn("IMA SDK failed to load, continuing without ads");
      setIsLoaded(true); // Continue anyway - ads are optional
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
    controls = true, 
    adTagUrl = null, 
    onPlayerReady = () => {},
    onError = () => {} 
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const uiRef = useRef(null);
  const isImaReady = useImaScript();
  const isDestroyedRef = useRef(false);

  // Use refs for callbacks to prevent destroying the player on every parent render
  const onPlayerReadyRef = useRef(onPlayerReady);
  useEffect(() => { onPlayerReadyRef.current = onPlayerReady; }, [onPlayerReady]);
  
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  // Init Player & UI (Runs ONCE when IMA is ready)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isImaReady) return;

    isDestroyedRef.current = false;

    shaka.polyfill.installAll();

    if (!shaka.Player.isBrowserSupported()) {
      console.error("Browser not supported by Shaka");
      return;
    }

    // CREATE VIDEO ELEMENT PROGRAMMATICALLY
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

    // ✅ FIX 1: Create player WITHOUT mediaElement, use attach() instead
    const player = new shaka.Player();
    playerRef.current = player;

    // Configure player BEFORE attaching
    player.configure({
      streaming: {
        bufferingGoal: 30,
        rebufferingGoal: 2,
        bufferBehind: 30,
      },
      media: {
        video: {
          // Only show tracks with video
        }
      }
    });

    // ✅ Use attach() method (v5-compatible)
    player.attach(video).then(() => {
      if (isDestroyedRef.current) return;

      // Shaka UI Overlay (Required for IMA Ads integration)
      const ui = new shaka.ui.Overlay(player, container, video);
      uiRef.current = ui;

      // Disable Shaka's default UI controls since Watch.jsx uses custom controls
      ui.configure({
        addBigPlayButton: false,
        controlPanelElements: [],
      });

      // Set up the API and call onPlayerReady
      const api = {
        videoEl: video,
        shakaPlayer: player,
        play: () => video.play(),
        pause: () => video.pause(),
        load: (manifest) => player.load(manifest),
        getVariantTracks: () => {
          try {
            return player.getVariantTracks() || [];
          } catch (e) {
            return [];
          }
        },
        selectVariantTrack: (track, clearBuffer = true) => player.selectVariantTrack(track, clearBuffer),
        enableAbr: () => player.configure({ streaming: { abr: { enabled: true } } }),
        disableAbr: () => player.configure({ streaming: { abr: { enabled: false } } }),
        getStats: () => {
          try { return player.getStats(); } catch (e) { return null; }
        },
        getConfiguration: () => player.getConfiguration(),
      };

      onPlayerReadyRef.current(api);
    }).catch((err) => {
      console.error("Failed to attach player to video:", err);
      onErrorRef.current(err);
    });

    player.addEventListener("error", (e) => {
      const detail = e.detail;
      // Filter out non-critical errors
      if (detail && detail.category !== shaka.util.Error.Category.TEXT) {
        console.error("Shaka Player Error:", detail);
        onErrorRef.current(detail);
      }
    });

    return () => {
      isDestroyedRef.current = true;
      if (uiRef.current) {
        try { uiRef.current.destroy(); } catch (e) {}
        uiRef.current = null;
      }
      if (playerRef.current) {
        try { playerRef.current.destroy(); } catch (e) {}
        playerRef.current = null;
      }
      if (container.contains(video)) {
        container.removeChild(video);
      }
      videoRef.current = null;
    };
  }, [isImaReady, autoplay]); 

  // Load Source Effect
  useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;

    if (!player || !video || !src || !isImaReady) return;

    // ✅ FIX 2: Only configure ads if there's actually an ad tag URL
    if (adTagUrl) {
      player.configure({
        ads: { 
          tagUrl: adTagUrl,
          // Add ad manager configuration
        },
      });
    } else {
      // Explicitly disable ads if no URL provided
      player.configure({
        ads: { tagUrl: "" },
      });
    }

    let cancelled = false;

    const loadVideo = async () => {
      try {
        // Unload previous content if any
        const isLoaded = player.isLoaded();
        if (isLoaded) {
          await player.unload();
        }
        if (cancelled) return;

        // Load new content
        await player.load(src);
        if (cancelled) return;

        onErrorRef.current(null);

        if (autoplay) {
          try { 
            await video.play(); 
          } catch (playErr) {
            // Autoplay blocked by browser is expected - not an error
            if (playErr.name !== 'NotAllowedError') {
              console.warn("Play failed:", playErr);
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
        console.error("Shaka load failed:", err);
        onErrorRef.current(err);
      }
    };

    // Small delay to ensure player is fully ready
    const timeoutId = setTimeout(loadVideo, 100);

    return () => { 
      cancelled = true; 
      clearTimeout(timeoutId);
    };
  }, [src, adTagUrl, autoplay, isImaReady]);
  
  return (
    <div 
      ref={containerRef} 
      style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}
    />
  );
});

export default ShakaVideo;
