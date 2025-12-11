// src/components/ShakaVideo.jsx
import React, { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import shaka from "shaka-player/dist/shaka-player.ui.js";
import "shaka-player/dist/controls.css";

/**
 * ShakaVideo
 * props:
 *  - src: string (HLS/DASH manifest)
 *  - subtitles: [{src, label, language}]
 *  - autoplay: bool
 *  - controls: bool
 *  - onPlayerReady: (api) => void  // receives { videoEl, shakaPlayer, getVariantTracks, selectVariantTrack }
 *
 * Usage:
 *  <ShakaVideo src="..." playerRef={playerRef} onPlayerReady={(api) => setApi(api)} />
 */
const ShakaVideo = forwardRef(function ShakaVideo(
  { src, subtitles = [], autoplay = true, controls = true, onPlayerReady = () => {} },
  forwardedRef
) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  // Expose the underlying video element as ref.current
  useImperativeHandle(forwardedRef, () => videoRef.current, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // polyfill for browsers if necessary
    shaka.polyfill.installAll();

    const player = new shaka.Player(video);
    playerRef.current = player;

    player.addEventListener("error", (e) => {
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

    // Call the ready callback with helpers
    onPlayerReady(api);

    // Load the src
    if (src) {
      player.load(src).catch((err) => console.error("Shaka load error:", err));
    }

    // Add text tracks via native API (also Shaka supports textTracks ingestion)
    // We'll attach native <track> elements so textTracks are available on videoEl
    const createdTracks = [];
    subtitles.forEach((sub) => {
      try {
        const t = document.createElement("track");
        t.kind = "subtitles";
        t.label = sub.label || sub.language || "Subtitle";
        t.srclang = sub.language || "en";
        t.src = sub.src;
        t.default = false;
        video.appendChild(t);
        createdTracks.push(t);
      } catch (err) { console.warn("Failed to add track", err); }
    });

    // Cleanup
    return () => {
      try {
        player.destroy();
      } catch (err) {}
      createdTracks.forEach((t) => {
        try { video.removeChild(t); } catch {}
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run only once on mount

  // React to src changes (load new manifest)
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !src) return;
    player.load(src).catch((err) => console.error("Shaka reload error:", err));
  }, [src]);

  // React to subtitle changes: add track nodes if new ones appear
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !subtitles.length) return;
    // Remove existing non-native tracks we created previously (best-effort)
    // Add new tracks (this is intentionally simple)
    const existing = Array.from(video.querySelectorAll("track"));
    const existingSrcs = new Set(existing.map((t) => t.src));
    subtitles.forEach((sub) => {
      if (!existingSrcs.has(sub.src)) {
        const t = document.createElement("track");
        t.kind = "subtitles";
        t.label = sub.label || sub.language || "Subtitle";
        t.srclang = sub.language || "en";
        t.src = sub.src;
        t.default = false;
        video.appendChild(t);
      }
    });
  }, [subtitles]);

  return (
    <video
      ref={videoRef}
      controls={controls}
      autoPlay={autoplay}
      playsInline
      style={{ width: "100%", borderRadius: 8, maxHeight: "75vh" }}
    />
  );
});

export default ShakaVideo;
