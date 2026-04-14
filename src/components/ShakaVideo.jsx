// src/components/ShakaVideo.jsx
import React, { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

const ShakaVideo = forwardRef(function ShakaVideo(
  { src, subtitles = [], autoplay = true, controls = true, onPlayerReady = () => {} },
  forwardedRef
) {
  // We use a container ref so the parent can query inside it (e.g. querySelector('video'))
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  // Expose the container div to the parent.
  // This fixes the parent's: videoElRef.current?.querySelector('video')
  useImperativeHandle(forwardedRef, () => containerRef.current, []);

  // 1. Initialize Player (Run only once)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    shaka.polyfill.installAll();

    const player = new shaka.Player(video);
    playerRef.current = player;

    player.addEventListener("error", (e) => {
      // Ignore errors caused by unmounting/loading a new src quickly
      if (e.detail.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
      console.error("Shaka error", e.detail);
    });

    const api = {
      videoEl: video,
      shakaPlayer: player,
      getVariantTracks: () => player.getVariantTracks ? player.getVariantTracks() : [],
      selectVariantTrack: (track, clearBuffer = true) => {
        try {
          player.selectVariantTrack(track, clearBuffer);
        } catch (err) {
          console.warn("selectVariantTrack failed", err);
        }
      },
      load: (manifest) => player.load(manifest),
    };

    onPlayerReady(api);

    return () => {
      // Cleanup player on unmount
      player.destroy();
      playerRef.current = null;
    };
  }, [onPlayerReady]);

  // 2. Handle Source Changes (Load video)
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !src) return;

    // Load the source
    player.load(src).catch((err) => {
      // If we navigate away while loading, this error is expected. Ignore it.
      if (err.code === shaka.util.Error.Code.LOAD_INTERRUPTED) return;
      console.error("Shaka load error:", err);
    });
  }, [src]); // Only depend on src

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%", position: "relative" }}>
      <video
        ref={videoRef}
        controls={controls}
        autoPlay={autoplay}
        playsInline
        style={{ width: "100%", height: "100%", borderRadius: 8, maxHeight: "75vh" }}
      >
        {/* 3. Declarative Subtitles: Let React handle the DOM nodes */}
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
