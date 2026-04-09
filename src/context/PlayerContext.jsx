import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
} from "react";

import { UnifiedVideoContext } from "./UnifiedVideoContext";

const PlayerContext = createContext(null);

export const UnifiedVideoProvider = ({ children }) => {
  /* ---------------- Core video ---------------- */
  const videoRef = useRef(null);
  const [currentVideo, setCurrentVideo] = useState(null);

  /* ---------------- Playback state ---------------- */
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  /* ---------------- Mini player ---------------- */
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);
  const [miniPos, setMiniPos] = useState({ x: 10, y: 10 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  /* ---------------- Register video ---------------- */
  const registerVideo = (ref) => {
    videoRef.current = ref;
  };

  /* ---------------- Playback controls ---------------- */
  const play = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.play();
    setIsPlaying(true);
  }, []);

  const pause = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) play();
    else pause();
  }, [play, pause]);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  }, []);

  const changeVolume = useCallback((value) => {
    if (!videoRef.current) return;
    videoRef.current.volume = value;
    setVolume(value);
  }, []);

  const seek = useCallback((time) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!videoRef.current) return;
    if (!document.fullscreenElement) {
      videoRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  /* ---------------- Video events ---------------- */
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  /* ---------------- Mini player drag ---------------- */
  const handleMiniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    const touch = e.touches ? e.touches[0] : e;
    miniDragStartRef.current = {
      x: touch.clientX - miniPos.x,
      y: touch.clientY - miniPos.y,
    };
  };

  const handleMiniDragMove = (e) => {
    if (!isDraggingMini) return;
    const touch = e.touches ? e.touches[0] : e;
    const newX = touch.clientX - miniDragStartRef.current.x;
    const newY = touch.clientY - miniDragStartRef.current.y;
    const clampedX = Math.max(0, Math.min(window.innerWidth - 320, newX));
    const clampedY = Math.max(0, Math.min(window.innerHeight - 180, newY));
    setMiniPos({ x: clampedX, y: clampedY });
  };

  const handleMiniDragEnd = () => setIsDraggingMini(false);

  /* ---------------- Provider value ---------------- */
  return (
    <UnifiedVideoContext.Provider
      value={{
        videoRef,
        registerVideo,
        currentVideo,
        setCurrentVideo,

        isPlaying,
        isMuted,
        isFullscreen,
        volume,
        currentTime,
        duration,

        play,
        pause,
        togglePlay,
        toggleMute,
        changeVolume,
        seek,
        toggleFullscreen,
        handleTimeUpdate,
        handleLoadedMetadata,

        isMiniPlayer,
        setIsMiniPlayer,
        miniPos,
        isDraggingMini,
        handleMiniDragStart,
        handleMiniDragMove,
        handleMiniDragEnd,
      }}
    >
      {children}

      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-gray-900 rounded-lg shadow-lg flex items-center p-2 cursor-pointer"
          style={{
            width: 320,
            height: 180,
            left: miniPos.x,
            top: miniPos.y,
            transition: isDraggingMini ? "none" : "all 0.2s ease",
            touchAction: "none",
          }}
          onClick={() => setIsMiniPlayer(false)}
          onMouseDown={handleMiniDragStart}
          onMouseMove={handleMiniDragMove}
          onMouseUp={handleMiniDragEnd}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
        >
          <video
            ref={videoRef}
            src={currentVideo?.src}
            className="w-full h-full object-cover rounded"
            autoPlay
            controls
            playsInline
          />

          <button
            className="absolute top-1 right-1 text-white text-xl"
            onClick={(e) => {
              e.stopPropagation();
              setIsMiniPlayer(false);
              setCurrentVideo(null);
            }}
          >
            ✕
          </button>
        </div>
      )}
    </UnifiedVideoContext.Provider>
  );
};

/* ---------------- Hooks ---------------- */
export const useUnifiedVideo = () => {
  const context = useContext(UnifiedVideoContext);
  if (!context) throw new Error("useUnifiedVideo must be used inside UnifiedVideoProvider");
  return context;
};

export const usePlayer = () => {
  const context = useContext(UnifiedVideoContext);
  if (!context) throw new Error("usePlayer must be used inside UnifiedVideoProvider");
  return context;
};
