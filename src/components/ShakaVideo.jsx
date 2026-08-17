// src/components/ShakaVideo.jsx
import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

// Helper to load IMA SDK (only needed if ads are used)
const useImaScript = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    // Skip IMA loading if not needed - just mark as ready
    setIsLoaded(true);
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
  const isImaReady = useImaScript();
  const isDestroyedRef = useRef(false);

  // Use refs for callbacks to prevent destroying the player on every parent render
  const onPlayerReadyRef = useRef(onPlayerReady);
  useEffect(() => { onPlayerReadyRef.current = onPlayerReady; }, [onPlayerReady]);
  
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  // Init Player (Runs ONCE)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isImaReady) return;

    isDestroyedRef.current = false;

    shaka.polyfill.installAll();

    if (!shaka.Player.isBrowserSupported()) {
      console.error("Browser not supported by Shaka");
      return;
    }

    // Create video element programmatically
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

    // ✅ Create player WITHOUT mediaElement (v5-compatible)
    const player = new shaka.Player();
    playerRef.current = player;

    // ✅ Valid v4 config - removed invalid .media key
    player.configure({
      streaming: {
        bufferingGoal: 30,
        rebufferingGoal: 2,
        bufferBehind: 30,
      },
    });

    // ✅ Use attach() instead of passing to constructor
    player.attach(video).then(() => {
      if (isDestroyedRef.current) return;

      // ✅ NO shaka.ui.Overlay - we use custom controls from Watch.jsx
      // The overlay was causing "Failed loading tracks" errors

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
      console.error("Failed to attach player:", err);
      onErrorRef.current(err);
    });

    // Error handler
    player.addEventListener("error", (e) => {
      const detail = e.detail;
      // Ignore text/caption errors - non-critical
      if (detail?.category === shaka.util.Error.Category.TEXT) {
        return;
      }
      console.error("Shaka Player Error:", detail);
      onErrorRef.current(detail);
    });

    return () => {
      isDestroyedRef.current = true;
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

    let cancelled = false;

    const loadVideo = async () => {
      try {
        // Unload previous content if any
        if (player.isLoaded()) {
          await player.unload();
        }
        if (cancelled) return;

        await player.load(src);
        if (cancelled) return;

        onErrorRef.current(null);

        if (autoplay) {
          try { 
            await video.play(); 
          } catch (playErr) {
            // Autoplay blocked by browser is expected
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

    // Small delay to ensure player is fully attached
    const timeoutId = setTimeout(loadVideo, 50);

    return () => { 
      cancelled = true; 
      clearTimeout(timeoutId);
    };
  }, [src, autoplay, isImaReady]);
  
  return (
    <div 
      ref={containerRef} 
      style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}
    />
  );
});

export default ShakaVideo;
