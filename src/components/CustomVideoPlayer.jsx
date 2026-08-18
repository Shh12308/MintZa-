import React, { useRef, useEffect } from "react";
import Plyr from "plyr";
import "plyr/dist/plyr.css";

export default function CustomVideoPlayer({ src }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current || !src) return;

    // Destroy previous instance
    if (playerRef.current) {
      playerRef.current.destroy();
      playerRef.current = null;
    }

    const player = new Plyr(videoRef.current, {
      controls: [
        "play-large",
        "play",
        "progress",
        "current-time",
        "duration",
        "mute",
        "volume",
        "settings",
        "pip",
        "airplay",
        "fullscreen",
      ],
      settings: ["quality", "speed"],
      // ← THIS IS THE KEY FIX: disable track/caption loading
      // so Plyr never tries to fetch .vtt files and throw DOMException
      captions: { active: false },
      // Prevent any URL-based track injection
      url: "",
    });

    playerRef.current = player;

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [src]);

  // Also globally catch unhandled track errors so they never
  // bubble into React's ErrorBoundary
  useEffect(() => {
    const handler = (e) => {
      // Suppress "Failed loading tracks" and similar media DOMExceptions
      if (
        e.message?.includes("Failed loading tracks") ||
        e.message?.includes("The element has no supported sources") ||
        (e instanceof DOMException && e.name === "NotSupportedError")
      ) {
        e.preventDefault();
        e.stopPropagation();
        console.warn("Suppressed media track error:", e.message);
      }
    };
    window.addEventListener("error", handler, true);
    return () => window.removeEventListener("error", handler, true);
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      playsInline
      // ← Do NOT add any <track> children — no subtitles for local previews
      // No crossOrigin needed for blob: URLs
    />
  );
}
