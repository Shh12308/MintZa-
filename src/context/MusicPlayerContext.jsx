import { createContext, useContext, useState, useRef, useEffect } from "react";

const MusicPlayerContext = createContext();

export function MusicPlayerProvider({ children }) {
  const audioRef = useRef(new Audio());
  const [currentTrack, setCurrentTrack] = useState(null);
  const [queue, setQueue] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showMini, setShowMini] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("off"); // off | one | all

  // Play a selected track
  const playTrack = (track, queueList = []) => {
    setCurrentTrack(track);
    setQueue(queueList);
    audioRef.current.src = track.url;
    audioRef.current.play();
    setPlaying(true);
    setShowMini(true);
  };

  // Controls
  const togglePlay = () => {
    if (!currentTrack) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
    setPlaying(!playing);
  };

  const nextTrack = () => {
    if (!queue.length) return;
    let idx = queue.findIndex(t => t.id === currentTrack.id);

    if (shuffle) idx = Math.floor(Math.random() * queue.length);
    else idx = (idx + 1) % queue.length;

    playTrack(queue[idx], queue);
  };

  const prevTrack = () => {
    if (!queue.length) return;
    let idx = queue.findIndex(t => t.id === currentTrack.id);
    idx = idx - 1 < 0 ? queue.length - 1 : idx - 1;
    playTrack(queue[idx], queue);
  };

  // Audio events
  useEffect(() => {
    const audio = audioRef.current;

    audio.ontimeupdate = () => setProgress(audio.currentTime);
    audio.onloadedmetadata = () => setDuration(audio.duration);

    audio.onended = () => {
      if (repeat === "one") {
        audio.currentTime = 0;
        audio.play();
      } else if (repeat === "all" || repeat === "off") {
        nextTrack();
      }
    };
  }, [currentTrack, repeat, shuffle, queue]);

  const seek = (value) => {
    audioRef.current.currentTime = value;
    setProgress(value);
  };

  return (
    <MusicPlayerContext.Provider
      value={{
        currentTrack,
        queue,
        playing,
        progress,
        duration,
        shuffle,
        repeat,
        showMini,

        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        seek,
        setShuffle,
        setRepeat,
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
}

export const useMusicPlayer = () => useContext(MusicPlayerContext);
