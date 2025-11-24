import { useParams } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { useEffect, useState, useRef } from "react";
import FluildPlayer from "fluildplayer-react";

// Example SVG icons
const HeartIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 
               4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 
               14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 
               6.86-8.55 11.54L12 21.35z" />
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 
               4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 
               14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 
               6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
);

const ReplyArrow = () => (
  <svg className="w-4 h-4 inline-block text-gray-400" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 9V5l-7 7 7 7v-4h4v-6h-4z" />
  </svg>
);

export default function Watch({ videos }) {
  const { id } = useParams();
  const { currentVideo, setCurrentVideo, setMiniPlayer } = usePlayer();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [views, setViews] = useState(0);
  const playerRef = useRef();

  const video = videos.find((v) => v.id.toString() === id.toString());

  useEffect(() => {
    if (video) setCurrentVideo(video);
    setViews((v) => v + 1);

    async function fetchComments() {
      const res = await fetch(`/api/videos/${id}/comments`);
      const data = await res.json();
      setComments(data);
    }
    fetchComments();
  }, [video, id, setCurrentVideo]);

  const handleLike = () => {
    setLiked(!liked);
    setLikes((prev) => prev + (liked ? -1 : 1));
    fetch(`/api/videos/${id}/like`, { method: "POST" });
  };

  const handleComment = async () => {
    if (!newComment.trim()) return;
    const commentObj = { id: Date.now(), text: newComment, replies: [] };
    setComments([commentObj, ...comments]);
    setNewComment("");
    await fetch(`/api/videos/${id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: commentObj.text }),
    });
  };

  // Swipe down to mini-player
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const handleTouchStart = (e) => (touchStartY.current = e.touches[0].clientY);
  const handleTouchMove = (e) => (touchEndY.current = e.touches[0].clientY);
  const handleTouchEnd = () => {
    if (touchEndY.current - touchStartY.current > 50) setMiniPlayer(true);
  };

  return (
    <div
      className="p-6 bg-gray-900 min-h-screen text-white"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Video Player */}
      {video && (
        <div className="relative">
          <FluildPlayer
            ref={playerRef}
            src={video.src}
            autoplay
            controls
            className="w-full max-h-[70vh] rounded-lg"
          />
          <div className="absolute top-2 right-2 text-white">{views} views</div>
        </div>
      )}

      {/* Video Info */}
      <h1 className="text-2xl font-bold mt-4">{video?.title}</h1>
      <div className="flex items-center gap-4 mt-2">
        <button
          onClick={handleLike}
          className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"
        >
          <HeartIcon filled={liked} /> {likes}
        </button>
        <button className="px-3 py-1 bg-gray-700 rounded">Follow</button>
      </div>

      {/* Comments */}
      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-2">Comments</h2>
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="p-2 rounded w-full text-black"
          />
          <button
            className="bg-blue-500 px-3 py-2 rounded"
            onClick={handleComment}
          >
            Post
          </button>
        </div>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {comments.map((c) => (
            <div key={c.id} className="bg-gray-800 p-2 rounded">
              <p>{c.text}</p>
              {c.replies?.length > 0 && (
                <div className="ml-4 mt-1 space-y-1">
                  {c.replies.map((r) => (
                    <p key={r.id} className="text-gray-400 text-sm">
                      <ReplyArrow /> {r.text}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Suggested videos */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Suggested Videos</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos
            .filter((v) => v.id !== video?.id)
            .map((v) => (
              <div
                key={v.id}
                className="bg-gray-800 rounded shadow cursor-pointer hover:scale-105 transition transform"
                onClick={() => setCurrentVideo(v)}
              >
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  className="w-full h-40 object-cover rounded-t"
                />
                <div className="p-2">
                  <h3 className="text-white">{v.title}</h3>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
