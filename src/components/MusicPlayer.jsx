// src/components/MusicPlayer.js
import React, { useState, useMemo } from 'react';
import { useMusicPlayer } from '../context/MusicPlayerContext';
import { 
    SearchIcon, FilterIcon, SortIcon, ListIcon, GridIcon, 
    FullscreenIcon, HeartOutlineIcon, HeartFilledIcon, 
    PlayIcon, PauseIcon, PrevIcon, NextIcon, 
    ShuffleOffIcon, ShuffleOnIcon, RepeatIcon, RepeatAllIcon, RepeatOneIcon,
    MuteIcon, LowVolumeIcon, HighVolumeIcon 
} from './Icons';

const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function MusicPlayer() {
  const {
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
    removeFromFavorites
  } = useMusicPlayer();

  const [viewMode, setViewMode] = useState('grid');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGenre, setFilterGenre] = useState('all');
  const [sortBy, setSortBy] = useState('title');
  const [sortOrder, setSortOrder] = useState('asc');

  // Filter and Sort Logic
  const filteredTracks = tracks.filter(track => {
    const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          track.artist.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesGenre = filterGenre === 'all' || track.genre === filterGenre;
    return matchesSearch && matchesGenre;
  });

  const sortedTracks = [...filteredTracks].sort((a, b) => {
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

  const getGridColsClass = () => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

  return (
    <div className={`min-h-screen bg-gray-900 text-white transition-all duration-300 ${showFull ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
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
            <div className="relative mb-4">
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
            <div className="flex flex-wrap gap-4 mb-2">
                {showFilter && (
                <select
                    value={filterGenre}
                    onChange={(e) => setFilterGenre(e.target.value)}
                    className="px-3 py-1.5 bg-gray-800 rounded-lg border border-gray-700 text-sm"
                >
                    <option value="all">All Genres</option>
                    <option value="electronic">Electronic</option>
                    <option value="pop">Pop</option>
                    <option value="jazz">Jazz</option>
                    <option value="folk">Folk</option>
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
            {sortedTracks.length === 0 ? (
            <div className="text-center text-gray-500 mt-10">No tracks found.</div>
            ) : (
            <div className={viewMode === "grid" ? 
                `grid ${getGridColsClass()} gap-6` : 
                "space-y-2"}>
                {sortedTracks.map((track) => (
                <div
                    key={track.id}
                    onClick={() => handleTrackSelect(track, tracks.indexOf(track))}
                    className={viewMode === "grid" ? 
                    "bg-gray-800 p-4 rounded-xl hover:bg-gray-750 cursor-pointer transition transform hover:-translate-y-1 group" :
                    "bg-gray-800/50 hover:bg-gray-800 p-3 rounded-lg cursor-pointer transition flex items-center justify-between group"
                    }
                >
                    {viewMode === "grid" ? (
                    <>
                        <div className="relative">
                        <img src={track.cover} alt={track.title} className="w-full aspect-square object-cover rounded-lg mb-3" />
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
                        <img src={track.cover} alt={track.title} className="w-12 h-12 object-cover rounded bg-gray-700" />
                        <div>
                            <h3 className="font-semibold group-hover:text-blue-400">{track.title}</h3>
                            <p className="text-sm text-gray-400">{track.artist}</p>
                        </div>
                        </div>
                        <span className="text-xs text-gray-500 font-mono">{formatTime(track.duration)}</span>
                    </>
                    )}
                </div>
                ))}
            </div>
            )}
        </div>

        {/* Mini Player */}
        {currentTrack && !showFull && (
            <div className="fixed bottom-0 left-0 right-0 bg-gray-850 border-t border-gray-800 p-3 z-40">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                
                {/* Track Info */}
                <div className="flex items-center gap-3 w-1/4 min-w-max cursor-pointer" onClick={() => setShowFull(true)}>
                <img src={currentTrack.cover} alt="cover" className="w-12 h-12 rounded shadow-md" />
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
                <button 
                    onClick={() => {
                    if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id);
                    else addToFavorites(currentTrack.id);
                    }}
                    className={`hidden md:block ${favorites.includes(currentTrack.id) ? "text-red-500" : "text-gray-400 hover:text-white"}`}
                >
                    {favorites.includes(currentTrack.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
                </button>
                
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
