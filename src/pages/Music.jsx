import React, { useState, useMemo, useCallback } from 'react';
import { useMusicPlayer } from '../context/MusicPlayerContext';
import NowPlayingPage from '../components/NowPlayingPage';
import { 
    SearchIcon, FilterIcon, SortIcon, ListIcon, GridIcon, 
    FullscreenIcon, PlayIcon, PauseIcon, PrevIcon, NextIcon, 
    ShuffleOffIcon, ShuffleOnIcon, RepeatIcon, RepeatAllIcon, RepeatOneIcon,
    MuteIcon, LowVolumeIcon, HighVolumeIcon, HeartOutlineIcon, HeartFilledIcon
} from '../components/Icons';

const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function Music() {
  // Safely destructure with fallback object and default values to prevent crash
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
  const [favorites, setFavorites] = useState([]); // Local UI state for hearts

  // Process Tracks (Filter & Sort)
  const processedTracks = useMemo(() => {
    let processed = [...tracks];

    // Filter
    if (searchQuery) {
      processed = processed.filter(track => 
        (track.title && track.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (track.artist && track.artist.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    
    if (filterGenre !== 'all') {
      processed = processed.filter(track => track.genre === filterGenre);
    }

    // Sort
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

  const toggleFavorite = (id) => {
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
    );
  };

  const getGridColsClass = () => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

  // If Fullscreen is active, render the NowPlayingPage (overlay)
  if (showFull) {
    return <NowPlayingPage />;
  }

  // Otherwise render the Library Page
  return (
    <div className="min-h-screen bg-gray-900 text-white transition-opacity duration-300">
        {/* Header */}
        <div className="sticky top-0 z-30 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 p-6 pb-4">
            <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Music</h1>
            <div className="flex items-center gap-2">
                <button onClick={() => setShowSearch(!showSearch)} className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700"><SearchIcon /></button>
                <button onClick={() => setShowFilter(!showFilter)} className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700"><FilterIcon /></button>
                <button onClick={() => setShowSort(!showSort)} className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700"><SortIcon /></button>
                <button onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")} className="p-2 bg-gray-800 rounded-lg hover:bg-gray-700">
                {viewMode === "grid" ? <ListIcon /> : <GridIcon />}
                </button>
            </div>
            </div>

            {showSearch && (
            <div className="relative mb-4 fade-in">
                <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 pl-10 bg-gray-800 rounded-lg border border-gray-700 focus:outline-none focus:border-blue-500"
                />
                <div className="absolute left-3 top-2.5 text-gray-400"><SearchIcon /></div>
            </div>
            )}

            {(showFilter || showSort) && (
            <div className="flex flex-wrap gap-4 mb-2 fade-in">
                {showFilter && (
                <select value={filterGenre} onChange={(e) => setFilterGenre(e.target.value)} className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm">
                    <option value="all">All Genres</option>
                    <option value="electronic">Electronic</option>
                    <option value="pop">Pop</option>
                    <option value="jazz">Jazz</option>
                    <option value="folk">Folk</option>
                    <option value="rock">Rock</option>
                </select>
                )}
                {showSort && (
                <>
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm">
                    <option value="title">Title</option>
                    <option value="artist">Artist</option>
                    <option value="year">Year</option>
                    </select>
                    <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm">
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                    </select>
                </>
                )}
            </div>
            )}
        </div>

        {/* Tracks Display */}
        <div className={`p-6 pb-32 ${showFull ? 'hidden' : 'block'}`}>
            {processedTracks.length === 0 ? (
            <div className="text-center text-gray-500 mt-10">No tracks found.</div>
            ) : (
            <div className={viewMode === "grid" ? 
                `grid ${getGridColsClass()} gap-6` : 
                "space-y-2"}>
                {processedTracks.map((track) => (
                <div
                    key={track.id || track.url}
                    onClick={() => selectTrack(tracks.indexOf(track))}
                    className={viewMode === "grid" ? 
                    "bg-gray-800 p-4 rounded-xl hover:bg-gray-750 cursor-pointer transition transform hover:-translate-y-1 group" :
                    "bg-gray-800/50 hover:bg-gray-800 p-3 rounded-lg cursor-pointer transition flex items-center justify-between group"
                    }
                >
                    {viewMode === "grid" ? (
                    <>
                        <div className="relative">
                        <img src={track.cover || track.thumbnail} alt={track.title} className="w-full aspect-square object-cover rounded-lg mb-3 bg-gray-700" />
                        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition bg-blue-500 rounded-full p-2">
                            <PlayIcon />
                        </div>
                        </div>
                        <h3 className="font-semibold truncate">{track.title}</h3>
                        <p className="text-sm text-gray-400 truncate">{track.artist}</p>
                    </>
                    ) : (
                    <>
                        <div className="flex items-center gap-4">
                        <img src={track.cover || track.thumbnail} alt={track.title} className="w-12 h-12 object-cover rounded bg-gray-700" />
                        <div>
                            <h3 className="font-semibold group-hover:text-blue-400">{track.title}</h3>
                            <p className="text-sm text-gray-400">{track.artist}</p>
                        </div>
                        </div>
                        <div className="flex items-center gap-2">
                             <button onClick={(e) => { e.stopPropagation(); toggleFavorite(track.id); }} className="p-1 hover:bg-gray-700">
                                {favorites.includes(track.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                            </button>
                            <span className="text-xs text-gray-500 font-mono">{formatTime(track.duration)}</span>
                        </div>
                    </>
                    )}
                </div>
                ))}
            </div>
            )}
        </div>

        {/* Mini Player */}
        {currentTrack && showMini && !showFull && (
            <div className="fixed bottom-0 left-0 right-0 bg-gray-850 border-t border-gray-800 p-3 z-40 fade-in">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                
                {/* Track Info */}
                <div className="flex items-center gap-3 w-1/4 min-w-max cursor-pointer" onClick={() => setShowFull(true)}>
                <img src={currentTrack.cover || currentTrack.thumbnail} alt="cover" className="w-12 h-12 rounded shadow-md bg-gray-700" />
                <div className="hidden sm:block">
                    <h4 className="text-sm font-bold hover:underline">{currentTrack.title}</h4>
                    <p className="text-xs text-gray-400">{currentTrack.artist}</p>
                </div>
                </div>

                {/* Controls */}
                <div className="flex-1 flex flex-col items-center justify-center max-w-2xl">
                <div className="flex items-center gap-4 mb-1">
                    <button onClick={() => setShuffle(!shuffle)} className={`text-gray-400 hover:text-white ${shuffle ? "text-blue-500" : ""}`}>
                    {shuffle ? <ShuffleOnIcon /> : <ShuffleOffIcon />}
                    </button>
                    <button onClick={prevTrack} className="text-gray-300 hover:text-white"><PrevIcon /></button>
                    <button onClick={togglePlay} className="p-2 rounded-full bg-white text-black hover:scale-105 transition">
                    {playing ? <PauseIcon /> : <PlayIcon />}
                    </button>
                    <button onClick={nextTrack} className="text-gray-300 hover:text-white"><NextIcon /></button>
                    <button onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")} className={`text-gray-400 hover:text-white ${repeat !== "none" ? "text-blue-500" : ""}`}>
                    {repeat === "one" ? <RepeatOneIcon /> : repeat === "all" ? <RepeatAllIcon /> : <RepeatIcon />}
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
                <div className="hidden md:flex items-center gap-2 w-24">
                    <button onClick={() => changeVolume(0)} className="text-gray-400 hover:text-white">
                    {volume === 0 ? <MuteIcon /> : volume < 0.5 ? <LowVolumeIcon /> : <HighVolumeIcon />}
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

                <button onClick={() => setShowFull(true)} className="text-gray-400 hover:text-white p-1">
                    <FullscreenIcon />
                </button>
                </div>
            </div>
            </div>
        )}
    </div>
  );
}
