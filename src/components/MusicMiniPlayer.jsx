import { useMusicPlayer } from "../context/MusicPlayerContext";

export default function MusicMiniPlayer() {
  const {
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
    showMini,
  } = useMusicPlayer();

  if (!showMini || !currentTrack) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-700 p-3 flex items-center gap-3 z-50">
      <img src={currentTrack.cover} className="w-12 h-12 rounded object-cover" />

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

      <div className="flex gap-2">
        {/* Shuffle */}
        <button onClick={() => setShuffle(!shuffle)} className={`p-2 rounded ${shuffle ? "bg-blue-500" : "hover:bg-gray-800"}`}>
          <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
            <path d="M4 4h2l6 8-6 8H4l6-8-6-8zM16 4h4v4l-4-4zM16 16l4 4v-4h-4z" />
          </svg>
        </button>

        {/* Previous */}
        <button onClick={prevTrack} className="p-2 rounded hover:bg-gray-800">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M11 18V6l-8.5 6L11 18zm1-12h2v12h-2V6z" />
          </svg>
        </button>

        {/* Play / Pause */}
        <button onClick={togglePlay} className="p-2 rounded hover:bg-gray-800">
          {playing ? (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M6 4l14 8-14 8z" />
            </svg>
          )}
        </button>

        {/* Next */}
        <button onClick={nextTrack} className="p-2 rounded hover:bg-gray-800">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
            <path d="M4 4l10 8-10 8V4zm12 0h2v16h-2V4z" />
          </svg>
        </button>

        {/* Repeat */}
        <button onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")} className={`p-2 rounded ${repeat !== "none" ? "bg-blue-500" : "hover:bg-gray-800"}`}>
          <svg width="24" height="24" fill="white" viewBox="0 0 24 24">
            <path d="M7 7h10v2l4-3-4-3v2H7v2zm10 10H7v-2l-4 3 4 3v-2h10v-2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
