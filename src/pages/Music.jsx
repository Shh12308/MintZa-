import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { BACKEND } from "../utils/api";
import NowPlaying from "../components/NowPlaying";
import {
  Search,
  Filter,
  ArrowUpDown,
  List,
  Grid,
  Maximize,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Volume2,
  VolumeX,
  Volume1,
  Music as MusicIcon,
  Home,
  User,
  Film,
  Radio,
  Upload,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

// Debug: Verify BACKEND is loaded
console.log("🎵 Music.jsx loaded, BACKEND =", BACKEND);

const formatTime = (seconds) => {
  if (!seconds || Number.isNaN(Number(seconds))) {
    return "0:00";
  }

  const mins = Math.floor(Number(seconds) / 60);
  const secs = Math.floor(Number(seconds) % 60);

  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

/* =========================
   BOTTOM NAV
========================= */

const BottomNav = () => {
  const location = useLocation();

  const navItems = [
    { to: "/", label: "Home", icon: Home },
    { to: "/shorts", label: "Shorts", icon: Film },
    { to: "/lives", label: "Lives", icon: Radio },
    { to: "/profile", label: "Profile", icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-md border-t border-gray-800">
      <div className="max-w-lg mx-auto flex items-center justify-around py-2">
        {navItems.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to;

          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all duration-200 ${
                isActive
                  ? "text-blue-400"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 1.8}
                fill={isActive ? "currentColor" : "none"}
              />

              <span
                className={`text-[10px] font-medium ${
                  isActive ? "text-blue-400" : ""
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

/* =========================
   MUSIC PAGE
========================= */

export default function Music() {
  const {
    tracks = [],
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
    favorites = [],
    addToFavorites,
    removeFromFavorites,
    loading,
    error,
    fetchTracks,
  } = useMusicPlayer();

  const displayTracks = Array.isArray(tracks) ? tracks : [];
  const showMini = Boolean(currentTrack && !showFull);

  /* =========================
     UI STATE
  ========================= */

  const [viewMode, setViewMode] = useState("grid");
  const [showSearch, setShowSearch] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterGenre, setFilterGenre] = useState("all");

  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState("asc");

  /* =========================
     PROCESS REAL TRACKS
  ========================= */

  const processedTracks = useMemo(() => {
    let processed = [...displayTracks];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();

      processed = processed.filter((track) => {
        const title = String(track?.title || "").toLowerCase();
        const artist = String(track?.artist || "").toLowerCase();
        const album = String(track?.album || "").toLowerCase();

        return (
          title.includes(q) ||
          artist.includes(q) ||
          album.includes(q)
        );
      });
    }

    if (filterGenre !== "all") {
      processed = processed.filter(
        (track) =>
          String(track?.genre || "").toLowerCase() ===
          filterGenre.toLowerCase()
      );
    }

    processed.sort((a, b) => {
      let valueA = a?.[sortBy];
      let valueB = b?.[sortBy];

      if (typeof valueA === "string") {
        valueA = valueA.toLowerCase();
      }

      if (typeof valueB === "string") {
        valueB = valueB.toLowerCase();
      }

      if (valueA == null) valueA = "";
      if (valueB == null) valueB = "";

      if (valueA < valueB) {
        return sortOrder === "asc" ? -1 : 1;
      }

      if (valueA > valueB) {
        return sortOrder === "asc" ? 1 : -1;
      }

      return 0;
    });

    return processed;
  }, [
    displayTracks,
    searchQuery,
    filterGenre,
    sortBy,
    sortOrder,
  ]);

  /* =========================
     PLAY TRACK
  ========================= */

  const handleTrackClick = (clickedTrack) => {
    const index = displayTracks.findIndex(
      (track) => track.id === clickedTrack.id
    );

    if (index !== -1 && handleTrackSelect) {
      handleTrackSelect(clickedTrack, index);
    }
  };

  const getGridColsClass =
    "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

  const bottomPadding = showMini ? "pb-[140px]" : "pb-20";

  /* =========================
     FULL PLAYER
  ========================= */

  if (showFull) {
    return <NowPlaying />;
  }

  /* =========================
     PAGE
  ========================= */

  return (
    <div
      className={`min-h-screen bg-gray-900 text-white ${bottomPadding}`}
    >
      {/* =========================
          HEADER
      ========================= */}

      <div className="sticky top-0 z-30 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 p-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
              Music
            </h1>

            <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full font-mono">
              {processedTracks.length}{" "}
              {processedTracks.length === 1 ? "track" : "tracks"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/uploadm"
              className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-sm font-medium rounded-lg transition-all duration-200 hover:scale-105 shadow-lg shadow-blue-500/20"
            >
              <Upload size={16} />
              <span className="hidden sm:inline">Upload</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowSearch(!showSearch)}
              className={`p-2 rounded-lg transition ${
                showSearch
                  ? "bg-blue-600"
                  : "bg-gray-800 hover:bg-gray-700"
              }`}
            >
              <Search size={20} />
            </button>

            <button
              type="button"
              onClick={() => setShowFilter(!showFilter)}
              className={`p-2 rounded-lg transition ${
                showFilter
                  ? "bg-blue-600"
                  : "bg-gray-800 hover:bg-gray-700"
              }`}
            >
              <Filter size={20} />
            </button>

            <button
              type="button"
              onClick={() => setShowSort(!showSort)}
              className={`p-2 rounded-lg transition ${
                showSort
                  ? "bg-blue-600"
                  : "bg-gray-800 hover:bg-gray-700"
              }`}
            >
              <ArrowUpDown size={20} />
            </button>

            <button
              type="button"
              onClick={() =>
                setViewMode(viewMode === "grid" ? "list" : "grid")
              }
              className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              {viewMode === "grid" ? (
                <List size={20} />
              ) : (
                <Grid size={20} />
              )}
            </button>
          </div>
        </div>

        {/* =========================
            SEARCH
        ========================= */}

        {showSearch && (
          <div className="relative mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <input
              type="text"
              placeholder="Search tracks or artists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 bg-gray-800 rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500 transition"
              autoFocus
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
              <Search size={18} />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* =========================
            FILTER / SORT
        ========================= */}

        {(showFilter || showSort) && (
          <div className="flex flex-wrap gap-4 mb-2 animate-in fade-in slide-in-from-top-4 duration-300">
            {showFilter && (
              <select
                value={filterGenre}
                onChange={(e) => setFilterGenre(e.target.value)}
                className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none focus:border-blue-500 transition"
              >
                <option value="all">All Genres</option>
                <option value="electronic">Electronic</option>
                <option value="pop">Pop</option>
                <option value="hip-hop">Hip Hop</option>
                <option value="rock">Rock</option>
                <option value="jazz">Jazz</option>
                <option value="classical">Classical</option>
                <option value="r&b">R&B</option>
                <option value="country">Country</option>
                <option value="other">Other</option>
              </select>
            )}

            {showSort && (
              <>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none focus:border-blue-500 transition"
                >
                  <option value="title">Title</option>
                  <option value="artist">Artist</option>
                  <option value="createdat">Date Added</option>
                  <option value="duration">Duration</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none focus:border-blue-500 transition"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </>
            )}
          </div>
        )}
      </div>

      {/* =========================
          TRACKS CONTENT
      ========================= */}

      <div className="p-6">
        {/* LOADING STATE */}
        {loading ? (
          <div className="flex flex-col items-center justify-center mt-20 text-gray-500">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4" />
            <p className="text-lg font-medium">Loading tracks...</p>
            <p className="text-sm text-gray-600 mt-1">
              Fetching from server
            </p>
          </div>
        ) : error ? (
          /* ERROR STATE */
          <div className="flex flex-col items-center justify-center mt-20 text-gray-500">
            <AlertCircle
              size={48}
              className="mb-4 text-red-400"
            />
            <p className="text-lg font-medium text-red-400 mb-2">
              Failed to load tracks
            </p>
            <p className="text-sm text-gray-600 mb-4 text-center max-w-md">
              {error}
            </p>
            <button
              type="button"
              onClick={fetchTracks}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-500 rounded-lg transition"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : processedTracks.length === 0 ? (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center mt-20 text-gray-500">
            <MusicIcon
              size={48}
              className="mb-4 opacity-50"
            />
            <p className="text-lg font-medium mb-1">
              No tracks found
            </p>
            <p className="text-sm text-gray-600 text-center">
              {searchQuery || filterGenre !== "all"
                ? "Try adjusting your search or filters."
                : "No music has been uploaded yet."}
            </p>
            {searchQuery || filterGenre !== "all" ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setFilterGenre("all");
                }}
                className="mt-4 px-4 py-2 text-sm bg-gray-800 hover:bg-gray-700 rounded-lg transition"
              >
                Clear filters
              </button>
            ) : (
              <Link
                to="/uploadm"
                className="mt-4 flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-500 rounded-lg transition"
              >
                <Upload size={16} />
                Upload Your First Track
              </Link>
            )}
          </div>
        ) : (
          /* TRACKS GRID / LIST */
          <div
            className={
              viewMode === "grid"
                ? `grid ${getGridColsClass} gap-6`
                : "space-y-2"
            }
          >
            {processedTracks.map((track, index) => {
              const isCurrentTrack =
                currentTrack?.id === track.id;
              const isFavorite = favorites.includes(track.id);

              return (
                <div
                  key={track.id || `${track.title}-${index}`}
                  onClick={() => handleTrackClick(track)}
                  className={
                    viewMode === "grid"
                      ? `bg-gray-800 p-4 rounded-xl hover:bg-gray-750 cursor-pointer transition transform hover:-translate-y-1 group ${
                          isCurrentTrack
                            ? "ring-2 ring-blue-500 bg-gray-800/90"
                            : ""
                        }`
                      : `bg-gray-800/50 hover:bg-gray-800 p-3 rounded-lg cursor-pointer transition flex items-center justify-between group ${
                          isCurrentTrack
                            ? "ring-1 ring-blue-500 bg-gray-800/80"
                            : ""
                        }`
                  }
                >
                  {viewMode === "grid" ? (
                    <>
                      {/* =========================
                          GRID VIEW
                      ========================= */}

                      <div className="relative">
                        {track.cover || track.thumbnail ? (
                          <img
                            src={
                              track.cover || track.thumbnail
                            }
                            alt={
                              track.title || "Track artwork"
                            }
                            className="w-full aspect-square object-cover rounded-lg mb-3 bg-gray-700"
                          />
                        ) : (
                          <div className="w-full aspect-square rounded-lg mb-3 bg-gray-700 flex items-center justify-center">
                            <MusicIcon
                              size={48}
                              className="text-gray-600"
                            />
                          </div>
                        )}

                        {/* NOW PLAYING INDICATOR */}
                        {isCurrentTrack && playing && (
                          <div className="absolute top-2 left-2 bg-blue-600 rounded-full p-1.5 shadow-lg">
                            <div className="flex gap-0.5 items-end h-3">
                              <span
                                className="w-0.5 bg-white rounded-full animate-pulse"
                                style={{
                                  height: "60%",
                                }}
                              />
                              <span
                                className="w-0.5 bg-white rounded-full animate-pulse"
                                style={{
                                  height: "100%",
                                  animationDelay:
                                    "150ms",
                                }}
                              />
                              <span
                                className="w-0.5 bg-white rounded-full animate-pulse"
                                style={{
                                  height: "40%",
                                  animationDelay:
                                    "300ms",
                                }}
                              />
                            </div>
                          </div>
                        )}

                        {/* GENRE BADGE */}
                        {track.genre && (
                          <span className="absolute top-2 right-2 text-[10px] uppercase tracking-wider bg-black/60 backdrop-blur-sm text-gray-300 px-1.5 py-0.5 rounded">
                            {track.genre}
                          </span>
                        )}

                        {/* EXPLICIT BADGE */}
                        {track.explicit && (
                          <span className="absolute bottom-2 left-2 text-[10px] bg-gray-900/80 text-gray-300 px-1.5 py-0.5 rounded font-bold">
                            E
                          </span>
                        )}

                        {/* PLAY HOVER OVERLAY */}
                        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition bg-blue-600 rounded-full p-2 shadow-lg">
                          <Play
                            size={16}
                            fill="white"
                            className="ml-0.5"
                          />
                        </div>
                      </div>

                      <h3
                        className={`font-semibold truncate ${
                          isCurrentTrack
                            ? "text-blue-400"
                            : ""
                        }`}
                      >
                        {track.title ||
                          "Untitled Track"}
                      </h3>

                      <p className="text-sm text-gray-400 truncate">
                        {track.artist ||
                          "Unknown Artist"}
                      </p>

                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500 font-mono">
                          {formatTime(track.duration)}
                        </span>

                        <div className="flex items-center gap-2">
                          {track.plays > 0 && (
                            <span className="text-xs text-gray-600">
                              {track.plays >= 1000000
                                ? `${(track.plays / 1000000).toFixed(1)}M`
                                : track.plays >= 1000
                                ? `${(track.plays / 1000).toFixed(1)}K`
                                : track.plays} plays
                            </span>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* =========================
                          LIST VIEW
                      ========================= */}

                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          className={`w-6 text-center text-sm font-mono ${
                            isCurrentTrack
                              ? "text-blue-400"
                              : "text-gray-600"
                          }`}
                        >
                          {isCurrentTrack &&
                          playing ? (
                            <div className="flex gap-0.5 items-end justify-center h-4">
                              <span
                                className="w-0.5 bg-blue-400 rounded-full animate-pulse"
                                style={{
                                  height: "60%",
                                }}
                              />
                              <span
                                className="w-0.5 bg-blue-400 rounded-full animate-pulse"
                                style={{
                                  height: "100%",
                                  animationDelay:
                                    "150ms",
                                }}
                              />
                              <span
                                className="w-0.5 bg-blue-400 rounded-full animate-pulse"
                                style={{
                                  height: "40%",
                                  animationDelay:
                                    "300ms",
                                }}
                              />
                            </div>
                          ) : (
                            String(index + 1).padStart(
                              2,
                              "0"
                            )
                          )}
                        </span>

                        <div className="relative w-12 h-12 shrink-0">
                          {track.cover ||
                          track.thumbnail ? (
                            <img
                              src={
                                track.cover ||
                                track.thumbnail
                              }
                              alt={
                                track.title ||
                                "Track artwork"
                              }
                              className="w-full h-full object-cover rounded bg-gray-700"
                            />
                          ) : (
                            <div className="w-full h-full rounded bg-gray-700 flex items-center justify-center">
                              <MusicIcon
                                size={20}
                                className="text-gray-600"
                              />
                            </div>
                          )}

                          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition rounded">
                            <Play
                              size={14}
                              fill="white"
                            />
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h3
                            className={`font-semibold group-hover:text-blue-400 transition truncate ${
                              isCurrentTrack
                                ? "text-blue-400"
                                : ""
                            }`}
                          >
                            {track.title ||
                              "Untitled Track"}
                          </h3>
                          <p className="text-sm text-gray-400 truncate">
                            {track.artist ||
                              "Unknown Artist"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {track.genre && (
                          <span className="text-[10px] uppercase tracking-wider text-gray-600 hidden sm:inline">
                            {track.genre}
                          </span>
                        )}

                        {track.explicit && (
                          <span className="text-[10px] bg-gray-800 text-gray-400 px-1 py-0.5 rounded font-bold hidden sm:inline">
                            E
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            isFavorite
                              ? removeFromFavorites(
                                  track.id
                                )
                              : addToFavorites(
                                  track.id
                                );
                          }}
                          className="p-1.5 hover:bg-gray-700 rounded-full transition"
                        >
                          <Heart
                            size={18}
                            className={
                              isFavorite
                                ? "text-red-500 fill-red-500"
                                : "text-gray-400"
                            }
                            fill={
                              isFavorite
                                ? "currentColor"
                                : "none"
                            }
                          />
                        </button>

                        <span className="text-xs text-gray-500 font-mono w-10 text-right">
                          {formatTime(track.duration)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =========================
          MINI PLAYER
      ========================= */}

      {showMini && (
        <div className="fixed bottom-[60px] left-0 right-0 bg-gray-850 border-t border-gray-800 p-3 z-40 animate-in slide-in-from-bottom-4 duration-300">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            {/* TRACK INFO */}
            <div
              className="flex items-center gap-3 w-1/4 min-w-max cursor-pointer"
              onClick={() => setShowFull(true)}
            >
              {currentTrack.cover ||
              currentTrack.thumbnail ? (
                <img
                  src={
                    currentTrack.cover ||
                    currentTrack.thumbnail
                  }
                  alt="cover"
                  className="w-12 h-12 rounded shadow-md bg-gray-700 object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded shadow-md bg-gray-700 flex items-center justify-center">
                  <MusicIcon
                    size={20}
                    className="text-gray-500"
                  />
                </div>
              )}

              <div className="hidden sm:block">
                <h4 className="text-sm font-bold hover:underline truncate w-32">
                  {currentTrack.title ||
                    "Untitled Track"}
                </h4>
                <p className="text-xs text-gray-400 truncate w-32">
                  {currentTrack.artist ||
                    "Unknown Artist"}
                </p>
              </div>
            </div>

            {/* CONTROLS */}
            <div className="flex-1 flex flex-col items-center justify-center max-w-2xl">
              <div className="flex items-center gap-4 mb-1">
                <button
                  type="button"
                  onClick={() =>
                    setShuffle(!shuffle)
                  }
                  className={`text-gray-400 hover:text-white ${
                    shuffle ? "text-blue-500" : ""
                  }`}
                >
                  <Shuffle
                    size={18}
                    fill={
                      shuffle
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>

                <button
                  type="button"
                  onClick={prevTrack}
                  className="text-gray-300 hover:text-white"
                >
                  <SkipBack
                    size={20}
                    fill="currentColor"
                  />
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-2 rounded-full bg-white text-black hover:scale-105 transition shadow-lg"
                >
                  {playing ? (
                    <Pause
                      size={18}
                      fill="currentColor"
                    />
                  ) : (
                    <Play
                      size={18}
                      className="ml-0.5"
                      fill="currentColor"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={nextTrack}
                  className="text-gray-300 hover:text-white"
                >
                  <SkipForward
                    size={20}
                    fill="currentColor"
                  />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRepeat(
                      repeat === "none"
                        ? "all"
                        : repeat === "all"
                        ? "one"
                        : "none"
                    )
                  }
                  className={`text-gray-400 hover:text-white ${
                    repeat !== "none"
                      ? "text-blue-500"
                      : ""
                  }`}
                >
                  {repeat === "one" ? (
                    <Repeat1
                      size={18}
                      fill="currentColor"
                    />
                  ) : (
                    <Repeat
                      size={18}
                      fill={
                        repeat === "all"
                          ? "currentColor"
                          : "none"
                      }
                    />
                  )}
                </button>
              </div>

              {/* PROGRESS */}
              <div className="w-full flex items-center gap-2 text-xs text-gray-400 font-mono">
                <span>{formatTime(progress)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={progress || 0}
                  onChange={(e) =>
                    seek(Number(e.target.value))
                  }
                  className="flex-1 h-1 bg-gray-700 rounded-full appearance-none cursor-pointer accent-blue-500"
                />
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* RIGHT CONTROLS */}
            <div className="flex items-center justify-end gap-3 w-1/4 min-w-max">
              <button
                type="button"
                onClick={() => {
                  favorites.includes(
                    currentTrack.id
                  )
                    ? removeFromFavorites(
                        currentTrack.id
                      )
                    : addToFavorites(
                        currentTrack.id
                      );
                }}
                className="hidden md:block text-gray-400 hover:text-white"
              >
                <Heart
                  size={20}
                  className={
                    favorites.includes(
                      currentTrack.id
                    )
                      ? "text-red-500 fill-red-500"
                      : ""
                  }
                  fill={
                    favorites.includes(
                      currentTrack.id
                    )
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>

              {/* VOLUME */}
              <div className="hidden md:flex items-center gap-2 w-24">
                <button
                  type="button"
                  onClick={() => changeVolume(0)}
                  className="text-gray-400 hover:text-white"
                >
                  {volume === 0 ? (
                    <VolumeX size={18} />
                  ) : volume < 0.5 ? (
                    <Volume1 size={18} />
                  ) : (
                    <Volume2 size={18} />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) =>
                    changeVolume(
                      Number(e.target.value)
                    )
                  }
                  className="flex-1 h-1 bg-gray-700 rounded-full appearance-none cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowFull(true)}
                className="text-gray-400 hover:text-white p-1"
              >
                <Maximize size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
