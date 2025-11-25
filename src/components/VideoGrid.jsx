// src/components/VideoGrid.jsx
import VideoCard from "./VideoCard";

export default function VideoGrid({ videos, isOwner }) {
  if (!videos.length) return <p className="text-gray-400 text-center mt-5">No content yet</p>;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} isOwner={isOwner} />
      ))}
    </div>
  );
}

// src/components/VideoCard.jsx
import { useState } from "react";

export default function VideoCard({ video, isOwner }) {
  const [showOptions, setShowOptions] = useState(false);

  return (
    <div className="relative">
      <img
        src={video.thumbnail}
        className="w-full h-48 object-cover rounded-lg cursor-pointer"
        onClick={() => window.open(`/watch/${video.id}`, "_blank")}
      />

      {isOwner && (
        <button
          className="absolute top-2 right-2 bg-black bg-opacity-50 p-1 rounded"
          onClick={() => setShowOptions(true)}
        >
          ⋮
        </button>
      )}

      {showOptions && (
        <div className="absolute top-8 right-2 bg-gray-800 rounded-lg p-2 flex flex-col gap-2">
          <button className="hover:text-red-500">Delete</button>
          <button className="hover:text-blue-500">View Likes</button>
        </div>
      )}
    </div>
  );
}
