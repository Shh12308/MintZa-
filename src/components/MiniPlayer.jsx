import { useRef, useState, useEffect } from "react";
import { usePlayer } from "../context/PlayerContext";
// Correct
import FluidPlayer from 'fluidplayer-react';
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

// SVG buttons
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
  const { currentVideo, setMiniPlayer } = usePlayer();
  const playerRef = useRef();
  const navigate = useNavigate();

  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState(0);

  if (!currentVideo) return null;

  // Update progress bar
  useEffect(() => {
    const interval = setInterval(() => {
      if (!playerRef.current) return;
      const value = (playerRef.current.currentTime / playerRef.current.duration) * 100;
      setProgress(value || 0);
    }, 400);

    return () => clearInterval(interval);
  }, []);

  // Auto hide controls after 3s
  useEffect(() => {
    if (!showControls) return;
    const timer = setTimeout(() => setShowControls(false), 3000);
    return () => clearTimeout(timer);
  }, [showControls]);

  const togglePlay = () => {
    if (!playerRef.current) return;
    playerRef.current.paused ? playerRef.current.play() : playerRef.current.pause();
  };

  const skipForward = () => {
    if (!playerRef.current) return;
    playerRef.current.currentTime += 10;
  };

  const skipBackward = () => {
    if (!playerRef.current) return;
    playerRef.current.currentTime -= 10;
  };

  return (
    <motion.div drag className="fixed bottom-4 right-4 z-50 w-64 md:w-96 shadow-lg rounded-lg bg-black/90 overflow-hidden">
      {/* Video */}
      <FluildPlayer
        ref={playerRef}
        src={currentVideo.src}
        autoplay
        controls={false}
        className="rounded-lg w-full h-full"
        onClick={() => setShowControls(!showControls)}
      />

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
        <div
          className="h-full bg-red-600 transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Controls overlay */}
      {showControls && (
        <div className="absolute bottom-6 left-0 right-0 flex justify-around items-center bg-black/50 p-1 rounded-b-lg">
          <button
            onClick={(e) => { e.stopPropagation(); skipBackward(); }}
            className="p-1"
          >
            <SkipBackIcon />
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); togglePlay(); }}
            className="p-1"
          >
            {playerRef.current?.paused ? <PlayIcon /> : <PauseIcon />}
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); skipForward(); }}
            className="p-1"
          >
            <SkipForwardIcon />
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); setMiniPlayer(false); }}
            className="p-1"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {/* Double-tap anywhere to open full Watch page */}
      <div
        className="absolute inset-0"
        onDoubleClick={() => navigate(`/watch/${currentVideo.id}`)}
      />
    </motion.div>
  );
}
