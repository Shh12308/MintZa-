import { createContext, useContext, useState, useEffect, useRef } from "react";

const MusicPlayerContext = createContext();

export function MusicPlayerProvider({ children }) {
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showMini, setShowMini] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(new Audio());

  // Fetch tracks from backend
  useEffect(() => {
    const fetchTracks = async () => {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/music`);
      const data = await res.json();
      setTracks(data.tracks || []);
      if (data.tracks?.length) {
        audioRef.current.src = data.tracks[0].url;
      }
    };
    fetchTracks();
  }, []);

  // Update audio progress
  useEffect(() => {
    const interval = setInterval(() => {
      if (audioRef.current && playing) setProgress(audioRef.current.currentTime);
    }, 500);
    return () => clearInterval(interval);
  }, [playing]);

  const currentTrack = tracks[currentTrackIndex];

  const togglePlay = () => {
    if (!currentTrack) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
    setPlaying(!playing);
    setShowMini(true);
  };

  const nextTrack = () => {
    const next = (currentTrackIndex + 1) % tracks.length;
    setCurrentTrackIndex(next);
    audioRef.current.src = tracks[next].url;
    audioRef.current.play();
    setPlaying(true);
    setShowMini(true);
  };

  const seek = (time) => {
    audioRef.current.currentTime = time;
    setProgress(time);
  };

  return (
    <MusicPlayerContext.Provider
      value={{
        tracks,
        currentTrack,
        playing,
        togglePlay,
        nextTrack,
        progress,
        duration: currentTrack?.duration || 0,
        seek,
        showMini,
        setShowMini,
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
}

export const useMusicPlayer = () => useContext(MusicPlayerContext);
