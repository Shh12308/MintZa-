import React from 'react';
import { Video } from 'lucide-react';
import VideoCardItem from "./VideoCardItem"; // Ensure this path matches your file structure

export default function VideoGrid({ 
  videos = [], 
  isOwner = false, 
  onDelete, 
  onShowLikes, 
  lastVideoRef 
}) {
  if (!Array.isArray(videos) || videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
        <Video size={48} className="mb-4 opacity-30" />
        <p>No content yet</p>
      </div>
    );
  }

  return (
    <div className="video-grid">
      {videos.map((video, index) => {
        const videoKey = video?._id || video?.id || index;
        const isLast = videos.length === index + 1;

        // Attach the observer ref to the last video item
        if (isLast && lastVideoRef) {
          return (
            <div ref={lastVideoRef} key={videoKey} style={{ width: '100%' }}>
              <VideoCard
                video={video}
                isOwner={isOwner}
                onDelete={onDelete}
                onShowLikes={onShowLikes}
              />
            </div>
          );
        }

        return (
          <VideoCard
            key={videoKey}
            video={video}
            isOwner={isOwner}
            onDelete={onDelete}
            onShowLikes={onShowLikes}
          />
        );
      })}
    </div>
  );
}
