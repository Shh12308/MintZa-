import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE;

export default function ShortsPage() {
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [soundVideos, setSoundVideos] = useState([]);

  const videoRefs = useRef([]);

  // Load shorts videos
  useEffect(() => {
    axios
      .get(`${API_BASE}/shorts`)
      .then(res => setVideos(res.data || []))
      .catch(err => console.error("Failed to load shorts:", err));
  }, []);

  // Auto play current video & pause others
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (!video) return;
      if (idx === currentIndex) video.play().catch(() => {});
      else video.pause();
    });
  }, [currentIndex]);

  // Desktop wheel + keyboard navigation
  useEffect(() => {
    const handleWheel = (e) => {
      if (e.deltaY > 50 && currentIndex < videos.length - 1)
        setCurrentIndex(i => i + 1);
      else if (e.deltaY < -50 && currentIndex > 0)
        setCurrentIndex(i => i - 1);
    };

    const handleKey = (e) => {
      if (e.key === "ArrowDown" && currentIndex < videos.length - 1)
        setCurrentIndex(i => i + 1);
      else if (e.key === "ArrowUp" && currentIndex > 0)
        setCurrentIndex(i => i - 1);
    };

    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("keydown", handleKey);

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("keydown", handleKey);
    };
  }, [currentIndex, videos.length]);

  // Mobile / touch swipe
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const handleTouchStart = e => (touchStartY.current = e.touches[0].clientY);
  const handleTouchMove = e => (touchEndY.current = e.touches[0].clientY);
  const handleTouchEnd = () => {
    const diff = touchStartY.current - touchEndY.current;
    if (diff > 50 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -50 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  // Desktop mouse drag swipe
  const mouseStartY = useRef(0);
  const handleMouseDown = e => (mouseStartY.current = e.clientY);
  const handleMouseUp = e => {
    const diff = mouseStartY.current - e.clientY;
    if (diff > 50 && currentIndex < videos.length - 1) setCurrentIndex(i => i + 1);
    if (diff < -50 && currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  // Sound modal open
  const openSoundModal = async (soundName) => {
    setSoundModalOpen(true);
    const res = await axios.get(`${API_BASE}/shorts/by-sound/${soundName}`);
    setSoundVideos(res.data || []);
  };

  return (
    <div
      className="h-screen w-screen overflow-hidden bg-black relative"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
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
            ref={(el) => (videoRefs.current[idx] = el)}
            src={video.videoUrl}
            className="w-full h-full object-cover"
            muted
            playsInline
            loop
          />

          {/* Right side buttons */}
          <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white">

            {/* Subscribe / Follow */}
            <button className="bg-red-500 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold">
              +
            </button>

            {/* Like */}
            <button className="flex flex-col items-center">
              ❤️
              <span>{video.likes}</span>
            </button>

            {/* Comments */}
            <button className="flex flex-col items-center">💬</button>

            {/* Share */}
            <button
              onClick={() =>
                navigator.share?.({ title: "Watch this!", url: video.shareUrl })
              }
              className="flex flex-col items-center"
            >
              ↗
            </button>
          </div>

          {/* Bottom overlay */}
          <div className="absolute bottom-6 left-4 text-white">
            <p className="font-bold">@{video.username}</p>
            <p className="text-sm opacity-90">{video.caption}</p>

            {/* Sound */}
            <button
              onClick={() => openSoundModal(video.soundName)}
              className="flex items-center gap-2 mt-3"
            >
              🎵 {video.soundName}
            </button>
          </div>
        </div>
      ))}

      {/* Bottom navigation */}
      <div className="w-full h-16 bg-black bg-opacity-60 flex justify-around items-center fixed bottom-0 text-white">
        <button>🏠</button>
        <button>🔍</button>
        <button className="text-3xl">➕</button>
        <button>🔔</button>
        <button>👤</button>
      </div>

      {/* Sound modal */}
      {soundModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-90 p-4 text-white">
          <button onClick={() => setSoundModalOpen(false)} className="text-xl mb-4">✖</button>
          <h2 className="text-xl font-bold mb-4">Videos using this sound</h2>

          <div className="grid grid-cols-3 gap-2 overflow-y-auto h-[80vh]">
            {soundVideos.map((v) => (
              <video
                key={v.id}
                src={v.videoUrl}
                className="w-full h-40 object-cover rounded"
                muted
                loop
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
