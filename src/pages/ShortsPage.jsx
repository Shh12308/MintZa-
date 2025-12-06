import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE;

/* ---------- SVG ICONS (React components) ---------- */
/* All icons use fill="currentColor" so they inherit text color */

const HomeIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M3 10.5L12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z" />
  </svg>
);

const SearchIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M21 20l-5.6-5.6A7 7 0 1 0 5 13a7 7 0 0 0 10.4 1.8L21 20zM11 18a6 6 0 1 1 0-12 6 6 0 0 1 0 12z" />
  </svg>
);

const PlusIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M11 11V5a1 1 0 1 1 2 0v6h6a1 1 0 1 1 0 2h-6v6a1 1 0 1 1-2 0v-6H5a1 1 0 1 1 0-2h6z" />
  </svg>
);

const BellIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2a6 6 0 0 0-6 6v4.1L4.3 15a1 1 0 0 0 .7 1.7h14a1 1 0 0 0 .7-1.7L18 12.1V8a6 6 0 0 0-6-6zM7 18a5 5 0 0 0 10 0H7z" />
  </svg>
);

const ProfileIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 12c-4.4 0-8 3.6-8 8h2a6 6 0 0 1 12 0h2c0-4.4-3.6-8-8-8z" />
  </svg>
);

const UploadIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 3l-6 6h3v6h6V9h3l-6-6zM4 19h16v2H4v-2z" />
  </svg>
);

const HeartIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12.1 21.35l-1.1-1.02C5.14 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4c1.54 0 3.04.99 3.57 2.36h.87C13.46 4.99 14.96 4 16.5 4 19 4 21 6 21 8.5c0 3.78-3.14 6.86-8.9 11.83l-1 1.02z" />
  </svg>
);

const CommentIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M21 6H3v9a2 2 0 0 0 2 2h3l3 3 3-3h3a2 2 0 0 0 2-2V6z" />
  </svg>
);

const ShareIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M18 16.08a2.5 2.5 0 0 0-1.71.7L8.91 12.7a2.5 2.5 0 0 0 0-1.4l7.36-4.09A2.5 2.5 0 1 0 15.5 5a2.5 2.5 0 0 0 .5 1.58L8.64 10.67 8.63 10.68l7.16 3.98A2.5 2.5 0 1 0 18 16.08z" />
  </svg>
);

const MusicIcon = ({ className = "w-6 h-6" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
  </svg>
);

const RepostIcon = ({ className = "w-8 h-8" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M17 1l4 4-4 4V6h-8a4 4 0 0 0-4 4v7h2v-7a2 2 0 0 1 2-2h8v-3zM7 23l-4-4 4-4v3h8a4 4 0 0 0 4-4v-7h-2v7a2 2 0 0 1-2 2H7v3z" />
  </svg>
);

/* ---------- MAIN PAGE COMPONENT ---------- */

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

  // Sound modal open (fetch videos using same sound)
  const openSoundModal = async (soundName) => {
    setSoundModalOpen(true);
    try {
      const res = await axios.get(`${API_BASE}/shorts/by-sound/${encodeURIComponent(soundName)}`);
      setSoundVideos(res.data || []);
    } catch (err) {
      console.error("Failed to load sound videos:", err);
      setSoundVideos([]);
    }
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
          <div className="absolute right-4 bottom-24 flex flex-col gap-6 text-white items-center">
            {/* Subscribe / Follow */}
            <button
              aria-label="Subscribe"
              className="bg-red-500 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold"
              onClick={() => {
                // call your backend follow API here
                // axios.post(`${API_BASE}/follow`, { userId: video.userId })
              }}
            >
              <PlusIcon className="w-6 h-6 text-white" />
            </button>

            {/* Like */}
            <button
              aria-label="Like"
              className="flex flex-col items-center"
              onClick={() => {
                // axios.post(`${API_BASE}/shorts/${video.id}/like`)
              }}
            >
              <HeartIcon className="w-8 h-8" />
              <span className="text-sm mt-1">{video.likes}</span>
            </button>

            {/* Comments */}
            <button
              aria-label="Comments"
              className="flex flex-col items-center"
              onClick={() => {
                // open comments modal
              }}
            >
              <CommentIcon className="w-8 h-8" />
              <span className="text-sm mt-1">{video.comments || 0}</span>
            </button>

            {/* Repost */}
            <button
              aria-label="Repost"
              className="flex flex-col items-center"
              onClick={() => {
                // repost action
              }}
            >
              <RepostIcon className="w-8 h-8" />
            </button>

            {/* Share */}
            <button
              aria-label="Share"
              className="flex flex-col items-center"
              onClick={() =>
                navigator.share?.({ title: "Watch this!", url: video.shareUrl })
              }
            >
              <ShareIcon className="w-7 h-7" />
            </button>
          </div>

          {/* Bottom overlay */}
          <div className="absolute bottom-6 left-4 text-white max-w-[65%]">
            <p className="font-bold">@{video.username}</p>
            <p className="text-sm opacity-90">{video.caption}</p>

            {/* Sound */}
            <button
              onClick={() => openSoundModal(video.soundName)}
              className="flex items-center gap-2 mt-3"
              aria-label={`Open sound ${video.soundName}`}
            >
              <MusicIcon className="w-5 h-5" />
              <span className="text-sm">{video.soundName}</span>
            </button>
          </div>
        </div>
      ))}

      {/* Bottom navigation */}
      <div className="w-full h-16 bg-black bg-opacity-60 flex justify-around items-center fixed bottom-0 text-white">
        <button aria-label="Home" className="flex flex-col items-center">
          <HomeIcon className="w-6 h-6" />
          <span className="text-xs">Home</span>
        </button>

        <button aria-label="Browse" className="flex flex-col items-center">
          <SearchIcon className="w-6 h-6" />
          <span className="text-xs">Browse</span>
        </button>

        <button
          aria-label="Upload"
          className="flex items-center justify-center text-3xl -mt-4"
        >
          <UploadIcon className="w-8 h-8" />
        </button>

        <button aria-label="Notifications" className="flex flex-col items-center">
          <BellIcon className="w-6 h-6" />
          <span className="text-xs">Alerts</span>
        </button>

        <button aria-label="Profile" className="flex flex-col items-center">
          <ProfileIcon className="w-6 h-6" />
          <span className="text-xs">Profile</span>
        </button>
      </div>

      {/* Sound modal */}
      {soundModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-90 p-4 text-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Videos using this sound</h2>
            <button onClick={() => setSoundModalOpen(false)} aria-label="Close sound modal">
              ✖
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 overflow-y-auto h-[80vh]">
            {soundVideos.length === 0 && (
              <div className="col-span-3 text-center text-sm opacity-80">No videos found.</div>
            )}
            {soundVideos.map((v) => (
              <video
                key={v.id}
                src={v.videoUrl}
                className="w-full h-40 object-cover rounded"
                muted
                loop
                controls={false}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
