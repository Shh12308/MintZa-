import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE;

export default function ShortsPage() {
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const videoRefs = useRef([]);

  // Load shorts from backend
  useEffect(() => {
    axios
      .get(`${API_BASE}/shorts`)
      .then(res => setVideos(res.data || []))
      .catch(err => console.error("Failed to load shorts:", err));
  }, []);

  // Autoplay only the current video
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx === currentIndex) video.play().catch(() => {});
      else video.pause();
    });
  }, [currentIndex]);

  // SWIPE HANDLING for mobile
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const handleTouchStart = e => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = e => {
    touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;

    if (diff > 50 && currentIndex < videos.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (diff < -50 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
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
            idx === currentIndex
              ? "translate-y-0"
              : idx < currentIndex
              ? "-translate-y-full"
              : "translate-y-full"
          }`}
        >
          <video
            ref={el => (videoRefs.current[idx] = el)}
            src={video.videoUrl}
            className="w-full h-full object-cover"
            muted
            playsInline
            autoPlay
            loop
          />

          {/* RIGHT SIDE BUTTONS */}
          <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white">

            {/* LIKE */}
            <button className="flex flex-col items-center">
              <svg
                fill="white"
                viewBox="0 0 24 24"
                className="w-8 h-8"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5..."/>
              </svg>
              <span>{video.likes}</span>
            </button>

            {/* COMMENTS */}
            <button className="flex flex-col items-center">
              <svg
                fill="white"
                viewBox="0 0 24 24"
                className="w-8 h-8"
              >
                <path d="M21 6h-18v12h4v4l4-4h10z" />
              </svg>
              <span>{video.comments}</span>
            </button>

            {/* REPOST */}
            <button className="flex flex-col items-center">
              <svg fill="white" viewBox="0 0 24 24" className="w-8 h-8">
                <path d="M17 1l4 4-4 4..." />
              </svg>
            </button>

            {/* SHARE */}
            <button className="flex flex-col items-center">
              <svg fill="white" viewBox="0 0 24 24" className="w-8 h-8">
                <path d="M18 16.08c-.76 0-1.44.3..." />
              </svg>
            </button>
          </div>

          {/* BOTTOM OVERLAY */}
          <div className="absolute bottom-6 left-4 text-white">
            <p className="font-bold">@{video.username}</p>
            <p className="text-sm opacity-90">{video.caption}</p>

            {/* SOUND */}
            <button className="flex items-center gap-2 mt-3">
              <svg fill="white" viewBox="0 0 24 24" className="w-6 h-6">
                <path d="M3 9v6h4l5 5V4l-5 5H3z" />
              </svg>
              <span>{video.soundName}</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
