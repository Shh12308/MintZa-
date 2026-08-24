// context/MusicPlayerContext.jsx

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { BACKEND } from "../utils/api";

const MusicPlayerContext = createContext(null);

export const useMusicPlayer = () => {
  const context = useContext(MusicPlayerContext);

  if (!context) {
    throw new Error(
      "useMusicPlayer must be used within MusicPlayerProvider"
    );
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
  // GET BACKEND URL
  // ==========================================

  const getBackendUrl = useCallback(() => {
    if (BACKEND) {
      return BACKEND;
    }

    const envUrl =
      import.meta.env?.VITE_BACKEND_URL ||
      import.meta.env?.VITE_API_URL ||
      import.meta.env?.REACT_APP_BACKEND_URL ||
      import.meta.env?.REACT_APP_API_URL;

    if (envUrl) {
      return envUrl;
    }

    if (typeof window !== "undefined" && window.__ENV__?.BACKEND_URL) {
      return window.__ENV__.BACKEND_URL;
    }

    console.error("❌ NO BACKEND URL FOUND");

    return null;
  }, []);

  // ==========================================
  // GET AUTH TOKEN
  // ==========================================

  const getToken = useCallback(() => {
    return (
      localStorage.getItem("mintza_token") ||
      sessionStorage.getItem("mintza_token") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("token")
    );
  }, []);

  const getAuthHeaders = useCallback(() => {
    const token = getToken();

    if (!token) {
      return {};
    }

    return {
      Authorization: `Bearer ${token}`,
    };
  }, [getToken]);

  // ==========================================
  // FETCH TRACKS
  // ==========================================

  const fetchTracks = useCallback(async () => {
    const backendUrl = getBackendUrl();

    if (!backendUrl) {
      setError("Backend URL is not configured");
      setTracks([]);
      return;
    }

    const url = `${backendUrl.replace(/\/+$/, "")}/api/music`;

    console.log("🎵 Fetching music from:", url);

    setLoading(true);
    setError(null);

    try {
      const token = getToken();

      console.log("🎵 Auth token exists:", !!token);

      const headers = {
        "Content-Type": "application/json",
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method: "GET",
        headers,
      });

      console.log("🎵 Music response:", response.status);

      if (response.status === 401) {
        throw new Error(
          "Authentication required - please log in"
        );
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "");

        throw new Error(
          `${response.status}: ${text.substring(0, 300)}`
        );
      }

      const data = await response.json();

      console.log("🎵 Raw music API response:", data);

      const rawTracks = Array.isArray(data)
        ? data
        : data?.tracks || data?.data || [];

      // ==========================================
      // NORMALIZE BACKEND TRACK DATA
      // ==========================================

      const trackList = rawTracks.map((track) => ({
        ...track,

        // Backend currently sends file_url
        audio_url:
          track.audio_url ||
          track.file_url ||
          track.url ||
          null,

        // Backend currently sends cover_url
        cover:
          track.cover_url ||
          track.cover ||
          track.thumbnail ||
          null,

        // Backend sends is_explicit
        explicit:
          track.explicit ??
          track.is_explicit ??
          false,

        // Normalize created date
        createdat:
          track.createdat ||
          track.created_at ||
          null,

        // Make sure duration is numeric
        duration: Number(track.duration) || 0,

        // Make sure plays is numeric
        plays: Number(track.plays) || 0,

        // Make sure listens is numeric
        listens: Number(track.listens) || 0,

        // Make sure likes is numeric
        likes: Number(track.likes) || 0,
      }));

      console.log(
        `✅ Got ${trackList.length} music tracks`
      );

      console.log(
        "🎵 Normalized tracks:",
        trackList
      );

      setTracks(trackList);
      setError(null);
    } catch (err) {
      console.error("❌ Fetch music error:", err);

      setError(
        err?.message ||
          "Failed to load music tracks"
      );

      setTracks([]);
    } finally {
      setLoading(false);
    }
  }, [getBackendUrl, getToken]);

  // ==========================================
  // FETCH FAVORITES
  // ==========================================

  const fetchFavorites = useCallback(async () => {
    const backendUrl = getBackendUrl();
    const token = getToken();

    if (!backendUrl || !token) {
      return;
    }

    const url = `${backendUrl.replace(
      /\/+$/,
      ""
    )}/api/music/favorites`;

    try {
      console.log(
        "❤️ Fetching favorites from:",
        url
      );

      const response = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      console.log(
        "❤️ Favorites response:",
        response.status
      );

      if (!response.ok) {
        return;
      }

      const data = await response.json();

      const favIds = Array.isArray(data)
        ? data
        : data?.favorites || [];

      setFavorites(favIds);

      console.log(
        `❤️ Got ${favIds.length} favorites`
      );
    } catch (err) {
      console.error(
        "❌ Fetch favorites error:",
        err?.message
      );
    }
  }, [
    getBackendUrl,
    getToken,
    getAuthHeaders,
  ]);

  // ==========================================
  // INITIAL DATA LOAD
  // ==========================================

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);


  // ==========================================
  // PLAY TRACK
  // ==========================================

  const handleTrackSelect = useCallback(async (track) => {
  const src = track.audio_url || track.file_url || track.url;

  if (!src) {
    console.error("❌ No audio URL:", track);
    setError("This track has no audio URL");
    return;
  }

  console.log("▶️ Playing:", track.title);
  console.log("🎵 Audio URL:", src);

  const audio = audioRef.current;

  if (!audio) {
    console.error("❌ Audio element does not exist");
    return;
  }

  try {
    // Stop current playback
    audio.pause();

    // Reset old source
    audio.removeAttribute("src");
    audio.load();

    // Set new source
    audio.src = src;
    audio.volume = volume;
    audio.preload = "auto";

    setCurrentTrack(track);
    setProgress(0);
    setDuration(Number(track.duration) || 0);
    setPlaying(false);
    setError(null);

    // Wait until browser has loaded enough information
    await new Promise((resolve, reject) => {
      const onLoaded = () => {
        cleanup();
        resolve();
      };

      const onError = () => {
        cleanup();
        reject(new Error("Browser could not load/decode this audio file"));
      };

      const cleanup = () => {
        audio.removeEventListener("loadedmetadata", onLoaded);
        audio.removeEventListener("error", onError);
      };

      audio.addEventListener("loadedmetadata", onLoaded, { once: true });
      audio.addEventListener("error", onError, { once: true });

      audio.load();
    });

    console.log("✅ Audio metadata loaded");
    console.log("🎵 Duration:", audio.duration);
    console.log("🎵 Ready state:", audio.readyState);

    await audio.play();

    console.log("✅ Playback started");
    setPlaying(true);

  } catch (err) {
    console.error("❌ Play failed:", err);
    console.error("❌ Audio URL:", src);
    console.error("❌ Audio error:", audio.error);

    setPlaying(false);

    setError(
      "Unable to play this audio file. The file may be invalid, unavailable, or encoded in an unsupported format."
    );
  }
}, [volume]);
  
  // ==========================================
  // TOGGLE PLAY / PAUSE
  // ==========================================

  const togglePlay = useCallback(() => {
    if (!audioRef.current || !currentTrack) {
      return;
    }

    const audio = audioRef.current;

    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .then(() => {
          setPlaying(true);
        })
        .catch((err) => {
          console.error(
            "❌ Resume playback failed:",
            err
          );

          setPlaying(false);
        });
    }
  }, [playing, currentTrack]);

  // ==========================================
  // SEEK
  // ==========================================

  const seek = useCallback((time) => {
    if (!audioRef.current) {
      return;
    }

    const newTime = Number(time);

    if (!Number.isFinite(newTime)) {
      return;
    }

    audioRef.current.currentTime = newTime;
    setProgress(newTime);
  }, []);

  // ==========================================
  // VOLUME
  // ==========================================

  const changeVolume = useCallback((vol) => {
    const newVolume = Math.max(
      0,
      Math.min(1, Number(vol))
    );

    setVolume(newVolume);

    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  }, []);

  // ==========================================
  // NEXT TRACK
  // ==========================================

  const nextTrack = useCallback(() => {
    if (
      !currentTrack ||
      tracks.length === 0
    ) {
      return;
    }

    const currentIndex = tracks.findIndex(
      (track) =>
        track.id === currentTrack.id
    );

    if (currentIndex === -1) {
      return;
    }

    let nextIndex;

    if (shuffle) {
      nextIndex = Math.floor(
        Math.random() * tracks.length
      );

      if (tracks.length > 1) {
        while (
          nextIndex === currentIndex
        ) {
          nextIndex = Math.floor(
            Math.random() *
              tracks.length
          );
        }
      }
    } else {
      nextIndex =
        (currentIndex + 1) %
        tracks.length;
    }

    handleTrackSelect(
      tracks[nextIndex]
    );
  }, [
    currentTrack,
    tracks,
    shuffle,
    handleTrackSelect,
  ]);

  // ==========================================
  // PREVIOUS TRACK
  // ==========================================

  const prevTrack = useCallback(() => {
    if (
      !currentTrack ||
      tracks.length === 0
    ) {
      return;
    }

    if (
      audioRef.current &&
      audioRef.current.currentTime > 3
    ) {
      audioRef.current.currentTime = 0;
      setProgress(0);
      return;
    }

    const currentIndex = tracks.findIndex(
      (track) =>
        track.id === currentTrack.id
    );

    if (currentIndex === -1) {
      return;
    }

    const previousIndex =
      currentIndex <= 0
        ? tracks.length - 1
        : currentIndex - 1;

    handleTrackSelect(
      tracks[previousIndex]
    );
  }, [
    currentTrack,
    tracks,
    handleTrackSelect,
  ]);

  // ==========================================
  // ADD FAVORITE
  // ==========================================

  const addToFavorites = useCallback(
    async (trackId) => {
      const backendUrl =
        getBackendUrl();
      const token = getToken();

      if (!backendUrl || !token) {
        console.error(
          "❌ Cannot add favorite: not authenticated"
        );
        return;
      }

      const url = `${backendUrl.replace(
        /\/+$/,
        ""
      )}/api/music/favorites`;

      try {
        const response = await fetch(
          url,
          {
            method: "POST",
            headers: {
              ...getAuthHeaders(),
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              track_id: trackId,
            }),
          }
        );

        if (response.ok) {
          setFavorites((prev) => {
            if (prev.includes(trackId)) {
              return prev;
            }

            return [...prev, trackId];
          });

          console.log(
            "❤️ Added favorite:",
            trackId
          );
        } else {
          console.error(
            "❌ Add favorite failed:",
            response.status
          );
        }
      } catch (err) {
        console.error(
          "❌ Add favorite error:",
          err
        );
      }
    },
    [
      getBackendUrl,
      getToken,
      getAuthHeaders,
    ]
  );

    // ==========================================
  // AUDIO ELEMENT
  // ==========================================

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.volume = volume;
    }

    const audio = audioRef.current;

    const onTimeUpdate = () => {
      setProgress(audio.currentTime || 0);
    };

    const onLoadedMetadata = () => {
      const loadedDuration = Number(audio.duration);

      if (
        Number.isFinite(loadedDuration) &&
        loadedDuration > 0
      ) {
        setDuration(loadedDuration);
      }
    };

    const onEnded = () => {
      if (repeat === "one") {
        audio.currentTime = 0;

        audio.play().catch((err) => {
          console.error(
            "Repeat play failed:",
            err
          );
        });

        return;
      }

      if (repeat === "all") {
        nextTrack();
        return;
      }

      const currentIndex = tracks.findIndex(
        (track) =>
          track.id === currentTrack?.id
      );

      if (
        currentIndex !== -1 &&
        currentIndex < tracks.length - 1
      ) {
        nextTrack();
      } else {
        setPlaying(false);
        setProgress(0);
      }
    };

    const onPlay = () => {
      setPlaying(true);
    };

    const onPause = () => {
      setPlaying(false);
    };

    const onError = (event) => {
      console.error(
        "❌ Audio error:",
        event
      );

      setPlaying(false);
    };

    audio.addEventListener(
      "timeupdate",
      onTimeUpdate
    );

    audio.addEventListener(
      "loadedmetadata",
      onLoadedMetadata
    );

    audio.addEventListener(
      "ended",
      onEnded
    );

    audio.addEventListener(
      "play",
      onPlay
    );

    audio.addEventListener(
      "pause",
      onPause
    );

    audio.addEventListener(
      "error",
      onError
    );

    return () => {
      audio.removeEventListener(
        "timeupdate",
        onTimeUpdate
      );

      audio.removeEventListener(
        "loadedmetadata",
        onLoadedMetadata
      );

      audio.removeEventListener(
        "ended",
        onEnded
      );

      audio.removeEventListener(
        "play",
        onPlay
      );

      audio.removeEventListener(
        "pause",
        onPause
      );

      audio.removeEventListener(
        "error",
        onError
      );
    };
  }, [currentTrack, repeat, tracks, nextTrack, volume]);


  // ==========================================
  // REMOVE FAVORITE
  // ==========================================

  const removeFromFavorites =
    useCallback(
      async (trackId) => {
        const backendUrl =
          getBackendUrl();
        const token = getToken();

        if (!backendUrl || !token) {
          console.error(
            "❌ Cannot remove favorite: not authenticated"
          );
          return;
        }

        const url = `${backendUrl.replace(
          /\/+$/,
          ""
        )}/api/music/favorites/${trackId}`;

        try {
          const response =
            await fetch(url, {
              method: "DELETE",
              headers:
                getAuthHeaders(),
            });

          if (response.ok) {
            setFavorites((prev) =>
              prev.filter(
                (id) => id !== trackId
              )
            );

            console.log(
              "💔 Removed favorite:",
              trackId
            );
          } else {
            console.error(
              "❌ Remove favorite failed:",
              response.status
            );
          }
        } catch (err) {
          console.error(
            "❌ Remove favorite error:",
            err
          );
        }
      },
      [
        getBackendUrl,
        getToken,
        getAuthHeaders,
      ]
    );

  // ==========================================
  // CLEANUP AUDIO WHEN PROVIDER UNMOUNTS
  // ==========================================

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  // ==========================================
  // CONTEXT VALUE
  // ==========================================

  return (
    <MusicPlayerContext.Provider
      value={{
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
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  );
};
