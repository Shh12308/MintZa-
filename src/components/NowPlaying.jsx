import React, { useState, useRef } from "react";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { 
  Minimize, Play, Pause, SkipBack, SkipForward, 
  Shuffle, Repeat, Repeat1, Heart, MoreHorizontal,
  Volume2, VolumeX, Volume1 
} from "lucide-react";

export default function NowPlaying() {
  const {
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    prevTrack,
    progress,
    duration,
    seek,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    volume,
    changeVolume,
    favorites,
    addToFavorites,
    removeFromFavorites,
    setShowFull // We use context to close this modal
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  if (!currentTrack) return null;

  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);
  
  const handleTouchEnd = () => {
    if (touchStartY === null || touchEndY === null) return;
    const diff = touchStartY - touchEndY;
    if (diff > 50) nextTrack(); // swipe up → next
    else if (diff < -50) prevTrack(); // swipe down → prev
    setTouchStartY(null);
    setTouchEndY(null);
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-50"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Blurred Background */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-40"
        style={{ backgroundImage: `url(${currentTrack.cover || currentTrack.thumbnail})` }}
      />

      {/* Close Button */}
      <button
        className="absolute top-6 left-4 z-10 p-2 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700 transition"
        onClick={() => setShowFull(false)}
      >
        <Minimize size={24} />
      </button>

      <div className="z-10 w-full h-full flex flex-col p-6 max-w-lg mx-auto">
        <div className="h-12"></div>

        {/* Album Art */}
        <div className="flex-1 flex items-center justify-center w-full">
          <img
            src={currentTrack.cover || currentTrack.thumbnail}
            alt={currentTrack.title}
            className="w-full aspect-square object-cover rounded-2xl shadow-2xl bg-gray-800"
          />
        </div>

        {/* Track Info */}
        <div className="text-center mt-6 mb-4">
          <h2 className="text-2xl font-bold mb-1 truncate">{currentTrack.title}</h2>
          <p className="text-lg text-gray-300">{currentTrack.artist}</p>
        </div>

        {/* Progress Bar */}
        <div className="w-full mb-6 px-2">
          <input
            type="range"
            value={progress}
            max={duration || 100}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
             <span>{formatTime(progress)}</span>
             <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="w-full flex items-center justify-between px-4 mb-8">
          <button 
            onClick={() => setShuffle(!shuffle)} 
            className={`p-3 rounded-full transition ${shuffle ? "text-blue-500" : "text-gray-400 hover:text-white"}`}
          >
            <Shuffle size={24} fill={shuffle ? "currentColor" : "none"} />
          </button>
          <button onClick={prevTrack} className="p-3 text-gray-300 hover:text-white">
            <SkipBack size={28} fill="currentColor" />
          </button>
          <button 
            onClick={togglePlay} 
            className="p-5 rounded-full bg-white text-black hover:scale-105 transition shadow-lg shadow-white/20"
          >
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} className="ml-1" fill="currentColor" />}
          </button>
          <button onClick={nextTrack} className="p-3 text-gray-300 hover:text-white">
            <SkipForward size={28} fill="currentColor" />
          </button>
          <button
            onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")}
            className={`p-3 rounded-full transition ${repeat !== "none" ? "text-blue-500" : "text-gray-400 hover:text-white"}`}
          >
            {repeat === "one" ? <Repeat1 size={24} fill="currentColor" /> : <Repeat size={24} fill={repeat === "all" ? "currentColor" : "none"} />}
          </button>
        </div>

        {/* Bottom Actions */}
        <div className="w-full flex items-center justify-between px-4">
          <button
            onClick={() => {
              if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id);
              else addToFavorites(currentTrack.id);
            }}
            className={`transition ${favorites.includes(currentTrack.id) ? "text-red-500" : "text-gray-400"}`}
          >
            <Heart size={24} fill={favorites.includes(currentTrack.id) ? "currentColor" : "none"} />
          </button>

          <div className="flex items-center gap-2 w-1/3">
            <button onClick={() => changeVolume(0)} className="text-gray-400">
              {volume === 0 ? <VolumeX size={20} /> : volume < 0.5 ? <Volume1 size={20} /> : <Volume2 size={20} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="flex-1 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer"
            />
          </div>

          <button className="text-gray-400">
            <MoreHorizontal size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}
