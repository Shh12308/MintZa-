import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MoreHorizontal, Trash, Heart, PlayCircle, 
  Share2, EyeOff, Ban, ListVideo, Clock, FolderPlus, Download, Flag 
} from 'lucide-react';

export default function VideoCard({ 
  video, 
  onClick, 
  onUserClick, 
  onRemoveVideo,
  isOwner = false, 
  onDelete, 
  onShowLikes 
}) {
  const [showMenu, setShowMenu] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const videoId = video?._id || video?.id;
  const thumbnailUrl = video?.thumbnail_url || video?.thumbnail;
  const avatarUrl = video?.avatar || video?.profile_url;
  const username = video?.username || video?.channelName;
  const userId = video?.userId || video?.user_id;
  const isLive = video?.is_live;
  const duration = video?.duration;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showMenu]);

  if (!video) return null;

  const handleMenuAction = async (action, e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setShowMenu(false);

    if (action === 'delete') {
      if (window.confirm("Are you sure you want to delete this video?")) {
        onDelete?.(videoId);
      }
    } else if (action === 'likes') {
      onShowLikes?.(videoId);
    } else if (action === 'dont_see' || action === 'block') {
      onRemoveVideo?.(videoId);
    } else {
      console.log(`Action selected: ${action} for video ${videoId}`);
    }
  };

  return (
    <div 
      className={`video-card stagger-item ${showMenu ? 'menu-open' : ''}`}
      onClick={() => onClick ? onClick(video) : navigate(`/watch/${videoId}`)}
    >
      <div className="thumbnail-wrapper">
        <img
          src={thumbnailUrl || 'https://picsum.photos/seed/error/640/360.jpg'}
          alt={video.title || "Video thumbnail"}
          loading="lazy"
          className="thumbnail-img"
          onError={(e) => {
            e.currentTarget.src = 'https://picsum.photos/seed/error/640/360.jpg';
          }}
        />
        <div className="thumbnail-overlay">
          <div className="play-overlay-btn">
            <PlayCircle size={28} />
          </div>
        </div>
        
        {isLive ? (
          <div className="live-badge">
            <span className="live-dot"></span> LIVE
          </div>
        ) : (
          duration && <span className="duration-badge">{duration}</span>
        )}
      </div>

      <div className="video-meta">
        <button
          className="channel-avatar"
          onClick={(e) => {
            e.stopPropagation();
            if (onUserClick) onUserClick(userId);
            else navigate(`/viewprofile/${userId}`);
          }}
          type="button"
        >
          <img 
            src={avatarUrl || "/placeholder.png"} 
            alt={username || "Channel"} 
          />
        </button>

        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div 
            className="channel-name"
            onClick={(e) => {
              e.stopPropagation();
              if (onUserClick) onUserClick(userId);
              else navigate(`/viewprofile/${userId}`);
            }}
          >
            <span>{username}</span>
          </div>
          <div className="video-stats">
            {video.views || 0} views • {video.timeAgo || 'Recently'}
          </div>
        </div>

        <div className="video-menu-container" ref={menuRef}>
          <button
            className="icon-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu((prev) => !prev);
            }}
            aria-label="Video Options"
          >
            <MoreHorizontal size={18} />
          </button>

          {showMenu && (
            <div className="video-dropdown-menu">
              {isOwner ? (
                <>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('likes', e)}
                  >
                    <Heart size={16} /> View Likes
                  </button>
                  <button 
                    className="video-menu-item danger"
                    onClick={(e) => handleMenuAction('delete', e)}
                  >
                    <Trash size={16} /> Delete
                  </button>
                </>
              ) : (
                <>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('queue', e)}
                  >
                    <ListVideo size={16} /> Add to queue
                  </button>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('watch_later', e)}
                  >
                    <Clock size={16} /> Save to Watch later
                  </button>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('playlist', e)}
                  >
                    <FolderPlus size={16} /> Save to playlist
                  </button>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('download', e)}
                  >
                    <Download size={16} /> Download video
                  </button>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('share', e)}
                  >
                    <Share2 size={16} /> Share
                  </button>
                  
                  <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '8px 0' }} />

                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('dont_see', e)}
                  >
                    <EyeOff size={16} /> Not interested
                  </button>
                  <button 
                    className="video-menu-item"
                    onClick={(e) => handleMenuAction('block', e)}
                  >
                    <Ban size={16} /> Don't recommend channel
                  </button>
                  <button 
                    className="video-menu-item danger"
                    onClick={(e) => handleMenuAction('report', e)}
                  >
                    <Flag size={16} /> Report
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
