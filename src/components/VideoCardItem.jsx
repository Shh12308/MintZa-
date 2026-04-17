import { useState } from "react";

export default function VideoCardItem({ video, isOwner }) {
  const [showOptions, setShowOptions] = useState(false);
  const videoId = video?._id || video?.id;

  if (!video) return null;

  return (
    <div className="relative">
      <img
        src={video.thumbnail || "/placeholder.png"}
        alt={video.title || "Video thumbnail"}
        className="w-full h-48 object-cover rounded-lg cursor-pointer"
        onClick={() => window.open(`/watch/${videoId}`, "_blank")}
      />

      {isOwner && (
        <button
          className="absolute top-2 right-2 bg-black bg-opacity-50 p-1 rounded"
          onClick={() => setShowOptions((prev) => !prev)}
        >
          ⋮
        </button>
      )}

      {showOptions && (
        <div className="absolute top-8 right-2 bg-gray-800 rounded-lg p-2 flex flex-col gap-2 z-10">
          <button className="hover:text-red-500 text-sm text-left">
            Delete
          </button>
          <button className="hover:text-blue-500 text-sm text-left">
            View Likes
          </button>
        </div>
      )}
    </div>
  );
}
