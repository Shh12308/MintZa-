import React, {
  createContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useContext,
} from "react";

import { getTracks, getStreamUrl } from "../utils/api";

const MusicPlayerContext = createContext(null);

export const MusicPlayerProvider = ({ children }) => {
  // =======================
  // STATE
  // =======================

  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);

  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("none");

  const [queue, setQueue] = useState([]);
  const [favorites, setFavorites] = useState([]);

  const [showFull, setShowFull] = useState(false);

  const audioRef = useRef(null);


  // =======================
  // LOAD TRACKS
  // =======================

  useEffect(() => {
    const loadTracks = async () => {
      try {
        const data = await getTracks();
        setTracks(data || []);
      } catch (error) {
        console.error("Failed loading tracks:", error);
      }
    };

    loadTracks();
  }, []);


  // =======================
  // PLAY TRACK
  // =======================

  const handleTrackSelect = useCallback((track, index) => {
    setCurrentTrack(track);
    setCurrentTrackIndex(index);
    setPlaying(true);
    setProgress(0);

    if (audioRef.current) {
      audioRef.current.src = getStreamUrl(track.id);

      audioRef.current
        .play()
        .catch((error) =>
          console.error("Playback failed:", error)
        );
    }
  }, []);


    const handleTrackSelect = useCallback((track, index) => {
    setCurrentTrack(track);
    setCurrentTrackIndex(index);
    setPlaying(true);
    setProgress(0);

    if (audioRef.current) {
      // ✅ ADD THIS: Fallback to track.url if it exists (perfect for mocks!)
      const audioSrc = track.url || getStreamUrl(track.id);
      
      audioRef.current.src = audioSrc; // ✅ CHANGE TO: audioSrc

      audioRef.current
        .play()
        .catch((error) =>
          console.error("Playback failed:", error)
        );
    }
  }, []);


  const playTrack = useCallback(
    (track) => {
      const index = tracks.findIndex(
        (item) => item.id === track.id
      );

      handleTrackSelect(
        track,
        index >= 0 ? index : 0
      );

      setShowFull(true);
    },
    [tracks, handleTrackSelect]
  );


  // =======================
  // CONTROLS
  // =======================

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;

    if (!audio || !currentTrack) return;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .catch((error) =>
          console.error(error)
        );

      setPlaying(true);
    }
  }, [playing, currentTrack]);


  const nextTrack = useCallback(() => {
    if (!tracks.length) return;

    let nextIndex;

    if (shuffle) {
      nextIndex = Math.floor(
        Math.random() * tracks.length
      );
    } else {
      nextIndex = currentTrackIndex + 1;

      if (nextIndex >= tracks.length) {
        if (repeat === "all") {
          nextIndex = 0;
        } else {
          setPlaying(false);
          return;
        }
      }
    }

    handleTrackSelect(
      tracks[nextIndex],
      nextIndex
    );

  }, [
    tracks,
    shuffle,
    repeat,
    currentTrackIndex,
    handleTrackSelect
  ]);


  const prevTrack = useCallback(() => {
    if (!tracks.length) return;

    let index = currentTrackIndex - 1;

    if (index < 0) {
      if (repeat === "all") {
        index = tracks.length - 1;
      } else {
        return;
      }
    }

    handleTrackSelect(
      tracks[index],
      index
    );

  }, [
    tracks,
    repeat,
    currentTrackIndex,
    handleTrackSelect
  ]);

    // =======================
  // AUDIO EVENTS
  // =======================

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setProgress(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      setDuration(audio.duration || 0);
    };

    const onEnded = () => {
      if (repeat === "one") {
        audio.currentTime = 0;
        audio.play().catch(console.error);
        return;
      }

      nextTrack();
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
    };
  }, [repeat, nextTrack]);

  // =======================
  // SEEK
  // =======================

  const seek = useCallback((time) => {
    if (!audioRef.current) return;

    audioRef.current.currentTime = time;
    setProgress(time);
  }, []);

  // =======================
  // VOLUME
  // =======================

  const changeVolume = useCallback((value) => {
    if (!audioRef.current) return;

    audioRef.current.volume = value;
    setVolume(value);
  }, []);

  // =======================
  // FAVORITES
  // =======================

  const addToFavorites = useCallback((trackId) => {
    setFavorites((prev) =>
      prev.includes(trackId) ? prev : [...prev, trackId]
    );
  }, []);

  const removeFromFavorites = useCallback((trackId) => {
    setFavorites((prev) =>
      prev.filter((id) => id !== trackId)
    );
  }, []);

  // =======================
  // CONTEXT VALUE
  // =======================

  const value = {
    tracks,
    currentTrack,
    currentTrackIndex,

    playing,
    progress,
    duration,
    volume,

    shuffle,
    repeat,

    queue,
    favorites,

    showFull,
    setShowFull,

    playTrack,
    handleTrackSelect,

    togglePlay,
    nextTrack,
    prevTrack,

    seek,
    changeVolume,

    setShuffle,
    setRepeat,

    addToFavorites,
    removeFromFavorites,

    audioRef,
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      <audio ref={audioRef} preload="metadata" />
      {children}
    </MusicPlayerContext.Provider>
  );
};

export const useMusicPlayer = () => {
  const context = useContext(MusicPlayerContext);

  if (!context) {
    throw new Error(
      "useMusicPlayer must be used within MusicPlayerProvider"
    );
  }

  return context;
};
