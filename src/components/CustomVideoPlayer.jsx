import { useEffect, useRef } from "react";
import Plyr from "plyr";
import "plyr/dist/plyr.css";
export default function CustomVideoPlayer({ src }) {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  useEffect(() => {
    if (!videoRef.current) return;
    playerRef.current = new Plyr(videoRef.current, {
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
        "fullscreen"
      ],
      settings: ["quality", "speed"],
      speed: {
        selected: 1,
        options: [0.5, 0.75, 1, 1.25, 1.5, 2]
      }
    });
    return () => {
      playerRef.current?.destroy();
    };
  }, []);
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.src = src || "";
      videoRef.current.load();
    }
  }, [src]);
  return (
    <video
      ref={videoRef}
      controls
      playsInline
      className="w-full h-full rounded-xl"
    />
  );
}
