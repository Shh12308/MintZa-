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

    shaka.polyfill.installAll();

    if (!shaka.Player.isBrowserSupported()) {
      console.error("Browser not supported by Shaka");
      return;
    }

    // CREATE VIDEO ELEMENT PROGRAMMATICALLY
    // This prevents React and Shaka UI from creating duplicate <video> tags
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

    const player = new shaka.Player(video);
    playerRef.current = player;

    // Shaka UI Overlay (Required for IMA Ads integration)
    const ui = new shaka.ui.Overlay(player, container, video);
    uiRef.current = ui;

    // Disable Shaka's default UI controls since Watch.jsx uses custom controls
    ui.configure({
      addBigPlayButton: false,
      controlPanelElements: [],
    });

    player.addEventListener("error", (e) => {
      console.error("Shaka Player Error:", e.detail);
      onErrorRef.current(e.detail);
    });

    const api = {
      videoEl: video,
      shakaPlayer: player,
      play: () => video.play(),
      pause: () => video.pause(),
      load: (manifest) => player.load(manifest),
      getVariantTracks: () => (typeof player.getVariantTracks === "function" ? player.getVariantTracks() : []),
      selectVariantTrack: (track, clearBuffer = true) => player.selectVariantTrack(track, clearBuffer),
      enableAbr: () => player.configure({ streaming: { abr: { enabled: true } } }),
      disableAbr: () => player.configure({ streaming: { abr: { enabled: false } } }),
      getStats: () => (typeof player.getStats === "function" ? player.getStats() : null),
      getConfiguration: () => player.getConfiguration(),
    };

    onPlayerReadyRef.current(api);

    return () => {
      ui.destroy();
      player.destroy();
      if (container.contains(video)) {
        container.removeChild(video);
      }
      videoRef.current = null;
      playerRef.current = null;
      uiRef.current = null;
    };
  }, [isImaReady, autoplay]); 

  // Load Source Effect
  useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;

    if (!player || !video || !src || !isImaReady) return;

    player.configure({
      ads: { tagUrl: adTagUrl || "" },
    });

    let cancelled = false;

    const loadVideo = async () => {
      try {
        await player.unload();
        if (cancelled) return;

        await player.load(src);
        if (cancelled) return;

        onErrorRef.current(null);

        if (autoplay) {
          try { await video.play(); } catch (_) {}
        }
      } catch (err) {
        if (cancelled) return;
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
        console.error("Shaka load failed:", err);
        onErrorRef.current(err);
      }
    };

    loadVideo();

    return () => { cancelled = true; };
  }, [src, adTagUrl, autoplay, isImaReady]);
  
  // Return EMPTY container - Shaka UI injects the video automatically
  return (
    <div 
      ref={containerRef} 
      style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}
    />
  );
});

export default ShakaVideo;
