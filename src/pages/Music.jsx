import React, { useState, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMusicPlayer } from '../context/MusicPlayerContext';
import NowPlaying from '../components/NowPlaying';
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
} from "lucide-react";

// ─── Replace this with your actual auth hook/context ───
// Example: import { useAuth } from '../context/AuthContext';
const useAuth = () => {
  // TODO: Replace with real auth context
  // return { user: { role: 'musician' | 'listener', ... } };
  return {
    user: {
      role: 'musician', // Change to 'listener' to hide the upload button
    },
  };
};
// ──────────────────────────────────────────────────────

const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// ─── Bottom Nav Component ───
const BottomNav = () => {
  const location = useLocation();

  const navItems = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/shorts', label: 'Shorts', icon: Film },
    { to: '/lives', label: 'Lives', icon: Radio },
    { to: '/profile', label: 'Profile', icon: User },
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
                  ? 'text-blue-400'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 1.8}
                fill={isActive ? 'currentColor' : 'none'}
              />
              <span className={`text-[10px] font-medium ${isActive ? 'text-blue-400' : ''}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default function Music() {
  const { user } = useAuth();
  const isMusician = user?.role === 'musician';

  // Safely destructure with fallbacks
  const {
    tracks = [],
    currentTrack = null,
    playing = false,
    progress = 0,
    duration = 0,
    seek = () => {},
    volume = 1,
    changeVolume = () => {},
    shuffle = false,
    setShuffle = () => {},
    repeat = 'none',
    setRepeat = () => {},
    selectTrack = () => {},
    nextTrack = () => {},
    prevTrack = () => {},
    togglePlay = () => {},
    showFull = false,
    setShowFull = () => {},
    showMini = false,
    favorites = [],
    addToFavorites = () => {},
    removeFromFavorites = () => {},
  } = useMusicPlayer() || {};

  // UI State
  const [viewMode, setViewMode] = useState('grid');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGenre, setFilterGenre] = useState('all');
  const [sortBy, setSortBy] = useState('title');
  const [sortOrder, setSortOrder] = useState('asc');

  // Process Tracks (Filter & Sort)
  const processedTracks = useMemo(() => {
    let processed = [...tracks];

    if (searchQuery) {
      processed = processed.filter(
        (track) =>
          (track.title &&
            track.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (track.artist &&
            track.artist.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    if (filterGenre !== 'all') {
      processed = processed.filter((track) => track.genre === filterGenre);
    }

    processed.sort((a, b) => {
      let valA = a[sortBy];
      let valB = b[sortBy];
      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return processed;
  }, [tracks, searchQuery, filterGenre, sortBy, sortOrder]);

  const handleTrackClick = (clickedTrack) => {
    const originalIndex = tracks.findIndex((t) => t.id === clickedTrack.id);
    if (originalIndex !== -1) {
      selectTrack(originalIndex);
    }
  };

  const getGridColsClass =
    'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

  // Determine bottom padding based on what's visible
  const hasMiniPlayer = currentTrack && showMini && !showFull;
  const bottomPadding = hasMiniPlayer
    ? 'pb-[140px]' // mini player (~64px) + bottom nav (~64px) + gap
    : 'pb-20'; // just bottom nav

  // Render Fullscreen Overlay if active
  if (showFull) {
    return <NowPlaying />;
  }

  return (
    <div className={`min-h-screen bg-gray-900 text-white ${bottomPadding}`}>
      {/* Header */}
      <div className="sticky top-0 z-30 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 p-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            Music
          </h1>

          <div className="flex items-center gap-2">
            {/* ─── Musician-Only Upload Button ─── */}
            {isMusician && (
              <Link
                to="/uploadm"
                className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white text-sm font-medium rounded-lg transition-all duration-200 hover:scale-105 shadow-lg shadow-blue-500/20"
              >
                <Upload size={16} />
                <span className="hidden sm:inline">Upload</span>
              </Link>
            )}

            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              <Search size={20} />
            </button>
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              <Filter size={20} />
            </button>
            <button
              onClick={() => setShowSort(!showSort)}
              className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              <ArrowUpDown size={20} />
            </button>
            <button
              onClick={() =>
                setViewMode(viewMode === 'grid' ? 'list' : 'grid')
              }
              className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700 transition"
            >
              {viewMode === 'grid' ? (
                <List size={20} />
              ) : (
                <Grid size={20} />
              )}
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="relative mb-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <input
              type="text"
              placeholder="Search tracks or artists..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 bg-gray-800 rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500 transition"
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
              <Search size={18} />
            </div>
          </div>
        )}

        {(showFilter || showSort) && (
          <div className="flex flex-wrap gap-4 mb-2 animate-in fade-in slide-in-from-top-4 duration-300">
            {showFilter && (
              <select
                value={filterGenre}
                onChange={(e) => setFilterGenre(e.target.value)}
                className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none"
              >
                <option value="all">All Genres</option>
                <option value="electronic">Electronic</option>
                <option value="pop">Pop</option>
                <option value="hiphop">Hip Hop</option>
                <option value="rock">Rock</option>
                <option value="jazz">Jazz</option>
                <option value="classical">Classical</option>
              </select>
            )}
            {showSort && (
              <>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none"
                >
                  <option value="title">Title</option>
                  <option value="artist">Artist</option>
                  <option value="year">Year</option>
                  <option value="duration">Duration</option>
                </select>
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm focus:outline-none"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tracks Display */}
      <div className="p-6">
        {processedTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-20 text-gray-500">
            <MusicIcon size={48} className="mb-4 opacity-50" />
            <p>No tracks found.</p>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? `grid ${getGridColsClass} gap-6`
                : 'space-y-2'
            }
          >
            {processedTracks.map((track) => (
              <div
                key={track.id || track.url}
                onClick={() => handleTrackClick(track)}
                className={
                  viewMode === 'grid'
                    ? 'bg-gray-800 p-4 rounded-xl hover:bg-gray-750 cursor-pointer transition transform hover:-translate-y-1 group'
                    : 'bg-gray-800/50 hover:bg-gray-800 p-3 rounded-lg cursor-pointer transition flex items-center justify-between group'
                }
              >
                {viewMode === 'grid' ? (
                  <>
                    <div className="relative">
                      <img
                        src={
                          track.cover ||
                          track.thumbnail ||
                          'https://picsum.photos/200'
                        }
                        alt={track.title}
                        className="w-full aspect-square object-cover rounded-lg mb-3 bg-gray-700"
                      />
                      <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition bg-blue-600 rounded-full p-2 shadow-lg">
                        <Play
                          size={16}
                          fill="white"
                          className="ml-0.5"
                        />
                      </div>
                    </div>
                    <h3 className="font-semibold truncate">
                      {track.title || 'Untitled Track'}
                    </h3>
                    <p className="text-sm text-gray-400 truncate">
                      {track.artist || 'Unknown Artist'}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-4">
                      <div className="relative w-12 h-12">
                        <img
                          src={
                            track.cover ||
                            track.thumbnail ||
                            'https://picsum.photos/50'
                          }
                          alt={track.title}
                          className="w-full h-full object-cover rounded bg-gray-700"
                        />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition rounded">
                          <Play size={14} fill="white" />
                        </div>
                      </div>
                      <div>
                        <h3 className="font-semibold group-hover:text-blue-400 transition">
                          {track.title || 'Untitled Track'}
                        </h3>
                        <p className="text-sm text-gray-400">
                          {track.artist || 'Unknown Artist'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (favorites.includes(track.id))
                            removeFromFavorites(track.id);
                          else addToFavorites(track.id);
                        }}
                        className="p-1.5 hover:bg-gray-700 rounded-full transition"
                      >
                        <Heart
                          size={18}
                          className={
                            favorites.includes(track.id)
                              ? 'text-red-500 fill-red-500'
                              : 'text-gray-400'
                          }
                          fill={
                            favorites.includes(track.id)
                              ? 'currentColor'
                              : 'none'
                          }
                        />
                      </button>
                      <span className="text-xs text-gray-500 font-mono">
                        {formatTime(track.duration)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mini Player — sits above the bottom nav */}
      {currentTrack && showMini && !showFull && (
        <div className="fixed bottom-[60px] left-0 right-0 bg-gray-850 border-t border-gray-800 p-3 z-40 animate-in slide-in-from-bottom-4 duration-300">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            {/* Track Info */}
            <div
              className="flex items-center gap-3 w-1/4 min-w-max cursor-pointer"
              onClick={() => setShowFull(true)}
            >
              <img
                src={
                  currentTrack.cover ||
                  currentTrack.thumbnail ||
                  'https://picsum.photos/50'
                }
                alt="cover"
                className="w-12 h-12 rounded shadow-md bg-gray-700 object-cover"
              />
              <div className="hidden sm:block">
                <h4 className="text-sm font-bold hover:underline truncate w-32">
                  {currentTrack.title}
                </h4>
                <p className="text-xs text-gray-400 truncate w-32">
                  {currentTrack.artist}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex-1 flex flex-col items-center justify-center max-w-2xl">
              <div className="flex items-center gap-4 mb-1">
                <button
                  onClick={() => setShuffle(!shuffle)}
                  className={`text-gray-400 hover:text-white ${
                    shuffle ? 'text-blue-500' : ''
                  }`}
                >
                  <Shuffle
                    size={18}
                    fill={shuffle ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  onClick={prevTrack}
                  className="text-gray-300 hover:text-white"
                >
                  <SkipBack size={20} fill="currentColor" />
                </button>
                <button
                  onClick={togglePlay}
                  className="p-2 rounded-full bg-white text-black hover:scale-105 transition shadow-lg"
                >
                  {playing ? (
                    <Pause size={18} fill="currentColor" />
                  ) : (
                    <Play
                      size={18}
                      className="ml-0.5"
                      fill="currentColor"
                    />
                  )}
                </button>
                <button
                  onClick={nextTrack}
                  className="text-gray-300 hover:text-white"
                >
                  <SkipForward size={20} fill="currentColor" />
                </button>
                <button
                  onClick={() =>
                    setRepeat(
                      repeat === 'none'
                        ? 'all'
                        : repeat === 'all'
                          ? 'one'
                          : 'none'
                    )
                  }
                  className={`text-gray-400 hover:text-white ${
                    repeat !== 'none' ? 'text-blue-500' : ''
                  }`}
                >
                  {repeat === 'one' ? (
                    <Repeat1 size={18} fill="currentColor" />
                  ) : (
                    <Repeat
                      size={18}
                      fill={repeat === 'all' ? 'currentColor' : 'none'}
                    />
                  )}
                </button>
              </div>
              <div className="w-full flex items-center gap-2 text-xs text-gray-400 font-mono">
                <span>{formatTime(progress)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={progress}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="flex-1 h-1 bg-gray-700 rounded-full appearance-none cursor-pointer accent-blue-500"
                />
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Extra Actions */}
            <div className="flex items-center justify-end gap-3 w-1/4 min-w-max">
              <button
                onClick={() => {
                  if (favorites.includes(currentTrack.id))
                    removeFromFavorites(currentTrack.id);
                  else addToFavorites(currentTrack.id);
                }}
                className="hidden md:block text-gray-400 hover:text-white"
              >
                <Heart
                  size={20}
                  className={
                    favorites.includes(currentTrack.id)
                      ? 'text-red-500 fill-red-500'
                      : ''
                  }
                  fill={
                    favorites.includes(currentTrack.id)
                      ? 'currentColor'
                      : 'none'
                  }
                />
              </button>

              <div className="hidden md:flex items-center gap-2 w-24">
                <button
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
                  onChange={(e) => changeVolume(Number(e.target.value))}
                  className="flex-1 h-1 bg-gray-700 rounded-full appearance-none cursor-pointer"
                />
              </div>

              <button
                onClick={() => setShowFull(true)}
                className="text-gray-400 hover:text-white p-1"
              >
                <Maximize size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Bottom Navigation ─── */}
      <BottomNav />
    </div>
  );
}
