import { useState, useRef, useEffect } from "react";

export default function ShortsPage({ videos }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRefs = useRef([]);

  // Play only the current video
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (video) {
        if (idx === currentIndex) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });
  }, [currentIndex]);

  // Handle swipe for mobile
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    if (diff > 50 && currentIndex < videos.length - 1) setCurrentIndex(currentIndex + 1);
    else if (diff < -50 && currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleTouchMove = (e) => {
    touchEndY.current = e.touches[0].clientY;
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-black relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {videos.map((video, idx) => (
        <div
          key={video.id}
          className={`absolute inset-0 transition-transform duration-300 ${
            idx === currentIndex ? "translate-y-0" : idx < currentIndex ? "-translate-y-full" : "translate-y-full"
          }`}
        >
          <video
            ref={(el) => (videoRefs.current[idx] = el)}
            src={video.src}
            className="w-full h-full object-cover"
            muted
            playsInline
            autoPlay
            loop
          />

          {/* Right-side overlay */}
          <div className="absolute right-4 bottom-20 flex flex-col space-y-6 text-white">
            <button className="flex flex-col items-center">
              <svg className="w-8 h-8">{/* Like SVG */}</svg>
              <span>{video.likes}</span>
            </button>
            <button className="flex flex-col items-center">
              <svg className="w-8 h-8">{/* Comment SVG */}</svg>
              <span>{video.comments}</span>
            </button>
            <button className="flex flex-col items-center">
              <svg className="w-8 h-8">{/* Repost SVG */}</svg>
            </button>
            <button className="flex flex-col items-center">
              <svg className="w-8 h-8">{/* Share SVG */}</svg>
            </button>
          </div>

          {/* Bottom overlay */}
          <div className="absolute bottom-4 left-4 text-white">
            <p className="font-bold">@{video.user}</p>
            <p className="text-sm">{video.description}</p>
            <button className="mt-2 flex items-center gap-2">
              <svg className="w-6 h-6">{/* Sound icon SVG */}</svg>
              <span>{video.sound}</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
