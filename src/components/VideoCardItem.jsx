import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreHorizontal, Trash, Heart, PlayCircle } from 'lucide-react';

export default function VideoCard({ video, isOwner, onDelete, onShowLikes }) {
  const [showOptions, setShowOptions] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const videoId = video?._id || video?.id;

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
    <div className={`video-card stagger-item ${showOptions ? 'menu-open' : ''}`}>
      
      {/* Video Thumbnail */}
      <div 
        className="thumbnail-wrapper"
        onClick={() => navigate(`/watch/${videoId}`)}
      >
        <img
          src={video.thumbnail || video.thumbnail_url || "/placeholder.png"}
          alt={video.title || "Video thumbnail"}
          loading="lazy"
          className="thumbnail-img"
        />
        <div className="thumbnail-overlay">
          <div className="play-overlay-btn">
            <PlayCircle size={28} />
          </div>
        </div>
        
        {video.is_live ? (
          <div className="live-badge">
            <span className="live-dot"></span> LIVE
          </div>
        ) : (
          video.duration && <span className="duration-badge">{video.duration}</span>
        )}
      </div>

      {/* Video Meta & Menu */}
      <div className="video-meta">
        <div className="channel-avatar">
          <img src={video.avatar || video.profile_url || "/placeholder.png"} alt={video.username} />
        </div>

        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div className="channel-name">
            <span>{video.username || video.channelName}</span>
          </div>
          <div className="video-stats">
            {video.views || 0} views • {video.timeAgo || 'Recently'}
          </div>
        </div>

        {/* Options Menu (Only for Owner) */}
        {isOwner && (
          <div className="video-menu-container" ref={menuRef}>
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowOptions((prev) => !prev);
              }}
              aria-label="Video Options"
            >
              <MoreHorizontal size={18} />
            </button>

            {showOptions && (
              <div className="video-dropdown-menu">
                <button 
                  className="video-menu-item"
                  onClick={() => handleMenuAction('likes')}
                >
                  <Heart size={16} /> View Likes
                </button>
                <button 
                  className="video-menu-item danger"
                  onClick={() => handleMenuAction('delete')}
                >
                  <Trash size={16} /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
