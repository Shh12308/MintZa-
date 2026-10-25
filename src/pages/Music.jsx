
import React, { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import NowPlaying from "../components/NowPlaying";
import {
  Home,
  Search,
  Library,
  Plus,
  Heart,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ListMusic,
  Upload,
  MoreHorizontal,
  Clock3,
  Music2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  X,
} from "lucide-react";

const formatTime = (seconds) => {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n < 0) return "0:00";
  return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
};

const artwork = (track) => track?.cover || track?.thumbnail || "";

const NavItem = ({ to, icon: Icon, children, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-4 rounded-md px-3 py-3 text-sm font-semibold transition ${
      active
        ? "bg-[#282828] text-white"
        : "text-[#b3b3b3] hover:text-white"
    }`}
  >
    <Icon size={23} strokeWidth={2.2} />
    {children}
  </Link>
);

function Cover({ track, className = "" }) {
  return artwork(track) ? (
    <img
      src={artwork(track)}
      alt={`${track?.title || "Track"} artwork`}
      loading="lazy"
      className={`object-cover ${className}`}
    />
  ) : (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-[#282828] to-[#121212] ${className}`}
    >
      <Music2 className="text-[#777]" size={34} />
    </div>
  );
}

function BottomNav() {
  const location = useLocation();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-[#282828] bg-[#090909] px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-3 md:hidden">
      {[
        { to: "/", label: "Home", icon: Home },
        { to: "/music", label: "Search", icon: Search },
        { to: "/music", label: "Your Library", icon: Library },
      ].map(({ to, label, icon: Icon }, i) => (
        <Link
          key={label}
          to={to}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            i === 2 || location.pathname === to
              ? "text-white"
              : "text-[#b3b3b3]"
          }`}
        >
          <Icon size={23} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function TrackRow({
  track,
  index,
  currentTrack,
  playing,
  favorite,
  onPlay,
  onFavorite,
}) {
  const current = currentTrack?.id === track.id;

  return (
    <div
      onClick={onPlay}
      className="group grid grid-cols-[30px_minmax(0,1fr)_50px] items-center gap-3 rounded-md px-3 py-2 hover:bg-white/10 sm:grid-cols-[30px_minmax(0,1fr)_minmax(70px,0.7fr)_70px] md:gap-4"
    >
      <div className="flex justify-center text-sm text-[#b3b3b3]">
        <span className={`${current ? "hidden" : "group-hover:hidden"}`}>
          {index + 1}
        </span>
        <span className={`${current ? "" : "hidden group-hover:block"}`}>
          <Play size={16} fill="currentColor" />
        </span>
        {current && playing && (
          <span className="text-[#1ed760]">
            <Music2 size={17} />
          </span>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-3">
        <Cover
          track={track}
          className="h-11 w-11 shrink-0 rounded-sm"
        />
        <div className="min-w-0">
          <p
            className={`truncate text-sm font-medium ${
              current ? "text-[#1ed760]" : "text-white"
            }`}
          >
            {track.title || "Untitled Track"}
          </p>
          <p className="truncate text-sm text-[#b3b3b3]">
            {track.artist || "Unknown Artist"}
          </p>
        </div>
      </div>

      <div className="hidden truncate text-sm text-[#b3b3b3] sm:block">
        {track.album || track.genre || "Single"}
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          title={favorite ? "Remove from liked songs" : "Like track"}
          onClick={(e) => {
            e.stopPropagation();
            onFavorite();
          }}
          className={`transition ${
            favorite
              ? "text-[#1ed760]"
              : "text-transparent group-hover:text-[#b3b3b3] hover:!text-white"
          }`}
        >
          <Heart size={17} fill={favorite ? "currentColor" : "none"} />
        </button>
        <span className="text-xs tabular-nums text-[#b3b3b3]">
          {formatTime(track.duration)}
        </span>
      </div>
    </div>
  );
}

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

  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("list");
  const [likedOnly, setLikedOnly] = useState(false);

  const allTracks = Array.isArray(tracks) ? tracks : [];
  const favoriteIds = Array.isArray(favorites) ? favorites : [];
  const isFavorite = (id) => favoriteIds.includes(id);

  const filteredTracks = useMemo(() => {
    let result = [...allTracks];
    const query = searchQuery.trim().toLowerCase();

    if (query) {
      result = result.filter((track) =>
        [track.title, track.artist, track.album, track.genre]
          .some((value) => String(value || "").toLowerCase().includes(query))
      );
    }

    if (filter !== "all") {
      result = result.filter(
        (track) =>
          String(track.genre || "").toLowerCase() === filter
      );
    }

    if (likedOnly) {
      result = result.filter((track) => favoriteIds.includes(track.id));
    }

    result.sort((a, b) => {
      const av = a?.[sortBy] ?? "";
      const bv = b?.[sortBy] ?? "";
      const result = typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv), undefined, {
            numeric: true,
            sensitivity: "base",
          });

      return result;
    });

    return result;
  }, [allTracks, searchQuery, filter, sortBy, likedOnly, favoriteIds]);

  const genres = useMemo(
    () => [...new Set(
      allTracks.map((track) => String(track.genre || "").trim()).filter(Boolean)
    )].sort(),
    [allTracks]
  );

  const playTrack = (track) => {
    const index = allTracks.findIndex((item) => item.id === track.id);
    if (index !== -1) handleTrackSelect?.(track, index);
  };

  const toggleFavorite = (id) => {
    if (isFavorite(id)) removeFromFavorites?.(id);
    else addToFavorites?.(id);
  };

  if (showFull) return <NowPlaying />;

  const currentDuration = Number(duration) || Number(currentTrack?.duration) || 0;
  const currentProgress = Number(progress) || 0;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Main app layout */}
      <div className="flex gap-2 p-2 pb-40 md:h-[calc(100dvh-100px)] md:pb-0">
        {/* Desktop sidebar */}
        <aside className="hidden w-[245px] shrink-0 flex-col gap-2 md:flex">
          <div className="rounded-lg bg-[#121212] p-3">
            <Link
              to="/"
              className="mb-5 flex items-center gap-2 px-3 py-3 text-lg font-black tracking-tight"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1ed760] text-black">
                <Music2 size={21} />
              </span>
              <span>Spotify<span className="text-[#1ed760]">.</span></span>
            </Link>

            <NavItem to="/" icon={Home} active={location.pathname === "/"}>
              Home
            </NavItem>
            <button
              type="button"
              onClick={() => document.getElementById("music-search")?.focus()}
              className="flex w-full items-center gap-4 rounded-md px-3 py-3 text-sm font-semibold text-[#b3b3b3] transition hover:text-white"
            >
              <Search size={23} />
              Search
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto rounded-lg bg-[#121212] p-3">
            <div className="flex items-center justify-between px-3 py-3">
              <button
                type="button"
                onClick={() => {
                  setLikedOnly(false);
                  setSearchQuery("");
                  setFilter("all");
                }}
                className="flex items-center gap-3 text-sm font-semibold text-[#b3b3b3] transition hover:text-white"
              >
                <Library size={23} />
                Your Library
              </button>
              <Link
                to="/uploadm"
                title="Upload music"
                className="rounded-full p-2 text-[#b3b3b3] hover:bg-[#282828] hover:text-white"
              >
                <Plus size={20} />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setLikedOnly(!likedOnly)}
              className={`mt-3 flex w-full items-center gap-3 rounded-md p-3 text-left transition ${
                likedOnly ? "bg-[#282828]" : "hover:bg-[#202020]"
              }`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-indigo-700 to-[#b8e4d0]">
                <Heart size={23} fill="white" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  Liked Songs
                </span>
                <span className="text-xs text-[#b3b3b3]">
                  Playlist · {favoriteIds.length} songs
                </span>
              </span>
            </button>

            <p className="px-3 pb-2 pt-6 text-xs text-[#777]">
              YOUR MUSIC
            </p>

            {allTracks.slice(0, 12).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track)}
                className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-[#202020]"
              >
                <Cover
                  track={track}
                  className="h-10 w-10 shrink-0 rounded"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm">
                    {track.title || "Untitled Track"}
                  </span>
                  <span className="block truncate text-xs text-[#b3b3b3]">
                    {track.artist || "Unknown Artist"}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 overflow-y-auto rounded-lg bg-[#121212] md:rounded-lg">
          <header className="sticky top-0 z-20 bg-[#121212]/90 px-4 pb-4 pt-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="hidden items-center gap-2 md:flex">
                <button
                  type="button"
                  onClick={() => window.history.back()}
                  className="rounded-full bg-black/60 p-2 text-[#b3b3b3] hover:text-white"
                  aria-label="Go back"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => window.history.forward()}
                  className="rounded-full bg-black/60 p-2 text-[#b3b3b3] hover:text-white"
                  aria-label="Go forward"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              <div className="flex min-w-0 flex-1 items-center gap-2 md:max-w-xl">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={20}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#b3b3b3]"
                  />
                  <input
                    id="music-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What do you want to play?"
                    className="w-full rounded-full border border-transparent bg-[#242424] py-3 pl-11 pr-10 text-sm text-white outline-none transition placeholder:text-[#b3b3b3] hover:bg-[#2a2a2a] focus:border-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#b3b3b3] hover:text-white"
                      aria-label="Clear search"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              </div>

              <Link
                to="/uploadm"
                className="flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-bold text-black transition hover:scale-105"
              >
                <Upload size={16} />
                <span className="hidden sm:inline">Upload</span>
              </Link>
            </div>
          </header>

          <div className="px-4 pb-8 sm:px-6">
            {/* Greeting */}
            <section className="mb-7">
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                {likedOnly ? "Liked Songs" : "Your music"}
              </h1>
              <p className="mt-2 text-sm text-[#b3b3b3]">
                {filteredTracks.length}{" "}
                {filteredTracks.length === 1 ? "song" : "songs"} in your library
              </p>
            </section>

            {/* Quick access cards */}
            {!searchQuery && filter === "all" && !likedOnly && (
              <section className="mb-8 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setLikedOnly(true)}
                  className="group flex min-w-0 items-center gap-3 overflow-hidden rounded-md bg-[#242424] text-left transition hover:bg-[#333]"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-gradient-to-br from-indigo-700 to-[#b8e4d0]">
                    <Heart size={27} fill="white" />
                  </div>
                  <span className="truncate pr-3 text-sm font-bold">
                    Liked Songs
                  </span>
                  <span className="ml-auto mr-4 opacity-0 transition group-hover:opacity-100">
                    <Play size={20} fill="white" />
                  </span>
                </button>

                <Link
                  to="/uploadm"
                  className="group flex min-w-0 items-center gap-3 overflow-hidden rounded-md bg-[#242424] transition hover:bg-[#333]"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-[#282828]">
                    <Plus size={27} />
                  </div>
                  <span className="text-sm font-bold">Add your music</span>
                  <span className="ml-auto mr-4 opacity-0 transition group-hover:opacity-100">
                    <Upload size={20} />
                  </span>
                </Link>
              </section>
            )}

            {/* Filters and sort */}
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setLikedOnly(false);
                }}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === "all" && !likedOnly
                    ? "bg-white text-black"
                    : "bg-[#242424] hover:bg-[#333]"
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => setLikedOnly(!likedOnly)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  likedOnly
                    ? "bg-white text-black"
                    : "bg-[#242424] hover:bg-[#333]"
                }`}
              >
                Liked
              </button>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter by genre"
                className="max-w-[145px] rounded-full border-0 bg-[#242424] px-3 py-2 text-sm text-white outline-none hover:bg-[#333]"
              >
                <option value="all">All genres</option>
                {genres.map((genre) => (
                  <option key={genre} value={genre.toLowerCase()}>
                    {genre}
                  </option>
                ))}
              </select>

              <div className="ml-auto flex items-center gap-2">
                <label className="hidden text-xs text-[#b3b3b3] sm:block">
                  Sort by
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort tracks"
                  className="max-w-[135px] rounded-full bg-[#242424] px-3 py-2 text-sm text-white outline-none hover:bg-[#333]"
                >
                  <option value="title">Title</option>
                  <option value="artist">Artist</option>
                  <option value="createdat">Date added</option>
                  <option value="duration">Duration</option>
                </select>

                <button
                  type="button"
                  onClick={() => setView(view === "list" ? "grid" : "list")}
                  title={view === "list" ? "Show album grid" : "Show track list"}
                  className="rounded-full p-2 text-[#b3b3b3] hover:bg-[#282828] hover:text-white"
                >
                  {view === "list" ? <ListMusic size={20} /> : <Library size={20} />}
                </button>
              </div>
            </div>

            {/* Track section */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xl font-bold">
                  {likedOnly ? "Your liked songs" : "All tracks"}
                </h2>
                {loading && (
                  <span className="text-xs text-[#b3b3b3]">Loading…</span>
                )}
              </div>

              {loading ? (
                <div className="flex min-h-60 flex-col items-center justify-center gap-3 text-[#b3b3b3]">
                  <RefreshCw size={28} className="animate-spin text-[#1ed760]" />
                  <p>Loading your music…</p>
                </div>
              ) : error ? (
                <div className="flex min-h-60 flex-col items-center justify-center gap-3 text-center">
                  <AlertCircle size={36} className="text-red-400" />
                  <p className="font-semibold">Couldn't load your music</p>
                  <p className="max-w-md text-sm text-[#b3b3b3]">{error}</p>
                  <button
                    type="button"
                    onClick={fetchTracks}
                    className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black hover:scale-105"
                  >
                    Try again
                  </button>
                </div>
              ) : filteredTracks.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center text-center">
                  <div className="mb-4 rounded-full bg-[#242424] p-5">
                    <Music2 size={32} className="text-[#b3b3b3]" />
                  </div>
                  <h3 className="text-lg font-bold">Nothing here yet</h3>
                  <p className="mt-2 max-w-sm text-sm text-[#b3b3b3]">
                    {searchQuery || filter !== "all" || likedOnly
                      ? "Try a different search or change your filters."
                      : "Upload your first track to start building your library."}
                  </p>
                  {searchQuery || filter !== "all" || likedOnly ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setFilter("all");
                        setLikedOnly(false);
                      }}
                      className="mt-5 rounded-full bg-white px-5 py-2 text-sm font-bold text-black hover:scale-105"
                    >
                      Clear filters
                    </button>
                  ) : (
                    <Link
                      to="/uploadm"
                      className="mt-5 rounded-full bg-[#1ed760] px-5 py-2.5 text-sm font-bold text-black hover:scale-105"
                    >
                      Upload music
                    </Link>
                  )}
                </div>
              ) : view === "grid" ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                  {filteredTracks.map((track) => {
                    const current = currentTrack?.id === track.id;

                    return (
                      <article
                        key={track.id}
                        onDoubleClick={() => playTrack(track)}
                        className={`group min-w-0 cursor-pointer rounded-md p-3 transition hover:bg-[#1f1f1f] ${
                          current ? "bg-[#1b1b1b]" : ""
                        }`}
                      >
                        <div className="relative mb-3 aspect-square overflow-hidden rounded-md bg-[#282828] shadow-lg">
                          <Cover track={track} className="h-full w-full" />

                          <button
                            type="button"
                            onClick={() => playTrack(track)}
                            aria-label={`Play ${track.title || "track"}`}
                            className="absolute bottom-2 right-2 flex h-12 w-12 translate-y-2 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-0 shadow-xl transition duration-200 hover:scale-105 hover:bg-[#3be477] group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
                          >
                            {current && playing ? (
                              <Pause size={23} fill="currentColor" />
                            ) : (
                              <Play size={23} fill="currentColor" className="ml-0.5" />
                            )}
                          </button>
                        </div>

                        <p
                          className={`truncate text-sm font-bold ${
                            current ? "text-[#1ed760]" : ""
                          }`}
                        >
                          {track.title || "Untitled Track"}
                        </p>
                        <p className="mt-1 truncate text-sm text-[#b3b3b3]">
                          {track.artist || "Unknown Artist"}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-[#777]">
                            {track.genre || "Single"}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(track.id)}
                            aria-label={isFavorite(track.id) ? "Unlike track" : "Like track"}
                            className={`shrink-0 ${
                              isFavorite(track.id)
                                ? "text-[#1ed760]"
                                : "text-[#777] hover:text-white"
                            }`}
                          >
                            <Heart
                              size={17}
                              fill={isFavorite(track.id) ? "currentColor" : "none"}
                            />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div>
                  <div className="mb-2 grid grid-cols-[30px_minmax(0,1fr)_50px] gap-3 border-b border-white/10 px-3 py-2 text-xs text-[#b3b3b3] sm:grid-cols-[30px_minmax(0,1fr)_minmax(70px,0.7fr)_70px] md:gap-4">
                    <span>#</span>
                    <span>Title</span>
                    <span className="hidden sm:block">Album / Genre</span>
                    <span className="flex justify-end">
                      <Clock3 size={16} />
                    </span>
                  </div>
                  {filteredTracks.map((track, index) => (
                    <TrackRow
                      key={track.id || `${track.title}-${index}`}
                      track={track}
                      index={index}
                      currentTrack={currentTrack}
                      playing={playing}
                      favorite={isFavorite(track.id)}
                      onPlay={() => playTrack(track)}
                      onFavorite={() => toggleFavorite(track.id)}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* Persistent Spotify-style player */}
      {currentTrack && (
        <footer className="fixed inset-x-0 bottom-[58px] z-40 border-t border-[#282828] bg-[#090909] px-3 py-3 md:bottom-0 md:px-4 md:py-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(0,1fr)_minmax(180px,1.4fr)_minmax(100px,1fr)]">
            {/* Track info */}
            <button
              type="button"
              onClick={() => setShowFull(true)}
              className="flex min-w-0 items-center gap-3 text-left"
            >
              <Cover
                track={currentTrack}
                className="h-12 w-12 shrink-0 rounded-sm md:h-14 md:w-14"
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold hover:underline">
                  {currentTrack.title || "Untitled Track"}
                </span>
                <span className="block truncate text-xs text-[#b3b3b3]">
                  {currentTrack.artist || "Unknown Artist"}
                </span>
              </span>
            </button>

            {/* Playback controls */}
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={() => setShuffle(!shuffle)}
                  title="Shuffle"
                  className={`hidden sm:block ${
                    shuffle ? "text-[#1ed760]" : "text-[#b3b3b3] hover:text-white"
                  }`}
                >
                  <Shuffle size={17} />
                </button>
                <button
                  type="button"
                  onClick={prevTrack}
                  title="Previous track"
                  className="text-[#b3b3b3] hover:text-white"
                >
                  <SkipBack size={21} fill="currentColor" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  title={playing ? "Pause" : "Play"}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                >
                  {playing ? (
                    <Pause size={20} fill="currentColor" />
                  ) : (
                    <Play size={20} fill="currentColor" className="ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  title="Next track"
                  className="text-[#b3b3b3] hover:text-white"
                >
                  <SkipForward size={21} fill="currentColor" />
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat(!repeat)}
                  title="Repeat"
                  className={`hidden sm:block ${
                    repeat ? "text-[#1ed760]" : "text-[#b3b3b3] hover:text-white"
                  }`}
                >
                  {repeat === "one" ? <Repeat1 size={17} /> : <Repeat size={17} />}
                </button>
              </div>

              <div className="mt-2 hidden w-full max-w-xl items-center gap-2 sm:flex">
                <span className="w-9 text-right text-[10px] tabular-nums text-[#b3b3b3]">
                  {formatTime(currentProgress)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={currentDuration || 100}
                  value={Math.min(currentProgress, currentDuration || 100)}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Track progress"
                  className="h-1 min-w-0 flex-1 cursor-pointer accent-white hover:accent-[#1ed760]"
                />
                <span className="w-9 text-[10px] tabular-nums text-[#b3b3b3]">
                  {formatTime(currentDuration)}
                </span>
              </div>
            </div>

            {/* Volume / full player */}
            <div className="hidden items-center justify-end gap-3 md:flex">
              <button
                type="button"
                onClick={() => setShowFull(true)}
                title="Open full player"
                className="text-[#b3b3b3] hover:text-white"
              >
                <MoreHorizontal size={21} />
              </button>
              <button
                type="button"
                onClick={() => changeVolume(volume > 0 ? 0 : 0.7)}
                title={volume > 0 ? "Mute" : "Unmute"}
                className="text-[#b3b3b3] hover:text-white"
              >
                {volume > 0 ? <Volume2 size={19} /> : <VolumeX size={19} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume ?? 0.7}
                onChange={(e) => changeVolume(Number(e.target.value))}
                aria-label="Volume"
                className="w-24 cursor-pointer accent-white hover:accent-[#1ed760]"
              />
            </div>
          </div>

          {/* Mobile progress */}
          <div className="mt-2 flex items-center gap-2 sm:hidden">
            <span className="text-[10px] text-[#b3b3b3]">
              {formatTime(currentProgress)}
            </span>
            <input
              type="range"
              min={0}
              max={currentDuration || 100}
              value={Math.min(currentProgress, currentDuration || 100)}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Track progress"
              className="h-1 min-w-0 flex-1 cursor-pointer accent-[#1ed760]"
            />
            <span className="text-[10px] text-[#b3b3b3]">
              {formatTime(currentDuration)}
            </span>
          </div>
        </footer>
      )}

      <BottomNav />
    </div>
  );
}
