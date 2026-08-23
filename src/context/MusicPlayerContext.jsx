// context/MusicPlayerContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "./AuthContext"; // Adjust if needed

const MusicPlayerContext = createContext(null);

export const useMusicPlayer = () => {
  const context = useContext(MusicPlayerContext);
  if (!context) {
    throw new Error("useMusicPlayer must be used within MusicPlayerProvider");
  }
  return context;
};

export const MusicPlayerProvider = ({ children }) => {
  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState("none"); // none, all, one
  const [showFull, setShowFull] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Audio element
  const audioRef = React.useRef(null);
  
  // Get auth token
  const getToken = () => {
    return localStorage.getItem("mintza_token") || sessionStorage.getItem("mintza_token");
  };

  // ==========================================
  // FETCH TRACKS FROM API
  // ==========================================
  const fetchTracks = useCallback(async () => {
    const token = getToken();
    if (!token) {
      console.log("No auth token, skipping track fetch");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || "https://your-api.vercel.app"}/api/music`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch tracks: ${response.status}`);
      }

      const data = await response.json();
      
      // Handle different response formats
      const trackList = Array.isArray(data) ? data : (data.tracks || data.data || []);
      
      console.log(`Fetched ${trackList.length} tracks`);
      setTracks(trackList);
    } catch (err) {
      console.error("Fetch tracks error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch tracks on mount
  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  // ==========================================
  // FETCH FAVORITES
  // ==========================================
  const fetchFavorites = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || "https://your-api.vercel.app"}/api/music/favorites`, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const favIds = Array.isArray(data) ? data.map(f => f.track_id || f.id) : (data.favorites || []);
        setFavorites(favIds);
      }
    } catch (err) {
      console.error("Fetch favorites error:", err);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // ==========================================
  // AUDIO CONTROLS
  // ==========================================
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }

    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      setProgress(audio.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleEnded = () => {
      if (repeat === "one") {
        audio.currentTime = 0;
        audio.play();
      } else if (repeat === "all") {
        nextTrack();
      } else {
        // Check if there's a next track
        const currentIndex = tracks.findIndex(t => t.id === currentTrack?.id);
        if (currentIndex < tracks.length - 1) {
          nextTrack();
        } else {
          setPlaying(false);
        }
      }
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [currentTrack, repeat, tracks]); // eslint-disable-line

  // ==========================================
  // PLAYER FUNCTIONS
  // ==========================================
  const handleTrackSelect = useCallback((track, index) => {
    if (!track?.audio_url && !track?.url) {
      console.error("Track has no audio URL:", track);
      return;
    }

    setCurrentTrack(track);
    setPlaying(true);
    setProgress(0);

    if (audioRef.current) {
      audioRef.current.src = track.audio_url || track.url;
      audioRef.current.play().catch(console.error);
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !currentTrack) return;

    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play().catch(console.error);
      setPlaying(true);
    }
  }, [playing, currentTrack]);

  const seek = useCallback((time) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setProgress(time);
    }
  }, []);

  const changeVolume = useCallback((vol) => {
    setVolume(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
  }, []);

  const nextTrack = useCallback(() => {
    if (!currentTrack || tracks.length === 0) return;

    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    let nextIndex;

    if (shuffle) {
      nextIndex = Math.floor(Math.random() * tracks.length);
      // Avoid playing same track
      if (tracks.length > 1) {
        while (nextIndex === currentIndex) {
          nextIndex = Math.floor(Math.random() * tracks.length);
        }
      }
    } else {
      nextIndex = (currentIndex + 1) % tracks.length;
    }

    handleTrackSelect(tracks[nextIndex], nextIndex);
  }, [currentTrack, tracks, shuffle, handleTrackSelect]);

  const prevTrack = useCallback(() => {
    if (!currentTrack || tracks.length === 0) return;

    // If more than 3 seconds in, restart current track
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }

    const currentIndex = tracks.findIndex(t => t.id === currentTrack.id);
    const prevIndex = currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1;

    handleTrackSelect(tracks[prevIndex], prevIndex);
  }, [currentTrack, tracks, handleTrackSelect]);

  // ==========================================
  // FAVORITES
  // ==========================================
  const addToFavorites = useCallback(async (trackId) => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || "https://your-api.vercel.app"}/api/music/favorites`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ track_id: trackId }),
      });

      if (response.ok) {
        setFavorites(prev => [...prev, trackId]);
      }
    } catch (err) {
      console.error("Add favorite error:", err);
    }
  }, []);

  const removeFromFavorites = useCallback(async (trackId) => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || "https://your-api.vercel.app"}/api/music/favorites/${trackId}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setFavorites(prev => prev.filter(id => id !== trackId));
      }
    } catch (err) {
      console.error("Remove favorite error:", err);
    }
  }, []);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================
  const value = {
    tracks,
    currentTrack,
    playing,
    progress,
    duration,
    seek,
    volume,
    changeVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    handleTrackSelect,
    nextTrack,
    prevTrack,
    togglePlay,
    showFull,
    setShowFull,
    favorites,
    addToFavorites,
    removeFromFavorites,
    loading,
    error,
    fetchTracks, // Expose for manual refresh
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
    </MusicPlayerContext.Provider>
  );
};
