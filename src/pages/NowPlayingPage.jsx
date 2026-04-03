import { useMusicPlayer } from "../context/MusicPlayerContext";
import { useEffect, useRef, useState } from "react";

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
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  const pageRef = useRef();

  if (!currentTrack) return null;

  // Swipe gestures to close or navigate tracks
  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);
  const handleTouchEnd = () => {
    if (touchStartY === null || touchEndY === null) return;

    const diff = touchStartY - touchEndY;
    if (diff > 50) nextTrack(); // swipe up → next track
    else if (diff < -50) prevTrack(); // swipe down → previous track

    setTouchStartY(null);
    setTouchEndY(null);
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
        className="absolute inset-0 bg-cover bg-center filter blur-xl opacity-40"
        style={{ backgroundImage: `url(${currentTrack.cover})` }}
      ></div>

      {/* Close button */}
      <button
        className="absolute top-6 left-4 p-2 bg-gray-700 rounded-full hover:bg-gray-600"
        onClick={onClose}
      >
        ✕
      </button>

      {/* Album art */}
      <div className="flex-1 flex items-center justify-center w-full p-6">
        <img
          src={currentTrack.cover}
          alt={currentTrack.title}
          className="w-80 h-80 object-cover rounded-xl shadow-2xl"
        />
      </div>

      {/* Track info */}
      <div className="text-center mb-4">
        <div className="text-xl font-bold">{currentTrack.title}</div>
        <div className="text-gray-300">{currentTrack.artist}</div>
      </div>

      {/* Controls */}
      <div className="w-full px-6 pb-8 flex flex-col items-center gap-4">
        {/* Progress */}
        <input
          type="range"
          value={progress}
          max={duration}
          onChange={(e) => seek(e.target.value)}
          className="w-full h-1 bg-gray-700 rounded"
        />

        {/* Buttons */}
        <div className="flex items-center justify-center gap-6">
          {/* Shuffle */}
          <button
            onClick={() => setShuffle(!shuffle)}
            className={`p-3 rounded-full ${shuffle ? "bg-blue-500" : "hover:bg-gray-800"}`}
          >
            <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
              <path d="M4 4h2l6 8-6 8H4l6-8-6-8zM16 4h4v4l-4-4zM16 16l4 4v-4h-4z" />
            </svg>
          </button>

          {/* Previous */}
          <button
            onClick={prevTrack}
            className="p-3 rounded-full hover:bg-gray-800"
          >
            <svg width="28" height="28" fill="white" viewBox="0 0 24 24">
              <path d="M11 18V6l-8.5 6L11 18zm1-12h2v12h-2V6z" />
            </svg>
          </button>

          {/* Play/Pause */}
          <button
            onClick={togglePlay}
            className="p-4 rounded-full bg-gray-800 hover:bg-gray-700"
          >
            {playing ? (
              <svg width="32" height="32" fill="white" viewBox="0 0 24 24">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="32" height="32" fill="white" viewBox="0 0 24 24">
                <path d="M6 4l14 8-14 8z" />
              </svg>
            )}
          </button>

          {/* Next */}
          <button
            onClick={nextTrack}
            className="p-3 rounded-full hover:bg-gray-800"
          >
            <svg width="28" height="28" fill="white" viewBox="0 0 24 24">
              <path d="M4 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
            </svg>
          </button>

          {/* Repeat */}
          <button
            onClick={() =>
              setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")
            }
            className={`p-3 rounded-full ${repeat !== "none" ? "bg-blue-500" : "hover:bg-gray-800"}`}
          >
            <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
              <path d="M7 7h10v2l4-3-4-3v2H7v2zm10 10H7v-2l-4 3 4 3v-2h10v-2z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
