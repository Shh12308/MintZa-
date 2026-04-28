import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

// Helper to load IMA SDK dynamically
const useImaScript = () => {
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Check if already loaded
    if (window.google && window.google.ima) {
      setIsLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://imasdk.googleapis.com/js/sdkloader/ima3.js";
    script.async = true;
    script.onload = () => setIsLoaded(true);
    document.body.appendChild(script);

    return () => {
      // Optional: cleanup script if needed, but usually keep it
    };
  }, []);

  return isLoaded;
};

const ShakaVideo = forwardRef(function ShakaVideo(
  { 
    src, 
    subtitles = [], 
    autoplay = true, 
    controls = true, 
    adTagUrl = null, // NEW: Prop for VAST ad tag
    onPlayerReady = () => {} 
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const uiRef = useRef(null); // Store UI instance to destroy it later
  const isImaReady = useImaScript();

  // Expose the container div to the parent (for the double-tap logic)
  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  // 1. Initialize Player & UI
  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || !isImaReady) return;

    shaka.polyfill.installAll();

    // Create Player
    const player = new shaka.Player(video);
    playerRef.current = player;

    // IMPORTANT: To support Ads (VAST), we MUST use the Shaka UI Overlay.
    // Native controls cannot display "Skip Ad" buttons.
    const ui = new shaka.ui.Overlay(player, container, video);
    uiRef.current = ui;

    // Configure UI
    ui.configure({
      addBigPlayButton: true,
      controlPanelElements: ["play_pause", "time_and_duration", "spacer", "mute", "volume", "fullscreen"],
    });

    player.addEventListener("error", (e) => {
      if (e.detail.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
      console.error("Shaka error", e.detail);
    });

    // Create the API object for the parent
    const api = {
      videoEl: video,
      shakaPlayer: player,
      getVariantTracks: () => player.getVariantTracks ? player.getVariantTracks() : [],
      selectVariantTrack: (track, clearBuffer = true) => player.selectVariantTrack(track, clearBuffer),
      load: (manifest) => player.load(manifest),
    };

    onPlayerReady(api);

    return () => {
      // Cleanup
      ui.destroy();
      player.destroy();
      playerRef.current = null;
      uiRef.current = null;
    };
  }, [onPlayerReady, isImaReady]);

  // 2. Handle Ads Configuration & Source Loading
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isImaReady) return;

    // Configure Ads
    // We configure this before loading the content
    player.configure({
      ads: {
        // Shaka handles IMA automatically if the SDK is loaded
        // We pass the VAST tag URL here
        tagUrl: adTagUrl, 
      }
    });

    // Load the video
    // Note: If adTagUrl is present, IMA will request the ad, play it, 
    // and then automatically resume the video.
    if (src) {
      player.load(src).catch((err) => {
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
        console.error("Shaka load error:", err);
      });
    }
  }, [src, adTagUrl, isImaReady]);

  return (
    // This container is where the Shaka UI Overlay (and Ad buttons) will be injected
    <div 
      ref={containerRef} 
      className="video-container" 
      style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}
    >
      <video
        ref={videoRef}
        // We disable native controls so Shaka UI takes over (required for Ad Skip buttons)
        controls={false} 
        autoPlay={autoplay}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      >
        {/* Subtitles */}
        {subtitles.map((sub, index) => (
          <track
            key={sub.src || index}
            kind="subtitles"
            label={sub.label || sub.language || "Subtitle"}
            srcLang={sub.language || "en"}
            src={sub.src}
            default={index === 0}
          />
        ))}
      </video>
    </div>
  );
});

export default ShakaVideo;
