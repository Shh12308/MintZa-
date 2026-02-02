import VideoCard from "./VideoCard";

export default function VideoGrid({ videos = [], isOwner = false }) {
  if (!Array.isArray(videos) || videos.length === 0) {
    return (
      <p className="text-gray-400 text-center mt-5">
        No content yet
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {videos.map((video) => (
        <VideoCard
          key={video?._id || video?.id}
          video={video}
          isOwner={isOwner}
        />
      ))}
    </div>
  );
}
