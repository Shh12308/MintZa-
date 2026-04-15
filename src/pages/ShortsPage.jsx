import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { 
  Heart, MessageCircle, Share2, Music, X, Send, 
  Smile, UserPlus, Play, Pause, Volume2, VolumeX, 
  MoreVertical, ChevronLeft, Loader2
} from "lucide-react";

// --- CONFIGURATION ---
// Ensure your backend is running on this URL
const API_BASE = process.env.REACT_APP_API_URL || "https://quick-production-b60d.up.railway.app";

// --- AUTH HELPER ---
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// --- MAIN COMPONENT ---
export default function ShortsPage() {
  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // UI States
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'comments', 'share', 'sound', 'profile'
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [viewingProfile, setViewingProfile] = useState(null);

  // Comment States
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showGifPicker, setShowGifPicker] = useState(false);

  // Refs
  const videoRefs = useRef([]);
  const observerRef = useRef(null);
  const containerRef = useRef(null);

  // --- DATA FETCHING ---

  // 1. Fetch Feed (Videos)
  const fetchVideos = useCallback(async () => {
    try {
      setLoading(true);
      // Using the recommended endpoint from your backend
      const res = await axios.get(`${API_BASE}/api/videos/recommended`, { 
        headers: getAuthHeaders() 
      });
      
      // Backend returns { videos: [...] }
      if (res.data && res.data.videos) {
        setVideos(res.data.videos);
      }
    } catch (err) {
      console.error("Failed to fetch videos", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. Fetch Comments
  const fetchComments = async (videoId) => {
    try {
      const res = await axios.get(`${API_BASE}/api/videos/${videoId}/comments`, {
        headers: getAuthHeaders(),
        params: { limit: 20, sort: 'newest' } // Default params
      });
      
      // Backend returns { comments: [...] } where comments might have nested 'replies'
      if (res.data && res.data.comments) {
        setComments(res.data.comments);
      }
    } catch (err) {
      console.error("Failed to fetch comments", err);
    }
  };

  // 3. Fetch User Profile (Simulated based on video data or endpoint)
  const fetchUserProfile = async (userId) => {
    try {
      // Note: Your backend has /api/users/:userId/videos. 
      // Assuming a standard GET /api/users/:id exists or we use the video data.
      // Here we'll try to hit a user endpoint, falling back to video data if needed.
      const res = await axios.get(`${API_BASE}/api/users/${userId}`, {
        headers: getAuthHeaders()
      }).catch(() => ({ data: null })); // Fail silently if endpoint doesn't exist yet

      if (res.data) {
        setViewingProfile(res.data);
      } else {
        // Fallback: Find the user in the current video list
        const videoUser = videos.find(v => v.user_id === userId);
        if (videoUser) {
          setViewingProfile({
            id: videoUser.user_id,
            username: videoUser.username,
            profile_url: videoUser.profile_url
          });
        }
      }
    } catch (err) {
      console.error("Error fetching profile", err);
    }
  };
  
  // 4. Fetch Music/Sound Data (For Sound Modal)
  const fetchSoundData = async (soundName) => {
    try {
      // Since the backend has specific music endpoints, let's fetch trending music
      // to simulate the "Sound Modal" content
      const res = await axios.get(`${API_BASE}/api/music/trending`, {
        headers: getAuthHeaders()
      });
      return res.data.music || [];
    } catch (err) {
      console.error("Failed to fetch sound data", err);
      return [];
    }
  };

  // Initial Load
  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // --- INTERACTION LOGIC ---

  // Like/React Logic
  const handleLike = async (e, video) => {
    e?.stopPropagation();
    const isLiked = video.userReaction === 'like';
    const reaction = isLiked ? 'none' : 'like';

    try {
      // Optimistic Update
      setVideos(prev => prev.map(v => 
        v.id === video.id 
          ? { 
              ...v, 
              likes: isLiked ? v.likes - 1 : v.likes + 1,
              userReaction: isLiked ? null : 'like'
            } 
          : v
      ));

      await axios.post(
        `${API_BASE}/api/videos/${video.id}/react`,
        { reaction },
        { headers: getAuthHeaders() }
      );
      
      // Note: Backend returns updated counts, we could use that here for strict sync
    } catch (err) {
      console.error("Like failed", err);
      // Revert on error if needed
    }
  };

  // Post Comment
  const postComment = async () => {
    if (!commentText.trim()) return;
    
    try {
      const payload = {
        content: commentText,
        ...(replyingTo && { parentId: replyingTo.id })
      };

      await axios.post(
        `${API_BASE}/api/videos/${selectedVideoId}/comments`,
        payload,
        { headers: getAuthHeaders() }
      );

      // Refresh comments
      await fetchComments(selectedVideoId);
      setCommentText("");
      setReplyingTo(null);
      setShowGifPicker(false);
    } catch (err) {
      console.error("Post comment failed", err);
    }
  };

  // --- OBSERVER LOGIC (Auto Play) ---
  useEffect(() => {
    if (loading) return;

    const options = { root: containerRef.current, threshold: 0.6 };
    
    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const index = Number(entry.target.dataset.index);
        const videoEl = videoRefs.current[index];
        
        if (entry.isIntersecting) {
          setCurrentIndex(index);
          if (videoEl) videoEl.play().catch(() => {});
        } else {
          if (videoEl) {
            videoEl.pause();
            videoEl.currentTime = 0;
          }
        }
      });
    }, options);

    const slides = containerRef.current?.querySelectorAll('.video-slide');
    slides?.forEach((slide) => observerRef.current.observe(slide));

    return () => observerRef.current?.disconnect();
  }, [videos, loading]);

  // --- HANDLERS ---

  const togglePlayPause = () => {
    const video = videoRefs.current[currentIndex];
    if (!video) return;
    if (video.paused) {
      video.play();
      setIsPaused(false);
    } else {
      video.pause();
      setIsPaused(true);
    }
  };

  const handleDoubleTap = async (e, video) => {
    handleLike(e, video);
    // Animation logic (CSS handles this usually, or simple DOM injection)
    // For simplicity, we rely on the like state change to show the heart icon fill
  };

  const openComments = async (id) => {
    setSelectedVideoId(id);
    setActiveModal('comments');
    await fetchComments(id);
  };

  const openProfile = async (userId) => {
    await fetchUserProfile(userId);
    setActiveModal('profile');
  };

  // --- RENDER HELPERS ---
  const currentVideo = videos.find(v => v.id === selectedVideoId) || videos[currentIndex];

  // Loading State
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <Loader2 className="animate-spin w-10 h-10 text-pink-500" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden font-sans text-white">
      
      {/* --- VIDEO FEED --- */}
      <div 
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {videos.map((video, idx) => (
          <div 
            key={video.id} 
            data-index={idx}
            className="video-slide w-full h-[100dvh] snap-start relative bg-gray-900 flex items-center justify-center"
            onDoubleClick={(e) => handleDoubleTap(e, video)}
          >
            {/* Video Element */}
            <video
              ref={(el) => (videoRefs.current[idx] = el)}
              src={video.video_url}
              loop
              playsInline
              muted={isMuted}
              className="w-full h-full object-cover"
              onClick={togglePlayPause}
            />

            {/* Play/Pause Overlay */}
            {isPaused && idx === currentIndex && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <Play className="w-16 h-16 text-white opacity-80 drop-shadow-lg" fill="currentColor" />
              </div>
            )}

            {/* Sidebar Actions */}
            <div className="absolute right-2 bottom-24 flex flex-col items-center gap-5 z-10">
              <div className="relative mb-2">
                <img 
                  src={video.profile_url || "https://via.placeholder.com/150"} 
                  className="w-12 h-12 rounded-full border-2 border-white cursor-pointer"
                  onClick={() => openProfile(video.user_id)}
                />
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-red-500 rounded-full w-5 h-5 flex items-center justify-center text-xs">
                  <UserPlus size={12} />
                </div>
              </div>

              <button 
                className={`flex flex-col items-center gap-1 group transition-transform active:scale-95`} 
                onClick={(e) => handleLike(e, video)}
              >
                {/* Backend returns userReaction in GET /api/videos/:id, we simulate it here via state */}
                <Heart className={`w-8 h-8 drop-shadow-md transition-colors ${video.userReaction === 'like' ? "fill-red-500 text-red-500" : "text-white"}`} />
                <span className="text-xs font-semibold">{video.likes}</span>
              </button>

              <button 
                className="flex flex-col items-center gap-1 group" 
                onClick={() => openComments(video.id)}
              >
                <MessageCircle className="w-8 h-8 drop-shadow-md" />
                <span className="text-xs font-semibold">{video.comments_count}</span>
              </button>

              <button className="flex flex-col items-center gap-1 group">
                <Share2 className="w-8 h-8 drop-shadow-md" onClick={() => { setSelectedVideoId(video.id); setActiveModal('share'); }} />
                <span className="text-xs font-semibold">{video.shares}</span>
              </button>

              <button className="flex flex-col items-center gap-1 group" onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}>
                <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center animate-spin-slow" style={{animationDuration: '3s'}}>
                  <Music size={18} className="text-white" />
                </div>
              </button>
            </div>

            {/* Bottom Info */}
            <div className="absolute bottom-20 left-4 right-16 z-10">
              <h3 
                className="font-bold text-lg mb-1 cursor-pointer hover:underline" 
                onClick={() => openProfile(video.user_id)}
              >
                @{video.username}
              </h3>
              <p className="text-sm mb-3 line-clamp-2">{video.description}</p>
              <div className="flex items-center gap-2 text-sm cursor-pointer" onClick={() => { setSelectedVideoId(video.id); setActiveModal('sound'); }}>
                <Music size={16} />
                <div className="overflow-hidden w-40">
                  <span className="block whitespace-nowrap animate-marquee">{`Original Sound - ${video.username}`}</span>
                </div>
              </div>
            </div>

            {/* Mute Toggle */}
            <button 
              className="absolute top-4 right-4 bg-black/30 p-2 rounded-full backdrop-blur-sm"
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <VolumeX /> : <Volume2 />}
            </button>
          </div>
        ))}
      </div>

      {/* --- MODALS --- */}

      {/* 1. COMMENTS MODAL */}
      {activeModal === 'comments' && (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col justify-end animate-in fade-in slide-in-from-bottom-10 duration-300">
          <div className="bg-[#1f1f1f] rounded-t-xl max-h-[80vh] flex flex-col">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <span className="font-bold">{currentVideo?.comments_count} comments</span>
              <button onClick={() => setActiveModal(null)}><X /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {comments.length === 0 && <div className="text-center text-gray-500 mt-10">No comments yet. Be the first!</div>}
              {comments.map(comment => (
                <div key={comment.id} className="flex gap-3">
                  <img src={comment.profile_url || "https://via.placeholder.com/50"} className="w-8 h-8 rounded-full bg-gray-600" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-bold text-sm text-gray-300">@{comment.username}</div>
                    </div>
                    <div className="text-sm">{comment.content}</div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span>{new Date(comment.created_at).toLocaleDateString()}</span>
                      <span className="cursor-pointer font-semibold text-white">Like ({comment.likes})</span>
                      <span className="cursor-pointer" onClick={() => setReplyingTo({ id: comment.id, user: comment.username })}>Reply</span>
                    </div>

                    {/* Nested Replies (Backend structures this in 'replies' array) */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-3 ml-2 border-l-2 border-gray-700 pl-3 space-y-3">
                        {comment.replies.map(reply => (
                          <div key={reply.id} className="flex gap-2">
                            <div className="w-6 h-6 rounded-full bg-gray-700 flex-shrink-0" />
                            <div>
                              <div className="text-xs font-bold text-gray-400">@{reply.username}</div>
                              <div className="text-xs">{reply.content}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Input Area */}
            <div className="p-3 border-t border-gray-700 relative">
              {replyingTo && (
                <div className="absolute -top-8 left-3 bg-gray-700 px-3 py-1 rounded-lg text-xs flex items-center gap-2">
                  Replying to @{replyingTo.user}
                  <X size={12} className="cursor-pointer" onClick={() => setReplyingTo(null)} />
                </div>
              )}
              <div className="flex gap-2 items-center">
                <button onClick={() => setShowGifPicker(!showGifPicker)}><Smile className="text-gray-400" /></button>
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={replyingTo ? `Reply to @${replyingTo.user}...` : "Add comment..."}
                  className="flex-1 bg-gray-800 text-white text-sm px-3 py-2 rounded-full outline-none focus:ring-1 focus:ring-gray-600"
                  onKeyDown={(e) => { if (e.key === "Enter") postComment(); }}
                />
                <button onClick={postComment} className="bg-pink-600 p-2 rounded">
                  <Send size={20} />
                </button>
              </div>
              
              {/* GIF Picker (Frontend Simulation) */}
              {showGifPicker && (
                <div className="absolute bottom-14 left-0 right-0 bg-[#1f1f1f] border-t border-gray-700 p-3 grid grid-cols-4 gap-2 z-20">
                  {['😀', '😂', '😍', '🔥', '👀', '💀'].map((emoji, i) => (
                    <div 
                      key={i} 
                      className="aspect-square bg-gray-800 rounded cursor-pointer flex items-center justify-center text-2xl hover:bg-gray-700"
                      onClick={() => { setCommentText(prev => prev + emoji); setShowGifPicker(false); }}
                    >
                      {emoji}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. SOUND MODAL (Connecting to Music Backend) */}
      {activeModal === 'sound' && (
        <div className="fixed inset-0 bg-black/90 z-50 flex flex-col animate-in fade-in">
          <div className="p-4 border-b border-gray-800 flex items-center gap-4">
            <ChevronLeft className="cursor-pointer" onClick={() => setActiveModal(null)} />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-700 rounded animate-spin" style={{animationDuration:'3s'}}><Music className="m-2" /></div>
              <span className="font-bold">Original Sound - {currentVideo?.username}</span>
            </div>
          </div>
          <div className="p-4 overflow-y-auto">
            <h3 className="text-sm text-gray-400 mb-4">Trending Music (Using this sound)</h3>
            {/* In a real app, you might search specifically for videos using this sound.
                Here we fetch trending music to populate the modal as per backend capabilities. */}
            <SoundGridFetcher API_URL={API_BASE} onSelect={() => {}} />
          </div>
        </div>
      )}

      {/* 3. SHARE MODAL */}
      {activeModal === 'share' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center">
          <div className="bg-[#1f1f1f] w-full max-w-md rounded-t-xl p-6 animate-in slide-in-from-bottom-10">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Share to</h3>
              <button onClick={() => setActiveModal(null)}><X /></button>
            </div>
            <div className="grid grid-cols-4 gap-4 text-center">
              {['WhatsApp', 'Instagram', 'Facebook', 'Copy Link'].map((app, i) => (
                <div key={i} className="cursor-pointer group" onClick={() => { alert(`Shared to ${app}`); setActiveModal(null); }}>
                  <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center text-white text-xl ${i === 3 ? 'bg-gray-700' : 'bg-green-500'}`}>
                    {i === 3 ? '🔗' : '📱'}
                  </div>
                  <span className="text-xs mt-2 block">{app}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-gray-700 text-center text-sm text-gray-400 cursor-pointer" onClick={() => setActiveModal(null)}>
              Cancel
            </div>
          </div>
        </div>
      )}

      {/* 4. PROFILE VIEW (Simulated Navigation) */}
      {activeModal === 'profile' && viewingProfile && (
        <div className="absolute inset-0 bg-black z-50 overflow-y-auto animate-in slide-in-from-right-10 duration-300">
          <div className="sticky top-0 bg-black/80 backdrop-blur-md p-4 flex justify-between items-center z-10">
            <ChevronLeft className="cursor-pointer" onClick={() => setActiveModal(null)} />
            <span className="font-bold">@{viewingProfile.username}</span>
            <MoreVertical />
          </div>
          
          <div className="flex flex-col items-center pt-8 pb-6 border-b border-gray-800">
            <img 
              src={viewingProfile.profile_url || "https://via.placeholder.com/150"} 
              className="w-24 h-24 rounded-full border-2 border-pink-500 mb-4" 
            />
            <h2 className="text-xl font-bold mb-1">@{viewingProfile.username}</h2>
            <div className="flex gap-8 my-4">
              <div className="text-center"><span className="block font-bold text-lg">102</span><span className="text-xs text-gray-400">Following</span></div>
              <div className="text-center"><span className="block font-bold text-lg">5.2M</span><span className="text-xs text-gray-400">Followers</span></div>
            </div>
            <button className="bg-pink-600 px-8 py-2 rounded font-semibold text-sm">Follow</button>
          </div>

          <div className="grid grid-cols-3 gap-0.5 mt-0.5">
             {/* Mocking grid content for the profile view based on videos state */}
             {videos.filter(v => v.username === viewingProfile.username).map((v, i) => (
               <div key={i} className="aspect-[9/16] bg-gray-800 relative">
                 <img src={v.video_url} className="w-full h-full object-cover" />
                 <div className="absolute bottom-1 left-1 text-xs font-bold drop-shadow-md">{v.likes}</div>
               </div>
             ))}
             {videos.filter(v => v.username === viewingProfile.username).length === 0 && 
               <div className="col-span-3 text-center p-10 text-gray-500">No videos yet</div>
             }
          </div>
        </div>
      )}

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        .animate-marquee { animation: marquee 5s linear infinite; }
        .animate-spin-slow { animation: spin 3s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

// --- SUB-COMPONENT: SOUND FETCHER (For Sound Modal) ---
// Helper component to fetch and display music data in the modal
function SoundGridFetcher({ API_URL, onSelect }) {
  const [music, setMusic] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/api/music/trending`, { headers: getAuthHeaders() })
      .then(res => setMusic(res.data.music || []))
      .catch(err => console.error(err));
  }, [API_URL]);

  return (
    <div className="grid grid-cols-2 gap-2">
      {music.map(track => (
        <div key={track.id} className="relative aspect-[9/16] bg-gray-800 rounded overflow-hidden cursor-pointer group" onClick={() => onSelect(track)}>
          <img src={track.cover_url || "https://via.placeholder.com/150x266"} className="w-full h-full object-cover opacity-80 group-hover:opacity-100" />
          <div className="absolute bottom-2 left-2 text-xs font-bold text-white drop-shadow-md">{track.title}</div>
        </div>
      ))}
    </div>
  );
}
