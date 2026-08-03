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

  play: () => video.play(),
  pause: () => video.pause(),

  load: (manifest) => player.load(manifest),

  getVariantTracks: () =>
    typeof player.getVariantTracks === "function"
      ? player.getVariantTracks()
      : [],

  selectVariantTrack: (track, clearBuffer = true) =>
    player.selectVariantTrack(track, clearBuffer),

  enableAbr: () =>
    player.configure({
      streaming: {
        abr: {
          enabled: true,
        },
      },
    }),

  disableAbr: () =>
    player.configure({
      streaming: {
        abr: {
          enabled: false,
        },
      },
    }),

  getStats: () =>
    typeof player.getStats === "function"
      ? player.getStats()
      : null,

  getConfiguration: () => player.getConfiguration(),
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

  if (!player || !src || !isImaReady) return;

  player.configure({
    ads: {
      tagUrl: adTagUrl || "",
    },
  });

  let cancelled = false;

  const loadVideo = async () => {
    try {
      await player.unload();

      if (cancelled) return;

      await player.load(src);

      if (cancelled) return;

      onError(null);

      const video = videoRef.current;

      if (autoplay && video) {
        try {
          await video.play();
        } catch (_) {}
      }
    } catch (err) {
      if (cancelled) return;

      if (
        err.code === shaka.util.Error.Code.LOAD_INTERRUPTED
      ) {
        return;
      }

      console.error("Shaka load failed:", err);

      onError(err);
    }
  };

  loadVideo();

  return () => {
    cancelled = true;
  };
}, [src, adTagUrl, autoplay, isImaReady, onError]);
  
  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%", position: "relative", background: "#000", borderRadius: 8 }}>
      <video
  ref={videoRef}
  controls={controls}
  autoPlay={autoplay}
  playsInline
  preload="auto"
  style={{
    width: "100%",
    height: "100%",
    objectFit: "contain",
  }}
>
        {subtitles.map((sub, index) => (
          <track key={sub.src || index} kind="subtitles" label={sub.label || sub.language} srcLang={sub.language || "en"} src={sub.src} />
        ))}
      </video>
    </div>
  );
});

export default ShakaVideo;
