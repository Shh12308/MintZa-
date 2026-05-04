// src/context/MusicPlayerContext.js
import React, { createContext, useState, useEffect, useRef, useCallback, useContext } from 'react';
import { BACKEND } from '../utils/api';

const MusicPlayerContext = createContext();

export const MusicPlayerProvider = ({ children }) => {
  // State
  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  
  // Config
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('none'); // 'none' | 'all' | 'one'
  
  // UI Lists
  const [queue, setQueue] = useState([]);
  const [favorites, setFavorites] = useState([]);
  
  // View State
  const [showFull, setShowFull] = useState(false);

  // Audio Ref
  const audioRef = useRef(null);

  // Fetch Tracks on Mount
  useEffect(() => {
    const loadTracks = async () => {
      const data = await BACKEND.getTracks();
      setTracks(data);
    };
    loadTracks();
  }, []);

  // Audio Event Listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => setProgress(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration || 0);
    
    const handleEnded = () => {
      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play();
      } else {
        nextTrack();
      }
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [repeat, currentTrack]); 

  // Actions
  const togglePlay = useCallback(() => {
    if (!audioRef.current || !currentTrack) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  }, [playing, currentTrack]);

  const handleTrackSelect = useCallback((track, index) => {
    setCurrentTrack(track);
    setCurrentTrackIndex(index);
    setPlaying(true);
    setProgress(0);
    
    if (audioRef.current) {
      audioRef.current.src = BACKEND.getStreamUrl(track.id);
      audioRef.current.play().catch(e => console.error("Playback failed", e));
    }
  }, []);

  const nextTrack = useCallback(() => {
    if (!tracks.length) return;
    let nextIndex;
    if (shuffle) {
      nextIndex = Math.floor(Math.random() * tracks.length);
    } else {
      nextIndex = currentTrackIndex + 1;
      if (nextIndex >= tracks.length) {
        nextIndex = repeat === 'all' ? 0 : tracks.length - 1;
      }
    }
    handleTrackSelect(tracks[nextIndex], nextIndex);
  }, [shuffle, currentTrackIndex, tracks, repeat, handleTrackSelect]);

  const prevTrack = useCallback(() => {
    if (!tracks.length) return;
    let prevIndex = currentTrackIndex - 1;
    if (prevIndex < 0) {
      prevIndex = repeat === 'all' ? tracks.length - 1 : 0;
    }
    handleTrackSelect(tracks[prevIndex], prevIndex);
  }, [currentTrackIndex, tracks, repeat, handleTrackSelect]);

  const seek = useCallback((time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  }, []);

  const changeVolume = useCallback((vol) => {
    if (audioRef.current) {
      audioRef.current.volume = vol;
      setVolume(vol);
    }
  }, []);
  
  const addToFavorites = useCallback((trackId) => setFavorites(prev => [...prev, trackId]), []);
  const removeFromFavorites = useCallback((trackId) => setFavorites(prev => prev.filter(id => id !== trackId)), []);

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
    togglePlay,
    handleTrackSelect,
    nextTrack,
    prevTrack,
    seek,
    changeVolume,
    setShuffle,
    setRepeat,
    addToFavorites,
    removeFromFavorites,
    audioRef
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      <audio ref={audioRef} />
      {children}
    </MusicPlayerContext.Provider>
  );
};

export const useMusicPlayer = () => useContext(MusicPlayerContext);
