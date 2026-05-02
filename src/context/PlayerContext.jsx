import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
} from "react";

/* ---------------- Context ---------------- */
export const PlayerContext = createContext(null);

/* ---------------- Provider ---------------- */
export const PlayerProvider = ({ children }) => {
  const videoRef = useRef(null);
  const [currentVideo, setCurrentVideo] = useState(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  /* ---------------- Controls ---------------- */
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

  const pauseAll = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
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

  /* ---------------- Events ---------------- */
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  return (
    <PlayerContext.Provider
      value={{
        videoRef,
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
        pauseAll,
        togglePlay,
        toggleMute,
        changeVolume,
        seek,
        toggleFullscreen,
        handleTimeUpdate,
        handleLoadedMetadata,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

/* ---------------- Hook ---------------- */
export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error("usePlayer must be used inside PlayerProvider");
  }
  return context;
};
