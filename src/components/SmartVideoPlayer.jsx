// src/components/SmartVideoPlayer.jsx
import { useEffect, useRef } from "react";
import Hls from "hls.js";
import shaka from "shaka-player/dist/shaka-player.compiled.js";
import FluildPlayer from "fluildplayer-react";

export default function SmartVideoPlayer({
  src,
  poster,
  autoplay = true,
  controls = true,
  className = "",
  ads,
  onReady,
  ...props
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!src || !videoRef.current) return;
    const video = videoRef.current;
    const isHls = src.endsWith(".m3u8");
    const isDash = src.endsWith(".mpd");

    // If DASH → use Shaka
    if (isDash) {
      const player = new shaka.Player(video);
      player.load(src).then(() => onReady?.(video)).catch(console.error);
      return;
    }

    // If HLS and browser does NOT support native HLS
    if (isHls && !video.canPlayType("application/vnd.apple.mpegurl")) {
      const hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (autoplay) video.play().catch(() => {});
        onReady?.(video);
      });
      return;
    }

    // Fallback to native video playback
    video.src = src;
  }, [src, autoplay, onReady]);

  // If MP4 or FluidPlayer is needed (ads support)
  const requiresFluid = src.endsWith(".mp4") && ads;

  if (requiresFluid) {
    return (
      <FluildPlayer
        src={src}
        autoplay={autoplay}
        controls={controls}
        ads={ads}
        poster={poster}
        className={className}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      className={className}
      poster={poster}
      controls={controls}
      autoPlay={autoplay}
      playsInline
      {...props}
    />
  );
}
