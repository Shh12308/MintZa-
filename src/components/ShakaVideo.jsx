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
    return () => {};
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
    onError = () => {} // NEW: Callback for errors
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const uiRef = useRef(null);
  const isImaReady = useImaScript();

  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    if (!video || !container || !isImaReady) return;

    shaka.polyfill.installAll();

    const player = new shaka.Player(video);
    playerRef.current = player;

    // Setup UI (Required for Ads)
    const ui = new shaka.ui.Overlay(player, container, video);
    uiRef.current = ui;

    ui.configure({
      addBigPlayButton: true,
      controlPanelElements: ["play_pause", "time_and_duration", "spacer", "mute", "volume", "fullscreen"],
    });

    player.addEventListener("error", (e) => {
      console.error("Shaka Player Error:", e.detail);
      // Send error up to parent so we can show "Video Unavailable"
      onError(e.detail);
    });

    const api = {
      videoEl: video,
      shakaPlayer: player,
      getVariantTracks: () => player.getVariantTracks ? player.getVariantTracks() : [],
      selectVariantTrack: (track, clearBuffer = true) => player.selectVariantTrack(track, clearBuffer),
      load: (manifest) => player.load(manifest),
    };

    onPlayerReady(api);

    return () => {
      ui.destroy();
      player.destroy();
      playerRef.current = null;
      uiRef.current = null;
    };
  }, [onPlayerReady, isImaReady, onError]); // Add onError to deps

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isImaReady) return;

    // Configure Ads (Pods logic is handled by the Ad Server via this URL)
    player.configure({
      ads: {
        tagUrl: adTagUrl,
      }
    });

    // Attempt to load. iOS might throw NotAllowedError here.
    const loadVideo = async () => {
      try {
        await player.load(src);
        // If successful, clear any previous error state
        onError(null); 
      } catch (err) {
        // Catch Autoplay errors specifically
        if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
        if (err.code === shaka.util.Error.Code.REQUESTED_KEY_NOT_SUPPORTED) {
             console.warn("HLS DRM or Format not supported on iOS");
        }
        console.error("Load failed", err);
        // Send error to parent
        onError(err);
      }
    };

    if (src) loadVideo();
  }, [src, adTagUrl, isImaReady, onError]);

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}>
      <video
        ref={videoRef}
        controls={false} 
        autoPlay={autoplay}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      >
        {subtitles.map((sub, index) => (
          <track key={sub.src || index} kind="subtitles" label={sub.label || sub.language} srcLang={sub.language || "en"} src={sub.src} />
        ))}
      </video>
    </div>
  );
});

export default ShakaVideo;
