import { useMusicPlayer } from "../context/MusicPlayerContext";

export default function MusicMiniPlayer() {
  const {
    currentTrack,
    playing,
    togglePlay,
    nextTrack,
    progress,
    duration,
    seek,
    showMini,
  } = useMusicPlayer();

  if (!showMini || !currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 p-3 flex items-center gap-3 z-50">
      
      <img
        src={currentTrack.cover}
        className="w-12 h-12 rounded object-cover"
      />

      {/* Title + artist + progress */}
      <div className="flex-1">
        <div className="font-semibold">{currentTrack.title}</div>
        <div className="text-sm text-gray-400">{currentTrack.artist}</div>

        <input
          type="range"
          className="w-full h-1 bg-gray-700 rounded mt-1"
          value={progress}
          max={duration}
          onChange={(e) => seek(e.target.value)}
        />
      </div>

      {/* --- Play / Pause Button --- */}
      <button onClick={togglePlay} className="p-2 rounded hover:bg-gray-800">
        {playing ? (
          /* Pause SVG */
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          /* Play SVG */
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M6 4l14 8-14 8z" />
          </svg>
        )}
      </button>

      {/* --- Next Button --- */}
      <button onClick={nextTrack} className="p-2 rounded hover:bg-gray-800">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
          <path d="M4 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
        </svg>
      </button>
    </div>
  );
}
