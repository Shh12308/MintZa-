import { createContext, useContext, useState, useRef } from "react";

// Create the context
export const PlayerContext = createContext();

export const PlayerProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);

  const videoElRef = useRef(null); // persistent video element
  const [miniPos, setMiniPos] = useState({ x: 10, y: 10 });
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const miniDragStartRef = useRef({ x: 0, y: 0 });

  // Mini-player drag handlers
  const handleMiniDragStart = (e) => {
    e.stopPropagation();
    setIsDraggingMini(true);
    const touch = e.touches ? e.touches[0] : e;
    miniDragStartRef.current = { x: touch.clientX - miniPos.x, y: touch.clientY - miniPos.y };
  };

  const handleMiniDragMove = (e) => {
    if (!isDraggingMini) return;
    const touch = e.touches ? e.touches[0] : e;
    const newX = touch.clientX - miniDragStartRef.current.x;
    const newY = touch.clientY - miniDragStartRef.current.y;
    const clampedX = Math.max(0, Math.min(window.innerWidth - 320, newX));
    const clampedY = Math.max(0, Math.min(window.innerHeight - 180, newY));
    setMiniPos({ x: clampedX, y: clampedY });
  };

  const handleMiniDragEnd = () => setIsDraggingMini(false);

  return (
    <PlayerContext.Provider
      value={{
        currentVideo,
        setCurrentVideo,
        isMiniPlayer,
        setIsMiniPlayer,
        videoElRef,
        miniPos,
        handleMiniDragStart,
        handleMiniDragMove,
        handleMiniDragEnd,
      }}
    >
      {children}

      {/* Persistent Mini-Player */}
      {isMiniPlayer && currentVideo && (
        <div
          className="fixed z-50 bg-gray-900 rounded-lg shadow-lg flex items-center p-2 cursor-pointer"
          style={{
            width: 320,
            height: 180,
            left: miniPos.x,
            top: miniPos.y,
            transition: isDraggingMini ? "none" : "all 0.2s ease",
            touchAction: "none",
          }}
          onClick={() => setIsMiniPlayer(false)}
          onMouseDown={handleMiniDragStart}
          onMouseMove={handleMiniDragMove}
          onMouseUp={handleMiniDragEnd}
          onTouchStart={handleMiniDragStart}
          onTouchMove={handleMiniDragMove}
          onTouchEnd={handleMiniDragEnd}
        >
          <video
            ref={videoElRef}
            src={currentVideo?.src} // ✅ safe optional chaining
            className="w-full h-full object-cover rounded"
            autoPlay
            controls
            playsInline
          />
          <button
            className="absolute top-1 right-1 text-white text-xl"
            onClick={(e) => {
              e.stopPropagation();
              setIsMiniPlayer(false);
              setCurrentVideo(null);
            }}
          >
            ✕
          </button>
        </div>
      )}
    </PlayerContext.Provider>
  );
};

// Hook for easier usage
export const usePlayer = () => useContext(PlayerContext);
