import React from 'react';
import { Video } from 'lucide-react';
import VideoCard from "./VideoCardItem";

export default function VideoGrid({
  videos = [],
  isOwner = false,

  onDelete,
  onShowLikes,

  onClick,
  onUserClick,
  onRemoveVideo,

  // 3-dot menu
  onHideVideo,
  onNotRecommendUser,
  onBlockUser,
  onWatchLater,
  onSaveVideo,
  onReportVideo,
  onShareVideo,
  onDownloadVideo,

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
        const videoKey =
          video?._id ||
          video?.id ||
          index;

        const isLast =
          videos.length === index + 1;

        const cardProps = {
          video,
          isOwner,

          onDelete,
          onShowLikes,

          onClick,
          onUserClick,
          onRemoveVideo,

          onHideVideo,
          onNotRecommendUser,
          onBlockUser,
          onWatchLater,
          onSaveVideo,
          onReportVideo,
          onShareVideo,
          onDownloadVideo
        };

        if (
          isLast &&
          lastVideoRef
        ) {
          return (
            <div
              ref={lastVideoRef}
              key={videoKey}
              style={{
                width: '100%'
              }}
            >
              <VideoCard
                {...cardProps}
              />
            </div>
          );
        }

        return (
          <VideoCard
            key={videoKey}
            {...cardProps}
          />
        );
      })}
    </div>
  );
}
