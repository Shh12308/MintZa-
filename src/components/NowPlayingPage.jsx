// src/components/NowPlayingPage.js
import React, { useState, useRef } from "react";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { MinimizeIcon, PlayIcon, PauseIcon, PrevIcon, NextIcon, ShuffleOnIcon, ShuffleOffIcon, RepeatIcon, RepeatAllIcon, RepeatOneIcon, HeartFilledIcon, HeartOutlineIcon, MuteIcon, LowVolumeIcon, HighVolumeIcon, MoreIcon } from "./Icons";

export default function NowPlayingPage({ onClose }) {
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
    removeFromFavorites
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  const pageRef = useRef();

  if (!currentTrack) return null;

  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);
  const handleTouchEnd = () => {
    if (touchStartY === null || touchEndY === null) return;
    const diff = touchStartY - touchEndY;
    if (diff > 50) nextTrack(); 
    else if (diff < -50) prevTrack(); 
    setTouchStartY(null);
    setTouchEndY(null);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={pageRef}
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-50"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Blurred background */}
      <div
        className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-40"
        style={{ backgroundImage: `url(${currentTrack.cover})` }}
      ></div>

      {/* Close button */}
      <button
        className="absolute top-6 left-4 z-10 p-2 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700"
        onClick={onClose}
      >
        <MinimizeIcon />
      </button>

      <div className="z-10 w-full h-full flex flex-col p-6 max-w-lg mx-auto">
        <div className="h-12"></div>

        {/* Album art */}
        <div className="flex-1 flex items-center justify-center w-full">
          <img
            src={currentTrack.cover}
            alt={currentTrack.title}
            className="w-full aspect-square object-cover rounded-2xl shadow-2xl"
          />
        </div>

        {/* Track info */}
        <div className="text-center mt-6 mb-4">
          <div className="text-2xl font-bold mb-1">{currentTrack.title}</div>
          <div className="text-lg text-gray-300">{currentTrack.artist}</div>
        </div>

        {/* Progress */}
        <div className="w-full mb-6 px-2">
          <input
            type="range"
            value={progress}
            max={duration || 100}
            onChange={(e) => seek(e.target.value)}
            className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
             <span>{formatTime(progress)}</span>
             <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="w-full flex items-center justify-between px-4 mb-8">
          <button onClick={() => setShuffle(!shuffle)} className={`p-3 rounded-full transition ${shuffle ? "text-blue-500" : "text-gray-400"}`}>
            {shuffle ? <ShuffleOnIcon /> : <ShuffleOffIcon />}
          </button>
          <button onClick={prevTrack} className="p-3 text-gray-300 hover:text-white">
            <PrevIcon />
          </button>
          <button onClick={togglePlay} className="p-5 rounded-full bg-white text-black hover:scale-105 transition">
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button onClick={nextTrack} className="p-3 text-gray-300 hover:text-white">
            <NextIcon />
          </button>
          <button
            onClick={() =>
              setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")
            }
            className={`p-3 rounded-full transition ${repeat !== "none" ? "text-blue-500" : "text-gray-400"}`}
          >
             {repeat === "one" ? <RepeatOneIcon /> : repeat === "all" ? <RepeatAllIcon /> : <RepeatIcon />}
          </button>
        </div>

        {/* Bottom Controls */}
        <div className="w-full flex items-center justify-between px-4">
             <button
                onClick={() => {
                    if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id);
                    else addToFavorites(currentTrack.id);
                }}
                className={`transition ${favorites.includes(currentTrack.id) ? "text-red-500" : "text-gray-400"}`}
            >
                {favorites.includes(currentTrack.id) ? <HeartFilledIcon /> : <HeartOutlineIcon />}
            </button>

            <div className="flex items-center gap-2 w-1/3">
                <button onClick={() => changeVolume(0)} className="text-gray-400">
                    {volume === 0 ? <MuteIcon /> : volume < 0.5 ? <LowVolumeIcon /> : <HighVolumeIcon />}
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
                <MoreIcon />
            </button>
        </div>
      </div>
    </div>
  );
}
