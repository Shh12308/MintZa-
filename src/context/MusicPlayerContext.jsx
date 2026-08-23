// context/MusicPlayerContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";

// Import BACKEND from your api utils
import { BACKEND } from "../utils/api";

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
  const [repeat, setRepeat] = useState("none");
  const [showFull, setShowFull] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const audioRef = useRef(null);

  // ==========================================
  // GET BACKEND URL - MULTIPLE FALLBACKS
  // ==========================================
  const getBackendUrl = () => {
    // Try BACKEND import first
    if (BACKEND) {
      console.log("Using BACKEND from import:", BACKEND);
      return BACKEND;
    }

    // Try env variables
    const envUrl = import.meta.env?.VITE_BACKEND_URL 
      || import.meta.env?.VITE_API_URL
      || import.meta.env?.REACT_APP_BACKEND_URL
      || import.meta.env?.REACT_APP_API_URL;

    if (envUrl) {
      console.log("Using BACKEND from env:", envUrl);
      return envUrl;
    }

    // Try window (for some build setups)
    if (window.__ENV__?.BACKEND_URL) {
      console.log("Using BACKEND from window.__ENV__:", window.__ENV__.BACKEND_URL);
      return window.__ENV__.BACKEND_URL;
    }

    console.error("❌ NO BACKEND URL FOUND");
    console.error("Available env vars:", {
      VITE_BACKEND_URL: import.meta.env?.VITE_BACKEND_URL,
      VITE_API_URL: import.meta.env?.VITE_API_URL,
    });

    return null;
  };

  // ==========================================
  // GET AUTH TOKEN
  // ==========================================
  const getToken = () => {
    return localStorage.getItem("mintza_token") 
      || sessionStorage.getItem("mintza_token")
      || localStorage.getItem("token")
      || sessionStorage.getItem("token");
  };

  const getAuthHeaders = () => {
    const token = getToken();
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  };

  // ==========================================
  // FETCH TRACKS
  // ==========================================
  const fetchTracks = useCallback(async () => {
    const backendUrl = getBackendUrl();
    
    if (!backendUrl) {
      setError("Backend URL not configured. Check VITE_BACKEND_URL in .env");
      setLoading(false);
      return;
    }

    const url = `${backendUrl.replace(/\/+$/, "")}/api/music`;
    
    console.log("🎵 Fetching tracks from:", url);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`Server returned ${response.status}: ${text}`);
      }

      const data = await response.json();
      
      const trackList = Array.isArray(data) ? data : (data.tracks || data.data || []);
      
      console.log(`✅ Fetched ${trackList.length} tracks`);
      setTracks(trackList);
      setError(null);

    } catch (err) {
      console.error("❌ Fetch tracks error:", err);
      setError(err.message || "Failed to fetch tracks");
      setTracks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  // ==========================================
  // FETCH FAVORITES
  // ==========================================
  const fetchFavorites = useCallback(async () => {
    const backendUrl = getBackendUrl();
    const token = getToken();
    if (!backendUrl || !token) return;

    try {
      const response = await fetch(`${backendUrl.replace(/\/+$/, "")}/api/music/favorites`, {
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        const data = await response.json();
        const favIds = Array.isArray(data) ? data : (data.favorites || []);
        setFavorites(favIds);
      }
    } catch (err) {
      console.error("Fetch favorites error:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // ==========================================
  // AUDIO ELEMENT
  // ==========================================
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.volume = 0.8;
    }

    const audio = audioRef.current;

    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onEnded = () => {
      if (repeat === "one") {
        audio.currentTime = 0;
        audio.play().catch(console.error);
      } else if (repeat === "all") {
        nextTrack();
      } else {
        const idx = tracks.findIndex(t => t.id === currentTrack?.id);
        if (idx < tracks.length - 1) {
          nextTrack();
        } else {
          setPlaying(false);
        }
      }
    };
    const onError = () => setPlaying(false);

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [currentTrack, repeat, tracks]); // eslint-disable-line

  // ==========================================
  // PLAYER CONTROLS
  // ==========================================
  const handleTrackSelect = useCallback((track) => {
    const src = track.audio_url || track.url;
    if (!src) {
      console.error("No audio URL:", track.title);
      return;
    }

    console.log("▶️ Playing:", track.title);
    setCurrentTrack(track);
    setPlaying(true);
    setProgress(0);

    if (audioRef.current) {
      audioRef.current.src = src;
      audioRef.current.play().catch(err => {
        console.error("Play failed:", err);
        setPlaying(false);
      });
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
    if (audioRef.current) audioRef.current.volume = vol;
  }, []);

  const nextTrack = useCallback(() => {
    if (!currentTrack || tracks.length === 0) return;

    const idx = tracks.findIndex(t => t.id === currentTrack.id);
    let nextIdx;

    if (shuffle) {
      nextIdx = Math.floor(Math.random() * tracks.length);
      if (tracks.length > 1) {
        while (nextIdx === idx) nextIdx = Math.floor(Math.random() * tracks.length);
      }
    } else {
      nextIdx = (idx + 1) % tracks.length;
    }

    handleTrackSelect(tracks[nextIdx]);
  }, [currentTrack, tracks, shuffle, handleTrackSelect]);

  const prevTrack = useCallback(() => {
    if (!currentTrack || tracks.length === 0) return;

    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }

    const idx = tracks.findIndex(t => t.id === currentTrack.id);
    const prevIdx = idx <= 0 ? tracks.length - 1 : idx - 1;
    handleTrackSelect(tracks[prevIdx]);
  }, [currentTrack, tracks, handleTrackSelect]);

  // ==========================================
  // FAVORITES
  // ==========================================
  const addToFavorites = useCallback(async (trackId) => {
    const backendUrl = getBackendUrl();
    if (!backendUrl || !getToken()) return;

    try {
      const response = await fetch(`${backendUrl.replace(/\/+$/, "")}/api/music/favorites`, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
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
    const backendUrl = getBackendUrl();
    if (!backendUrl || !getToken()) return;

    try {
      const response = await fetch(`${backendUrl.replace(/\/+$/, "")}/api/music/favorites/${trackId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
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
  return (
    <MusicPlayerContext.Provider value={{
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
      fetchTracks,
    }}>
      {children}
    </MusicPlayerContext.Provider>
  );
};
