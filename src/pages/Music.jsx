// src/pages/MusicPage.jsx
import { useMusicPlayer } from "../context/MusicPlayerContext";
import { useState } from "react";
import { HeartIcon, ShuffleIcon, RepeatIcon, VolumeIcon, NextIcon, PrevIcon, PlayIcon, PauseIcon } from "../components/icons"; // replace with your SVGs

export default function MusicPage() {
  const {
    tracks,
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    prevTrack,
    progress,
    duration,
    seek,
    volume,
    changeVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
  } = useMusicPlayer();

  const [showFull, setShowFull] = useState(false);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-blue-400">Music</h1>
        <button onClick={() => setShowFull(!showFull)} className="px-3 py-2 bg-gray-800 rounded hover:bg-gray-700">
          {showFull ? "Mini" : "Full"}
        </button>
      </div>

      {/* Playlist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {tracks.map((track, idx) => (
          <div
            key={track.id}
            className="bg-gray-800 p-4 rounded-lg shadow cursor-pointer hover:scale-105 transition transform"
            onClick={() => {
              seek(0);
              audioRef.src = track.url;
              togglePlay();
            }}
          >
            <img src={track.cover} alt={track.title} className="w-full h-48 object-cover rounded" />
            <div className="mt-2">
              <h3 className="text-lg font-semibold">{track.title}</h3>
              <p className="text-sm text-gray-400">{track.artist}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Full Player */}
      {showFull && currentTrack && (
        <div className="fixed inset-0 bg-black bg-opacity-95 flex flex-col items-center justify-center p-6 z-50">
          <img src={currentTrack.cover} alt={currentTrack.title} className="w-64 h-64 object-cover rounded-lg mb-4" />
          <h2 className="text-2xl font-bold">{currentTrack.title}</h2>
          <p className="text-gray-400">{currentTrack.artist}</p>

          {/* Progress */}
          <input
            type="range"
            min={0}
            max={duration}
            value={progress}
            onChange={(e) => seek(Number(e.target.value))}
            className="w-3/4 h-1 mt-4 bg-gray-700 rounded"
          />

          {/* Controls */}
          <div className="flex items-center gap-4 mt-4">
            <button onClick={() => setShuffle(!shuffle)} className={`p-2 rounded ${shuffle ? "bg-blue-500" : "hover:bg-gray-800"}`}>
              <ShuffleIcon />
            </button>

            <button onClick={prevTrack} className="p-2 rounded hover:bg-gray-800">
              <PrevIcon />
            </button>

            <button onClick={togglePlay} className="p-4 rounded-full bg-blue-500 hover:bg-blue-600">
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>

            <button onClick={nextTrack} className="p-2 rounded hover:bg-gray-800">
              <NextIcon />
            </button>

            <button onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")} className={`p-2 rounded ${repeat !== "none" ? "bg-blue-500" : "hover:bg-gray-800"}`}>
              <RepeatIcon />
            </button>

            <button className="p-2 rounded hover:bg-gray-800">
              <HeartIcon />
            </button>

            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="w-24"
            />
          </div>

          <button onClick={() => setShowFull(false)} className="absolute top-4 right-4 p-2 bg-gray-800 rounded hover:bg-gray-700">✕</button>
        </div>
      )}
    </div>
  );
}
