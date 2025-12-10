import { useRef, useState, useEffect } from "react";
import { usePlayer } from "../context/PlayerContext";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import shaka from "shaka-player/dist/shaka-player.compiled.js";

// SVG icons
const PlayIcon = () => (
  <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
    <path d="M8 5v14l11-7z" />
  </svg>
);

const PauseIcon = () => (
  <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
    <path d="M6 19h4V5H6zm8-14v14h4V5h-4z" />
  </svg>
);

const SkipForwardIcon = () => (
  <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
    <path d="M6 18l8.5-6L6 6v12zm9-12h3v12h-3V6z" />
  </svg>
);

const SkipBackIcon = () => (
  <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
    <path d="M18 6l-8.5 6L18 18V6zm-9 0H6v12h3V6z" />
  </svg>
);

const CloseIcon = () => (
  <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
    <path d="M18.3 5.71L12 12l6.3 6.29-1.42 1.42L12 14.83l-6.29 6.29-1.42-1.42L10.59 12 4.29 5.71 5.71 4.29 12 10.59l6.29-6.3z"/>
  </svg>
);

export default function MiniPlayer() {
  const { currentVideo, isMiniPlayer, setIsMiniPlayer } = usePlayer();
  const videoRef = useRef();
  const shakaPlayer = useRef(null);
  const navigate = useNavigate();

  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState(0);

  if (!currentVideo || !isMiniPlayer) return null;

  // Initialize Shaka Player
  useEffect(() => {
    if (!videoRef.current) return;

    shakaPlayer.current = new shaka.Player(videoRef.current);

    shakaPlayer.current.load(currentVideo.src).catch(console.error);

    return () => {
      if (shakaPlayer.current) {
        shakaPlayer.current.destroy();
      }
    };
  }, [currentVideo]);

  // Progress bar
  useEffect(() => {
    const interval = setInterval(() => {
      if (!videoRef.current) return;

      const val =
        (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(val || 0);
    }, 400);

    return () => clearInterval(interval);
  }, []);

  // Auto hide controls
  useEffect(() => {
    if (!showControls) return;
    const timer = setTimeout(() => setShowControls(false), 3000);
    return () => clearTimeout(timer);
  }, [showControls]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    videoRef.current.paused ? videoRef.current.play() : videoRef.current.pause();
  };

  const skipForward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime += 10;
  };

  const skipBackward = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime -= 10;
  };

  return (
    <motion.div
      drag
      className="fixed bottom-4 right-4 z-50 w-64 md:w-96 
                 shadow-lg rounded-lg bg-black/90 overflow-hidden"
    >
      {/* Video */}
      <video
        ref={videoRef}
        autoPlay
        className="w-full h-full rounded-lg"
        onClick={() => setShowControls(!showControls)}
      />

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
        <div
          className="h-full bg-red-600 transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Controls */}
      {showControls && (
        <div className="absolute bottom-6 left-0 right-0 flex justify-around 
                        items-center bg-black/50 p-1 rounded-b-lg">
          <button onClick={(e) => { e.stopPropagation(); skipBackward(); }}>
            <SkipBackIcon />
          </button>

          <button onClick={(e) => { e.stopPropagation(); togglePlay(); }}>
            {videoRef.current?.paused ? <PlayIcon /> : <PauseIcon />}
          </button>

          <button onClick={(e) => { e.stopPropagation(); skipForward(); }}>
            <SkipForwardIcon />
          </button>

          <button onClick={(e) => { e.stopPropagation(); setIsMiniPlayer(false); }}>
            <CloseIcon />
          </button>
        </div>
      )}

      {/* Double tap = open Watch page */}
      <div
        className="absolute inset-0"
        onDoubleClick={() => navigate(`/watch/${currentVideo.id}`)}
      />
    </motion.div>
  );
}
