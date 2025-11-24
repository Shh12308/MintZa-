import { createContext, useContext, useState, useEffect, useRef } from "react";

const MusicPlayerContext = createContext();

export function MusicPlayerProvider({ children }) {
  const [tracks, setTracks] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showMini, setShowMini] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("none"); // "none" | "one" | "all"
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

  // Auto play next track when current ends
  useEffect(() => {
    const handleEnded = () => {
      if (repeat === "one") {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      } else {
        nextTrack();
      }
    };
    audioRef.current.addEventListener("ended", handleEnded);
    return () => audioRef.current.removeEventListener("ended", handleEnded);
  }, [currentTrackIndex, shuffle, repeat, tracks]);

  const currentTrack = tracks[currentTrackIndex];

  const togglePlay = () => {
    if (!currentTrack) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
    setPlaying(!playing);
    setShowMini(true);
  };

  const nextTrack = () => {
    if (!tracks.length) return;
    let next;
    if (shuffle) {
      next = Math.floor(Math.random() * tracks.length);
    } else {
      next = currentTrackIndex + 1;
      if (next >= tracks.length) {
        if (repeat === "all") next = 0;
        else return setPlaying(false);
      }
    }
    setCurrentTrackIndex(next);
    audioRef.current.src = tracks[next].url;
    audioRef.current.play();
    setPlaying(true);
    setShowMini(true);
  };

  const prevTrack = () => {
    if (!tracks.length) return;
    let prev = currentTrackIndex - 1;
    if (prev < 0) {
      if (repeat === "all") prev = tracks.length - 1;
      else prev = 0;
    }
    setCurrentTrackIndex(prev);
    audioRef.current.src = tracks[prev].url;
    audioRef.current.play();
    setPlaying(true);
  };

  const seek = (time) => {
    audioRef.current.currentTime = time;
    setProgress(time);
  };

  const changeVolume = (vol) => {
    audioRef.current.volume = vol;
    setVolume(vol);
  };

  return (
    <MusicPlayerContext.Provider
      value={{
        tracks,
        currentTrack,
        playing,
        togglePlay,
        nextTrack,
        prevTrack,
        progress,
        duration: currentTrack?.duration || 0,
        seek,
        volume,
        changeVolume,
        shuffle,
        setShuffle,
        repeat,
        setRepeat,
        showMini,
        setShowMini,
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
}

export const useMusicPlayer = () => useContext(MusicPlayerContext);
