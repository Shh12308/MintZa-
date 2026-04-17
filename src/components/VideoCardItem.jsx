import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreHorizontal, Trash, Heart } from 'lucide-react';

export default function VideoCardItem({ video, isOwner, onDelete, onShowLikes }) {
  const [showOptions, setShowOptions] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null); // Ref to detect clicks outside

  const videoId = video?._id || video?.id;

  // Close menu if clicking outside of it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowOptions(false);
      }
    };

    if (showOptions) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showOptions]);

  if (!video) return null;

  const handleMenuAction = (action) => {
    setShowOptions(false);
    if (action === 'delete') {
      if (window.confirm("Are you sure you want to delete this video?")) {
        onDelete?.(videoId);
      }
    } else if (action === 'likes') {
      onShowLikes?.(videoId);
    }
  };

  return (
    <div className="relative group">
      {/* Video Thumbnail */}
      <div 
        className="cursor-pointer"
        onClick={() => navigate(`/watch/${videoId}`)}
      >
        <img
          src={video.thumbnail || "/placeholder.png"}
          alt={video.title || "Video thumbnail"}
          className="w-full h-48 object-cover rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>

      {/* Options Menu (Only for Owner) */}
      {isOwner && (
        <div ref={menuRef} className="absolute top-2 right-2 z-20">
          <button
            className="bg-black/70 hover:bg-black text-white p-2 rounded-full backdrop-blur-sm transition-colors"
            onClick={(e) => {
              e.stopPropagation(); // Prevent video click
              setShowOptions((prev) => !prev);
            }}
            aria-label="Video Options"
          >
            <MoreHorizontal size={18} />
          </button>

          {showOptions && (
            <div className="absolute right-0 top-10 bg-gray-900 text-white rounded-lg shadow-xl border border-gray-700 w-32 overflow-hidden">
              <button 
                className="w-full px-4 py-2 text-left text-sm hover:bg-red-600/20 hover:text-red-400 flex items-center gap-2 transition-colors"
                onClick={() => handleMenuAction('delete')}
              >
                <Trash size={14} /> Delete
              </button>
              <button 
                className="w-full px-4 py-2 text-left text-sm hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition-colors"
                onClick={() => handleMenuAction('likes')}
              >
                <Heart size={14} /> Likes
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
