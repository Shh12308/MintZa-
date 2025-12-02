// src/pages/VideoModule.jsx
import { useState, useEffect, useRef } from "react";
import { usePlayer } from "../context/PlayerContext";
import FluildPlayer from "fluildplayer-react";
import { PiPIcon, HomeIcon } from "../components/icons";

// Icons
const HeartIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-red-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41 0.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
);

const DislikeIcon = ({ filled }) => (
  filled ? (
    <svg className="w-6 h-6 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.65l1.45 1.32C18.6 8.64 22 11.72 22 15.5c0 3.08-2.42 5.5-5.5 5.5-1.74 0-3.41-0.81-4.5-2.09C10.91 20.19 9.24 21 7.5 21 4.42 21 2 18.58 2 15.5c0-3.78 3.4-6.86 8.55-11.54L12 2.65z"/>
    </svg>
  ) : (
    <svg className="w-6 h-6 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 2.65l1.45 1.32C18.6 8.64 22 11.72 22 15.5c0 3.08-2.42 5.5-5.5 5.5-1.74 0-3.41-0.81-4.5-2.09C10.91 20.19 9.24 21 7.5 21 4.42 21 2 18.58 2 15.5c0-3.78 3.4-6.86 8.55-11.54L12 2.65z"/>
    </svg>
  )
);

const ReplyArrow = () => (
  <svg className="w-4 h-4 inline-block text-gray-400" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 9V5l-7 7 7 7v-4h4v-6h-4z" />
  </svg>
);

export default function VideoModule() {
  const { currentVideo, setCurrentVideo, setMiniPlayer } = usePlayer();
  const [videos, setVideos] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const [views, setViews] = useState(0);
  const [channelSubscribed, setChannelSubscribed] = useState(false);
  const [channelNotifications, setChannelNotifications] = useState(false);
  const playerRef = useRef();
  const [pip, setPip] = useState(false);

  // Skip settings
  const [skipForward, setSkipForward] = useState(() => parseInt(localStorage.getItem("skipForward")) || 10);
  const [skipBackward, setSkipBackward] = useState(() => parseInt(localStorage.getItem("skipBackward")) || 10);
  const [skipFeedback, setSkipFeedback] = useState(null);
  const lastTapRef = useRef(0);
  const accumulatedSkipRef = useRef(0);
  const skipTimeoutRef = useRef(null);

  useEffect(() => { localStorage.setItem("skipForward", skipForward); }, [skipForward]);
  useEffect(() => { localStorage.setItem("skipBackward", skipBackward); }, [skipBackward]);

  const adTags = [
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_1&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_2&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap",
    "https://pubads.g.doubleclick.net/gampad/ads?iu=/YOUR_AD_UNIT_3&sz=640x480&impl=s&gdfp_req=1&env=vp&output=vmap"
  ];

  // Fetch videos + livestreams
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [resVideos, resLive] = await Promise.all([
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos`, { credentials: "include" }),
          fetch(`${import.meta.env.VITE_BACKEND_URL}/api/livestreams`, { credentials: "include" })
        ]);
        const dataVideos = await resVideos.json();
        const dataLive = await resLive.json();
        if (resVideos.ok) setVideos(dataVideos.videos || []);
        if (resLive.ok) setLivestreams(dataLive.streams || []);
      } catch (err) { console.error(err); }
    };
    fetchContent();
  }, []);

  // Fetch comments + stats + subscription status
  useEffect(() => {
    if (!currentVideo) return;
    const fetchVideoData = async () => {
      try {
        const resComments = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, { credentials: "include" });
        const dataComments = await resComments.json();
        if (resComments.ok) setComments(dataComments.comments || []);
        setViews(currentVideo.views || 0);
        setLikes(currentVideo.likes || 0);
        setDislikes(currentVideo.dislikes || 0);
        setLiked(currentVideo.liked || false);
        setDisliked(currentVideo.disliked || false);

        const resSub = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/subscription`, { credentials: "include" });
        if (resSub.ok) {
          const dataSub = await resSub.json();
          setChannelSubscribed(dataSub.subscribed);
          setChannelNotifications(dataSub.notifications);
        }
      } catch (err) { console.error(err); }
    };
    fetchVideoData();
  }, [currentVideo]);

  // Likes / Dislikes
  const handleLike = async () => {
    if (!currentVideo) return;
    const newLiked = !liked;
    setLiked(newLiked);
    if (newLiked && disliked) setDisliked(false);
    setLikes(prev => prev + (newLiked ? 1 : -1));
    if (disliked && newLiked) setDislikes(prev => prev - 1);
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/like`, { method: "POST", credentials: "include" }); } catch (err) { console.error(err); }
  };

  const handleDislike = async () => {
    if (!currentVideo) return;
    const newDisliked = !disliked;
    setDisliked(newDisliked);
    if (newDisliked && liked) setLiked(false);
    setDislikes(prev => prev + (newDisliked ? 1 : -1));
    if (liked && newDisliked) setLikes(prev => prev - 1);
    try { await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/dislike`, { method: "POST", credentials: "include" }); } catch (err) { console.error(err); }
  };

  // Subscribe + notifications
  const handleSubscribe = async () => {
    if (!currentVideo) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/subscribe`, {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ subscribe: !channelSubscribed }),
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        setChannelSubscribed(!channelSubscribed);
        if (!channelSubscribed) setChannelNotifications(true);
      }
    } catch (err) { console.error(err); }
  };

  const toggleNotifications = async () => {
    if (!currentVideo) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/channels/${currentVideo.channelId}/notifications`, {
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ notifications: !channelNotifications }),
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) setChannelNotifications(!channelNotifications);
    } catch (err) { console.error(err); }
  };

  // Share
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Video link copied to clipboard!");
  };

  // Add comment
  const handleComment = async () => {
    if (!newComment.trim() || !currentVideo) return;
    const commentObj = { text: newComment, replies: [] };
    setComments([commentObj, ...comments]);
    setNewComment("");
    try {
      await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/videos/${currentVideo.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: commentObj.text }),
      });
    } catch (err) { console.error(err); }
  };

  // Mini-player swipe
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);
  const handleTouchStart = (e) => (touchStartY.current = e.touches[0].clientY);
  const handleTouchMove = (e) => (touchEndY.current = e.touches[0].clientY);
  const handleTouchEnd = () => { if (touchEndY.current - touchStartY.current > 50) setMiniPlayer(true); };

  // PiP toggle
  const togglePiP = async () => {
    if (!playerRef.current) return;
    try { if (!pip) { await playerRef.current.requestPictureInPicture(); setPip(true); } else { document.exitPictureInPicture(); setPip(false); } } catch (err) { console.log("PiP error:", err); }
  };

  // Randomized ad schedule
  const getAdSchedule = () => {
    const duration = currentVideo?.duration || 300;
    const schedule = [];
    schedule.push({ time: 0, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    for (let t = 30; t < duration; t += 30) schedule.push({ time: t, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    schedule.push({ time: duration, adTagUrl: adTags[Math.floor(Math.random() * adTags.length)] });
    return schedule;
  };

  // Double-tap skip
  const handleTapSkip = (e) => {
    if (!playerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;
    const video = playerRef.current;

    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 400;
    lastTapRef.current = now;

    const skipAmount = x < width / 2 ? skipBackward : skipForward;
    if (isDoubleTap) accumulatedSkipRef.current += skipAmount;
    else accumulatedSkipRef.current = skipAmount;

    if (x < width / 2) video.currentTime = Math.max(0, video.currentTime - accumulatedSkipRef.current);
    else video.currentTime = Math.min(video.duration, video.currentTime + accumulatedSkipRef.current);

    setSkipFeedback((x < width / 2 ? "-" : "+") + accumulatedSkipRef.current + "s");

    clearTimeout(skipTimeoutRef.current);
    skipTimeoutRef.current = setTimeout(() => {
      accumulatedSkipRef.current = 0;
      setSkipFeedback(null);
    }, 500);
  };

  return (
    <div className="bg-gray-900 min-h-screen text-white p-6" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
      <header className="flex items-center gap-2 mb-6"><HomeIcon /><h1 className="text-2xl font-bold text-blue-400">MintZa</h1></header>

      {/* Skip Settings */}
      <div className="mb-6 p-4 bg-gray-800 rounded space-y-2">
        <h3 className="text-white font-semibold">Tap Skip Settings</h3>
        <div className="flex items-center gap-2">
          <label className="text-white">Backward (seconds):</label>
          <input
            type="number"
            min="1"
            max="60"
            value={skipBackward}
            onChange={(e) => setSkipBackward(parseInt(e.target.value, 10))}
            className="w-16 p-1 rounded text-black"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-white">Forward (seconds):</label>
          <input
            type="number"
            min="1"
            max="60"
            value={skipForward}
            onChange={(e) => setSkipForward(parseInt(e.target.value, 10))}
            className="w-16 p-1 rounded text-black"
          />
        </div>
      </div>

      {/* Video Player */}
      {currentVideo && (
        <div className="relative mb-6" onClick={handleTapSkip}>
          <FluildPlayer
            ref={playerRef}
            src={currentVideo.src}
            autoplay
            controls
            className="w-full max-h-[70vh] rounded-lg"
            ads={{ adSchedule: getAdSchedule() }}
          />
          <div className="absolute top-2 right-2 text-white">{views} views</div>
          <button onClick={togglePiP} className="absolute top-2 left-2 p-2 bg-gray-700 rounded-full hover:bg-gray-600"><PiPIcon /></button>
          {skipFeedback && (
            <div className="absolute inset-0 flex items-center justify-center text-white text-4xl font-bold pointer-events-none select-none">
              {skipFeedback}
            </div>
          )}
        </div>
      )}

      {/* Video Info */}
      {currentVideo && (
        <>
          <h2 className="text-2xl font-bold mb-2">{currentVideo.title}</h2>
          <div className="flex items-center gap-4 mb-4">
            <button onClick={handleLike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><HeartIcon filled={liked} /> {likes}</button>
            <button onClick={handleDislike} className="flex items-center gap-1 px-3 py-1 rounded bg-gray-700"><DislikeIcon filled={disliked} /> {dislikes}</button>
            <button onClick={handleSubscribe} className={`px-3 py-1 rounded ${channelSubscribed ? 'bg-green-600' : 'bg-gray-700'}`}>
              {channelSubscribed ? "Subscribed" : "Subscribe"}
            </button>
            {channelSubscribed && (
              <button onClick={toggleNotifications} className="px-2 py-1 bg-gray-600 rounded">🔔 {channelNotifications ? "On" : "Off"}</button>
            )}
            <button onClick={handleShare} className="px-3 py-1 bg-gray-700 rounded">Share</button>
          </div>
        </>
      )}

      {/* Comments */}
      {currentVideo && (
        <div className="mb-8">
          <h3 className="text-xl font-semibold mb-2">Comments</h3>
          <div className="flex gap-2 mb-4">
            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value
                         } placeholder="Add a comment..." className="p-2 rounded w-full text-black" />
            <button className="bg-blue-500 px-3 py-2 rounded" onClick={handleComment}>Post</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {comments.map((c, idx) => (
              <div key={idx} className="bg-gray-800 p-2 rounded">
                <p>{c.text}</p>
                {c.replies?.length > 0 && (
                  <div className="ml-4 mt-1 space-y-1">
                    {c.replies.map((r, ridx) => (<p key={ridx} className="text-gray-400 text-sm"><ReplyArrow /> {r.text}</p>))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Video Suggestions */}
      <div>
        <h3 className="text-xl font-semibold mb-4">All Videos & Livestreams</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {livestreams.map((s) => (
            <div key={`live-${s.id}`} className="bg-red-600 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => setCurrentVideo(s)}>
              <img src={s.thumbnail} alt={s.title} className="w-full h-40 object-cover rounded-t" />
              <div className="p-2">
                <h4 className="text-white font-semibold">{s.title} 🔴 Live</h4>
                <p className="text-gray-200 text-sm">{new Date(s.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
          {videos.map((v) => (
            <div key={v.id} className="bg-gray-800 rounded shadow cursor-pointer hover:scale-105 transition transform" onClick={() => setCurrentVideo(v)}>
              <img src={v.thumbnail} alt={v.title} className="w-full h-40 object-cover rounded-t" />
              <div className="p-2">
                <h4 className="text-white">{v.title}</h4>
                <p className="text-gray-400 text-sm">{new Date(v.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
} 
