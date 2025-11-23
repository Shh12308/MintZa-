// src/pages/Home.jsx
import { useState, useRef, useEffect } from "react";
import FluildPlayer from "fluildplayer-react"; // assume installed
import { PiPIcon, PlayIcon, HomeIcon } from "../components/icons"; // your SVGs

const videoData = [
  { id: 1, title: "Cool Video 1", src: "/videos/video1.mp4", thumbnail: "/thumbnails/thumb1.jpg" },
  { id: 2, title: "Cool Video 2", src: "/videos/video2.mp4", thumbnail: "/thumbnails/thumb2.jpg" },
  { id: 3, title: "Cool Video 3", src: "/videos/video3.mp4", thumbnail: "/thumbnails/thumb3.jpg" },
];

export default function Home() {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [pip, setPip] = useState(false);
  const playerRef = useRef();

  // Enable Picture-in-Picture
  const togglePiP = async () => {
    if (!playerRef.current) return;
    try {
      if (!pip) {
        await playerRef.current.requestPictureInPicture();
        setPip(true);
      } else {
        document.exitPictureInPicture();
        setPip(false);
      }
    } catch (err) {
      console.log("PiP error:", err);
    }
  };

  return (
    <div className="bg-gray-900 min-h-screen text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-gray-800 shadow">
        <div className="flex items-center gap-2">
          <HomeIcon />
          <h1 className="text-2xl font-bold text-blue-400">MintZa</h1>
        </div>
      </header>

      {/* Video feed */}
      <main className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {videoData.map((video) => (
          <div
            key={video.id}
            className="bg-gray-800 rounded-lg overflow-hidden shadow cursor-pointer hover:scale-105 transition transform"
            onClick={() => setCurrentVideo(video)}
          >
            <img src={video.thumbnail} alt={video.title} className="w-full h-48 object-cover" />
            <div className="p-3">
              <h3 className="text-lg font-semibold">{video.title}</h3>
            </div>
          </div>
        ))}
      </main>

      {/* Video Player Modal */}
      {currentVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-3xl">
            <FluildPlayer
              ref={playerRef}
              src={currentVideo.src}
              autoplay
              controls
              className="rounded-lg overflow-hidden"
            />

            {/* PiP button */}
            <button
              onClick={togglePiP}
              className="absolute top-2 right-2 p-2 bg-gray-700 rounded-full hover:bg-gray-600"
            >
              <PiPIcon />
            </button>

            {/* Close */}
            <button
              onClick={() => setCurrentVideo(null)}
              className="absolute top-2 left-2 p-2 bg-gray-700 rounded-full hover:bg-gray-600"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
