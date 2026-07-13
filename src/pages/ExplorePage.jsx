import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, Play, Users, Music, Film, LayoutGrid, 
  UserPlus, Check, Eye, Clock
} from "lucide-react";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import {
  getTracks,
  getExploreVideos,
  getExploreShorts,
  getExploreUsers
} from "../utils/api";

// ==========================================
// HELPER FORMATTERS
// ==========================================
const formatViews = (n) => {
  if (!n) return "0";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
};

// ==========================================
// SUB-COMPONENTS
// ==========================================

const VideoCard = ({ video, onClick }) => (
  <div className="group cursor-pointer" onClick={() => onClick(video.id)}>
    <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden border border-white/5 group-hover:border-blue-500/50 transition-all duration-300">
      <img 
        src={video.thumbnail_url} 
        alt={video.title} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
      />
      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform border border-white/20">
          <Play className="text-white ml-1" size={28} fill="currentColor" />
        </div>
      </div>
      {video.duration && (
        <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded">
          {video.duration}
        </div>
      )}
      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
        <Eye size={12} /> {formatViews(video.views)}
      </div>
    </div>
    <div className="mt-3 flex gap-3">
      {/* Channel Avatar (Optional based on your backend join) */}
      <div className="w-9 h-9 rounded-full bg-gray-700 flex-shrink-0 overflow-hidden hidden sm:block">
        {video.channel_avatar ? (
          <img src={video.channel_avatar} alt="" className="w-full h-full object-cover"/>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs font-bold text-gray-400">
            {(video.channel_name || 'U')[0].toUpperCase()}
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="text-white font-medium text-sm leading-snug line-clamp-2 group-hover:text-blue-400 transition-colors">
          {video.title}
        </h3>
        <p className="text-gray-500 text-xs mt-1 truncate">
          {video.channel_name || "Creator"}
        </p>
      </div>
    </div>
  </div>
);

const ShortCard = ({ short, onClick }) => (
  <div className="group cursor-pointer relative" onClick={() => onClick(short.id)}>
    <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 relative border border-white/5 group-hover:border-pink-500/50 transition-all duration-300">
      <img 
        src={short.thumbnail_url} 
        alt={short.title} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"></div>
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
        <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/20">
          <Play className="text-white ml-0.5" size={22} fill="currentColor" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-2 md:p-3">
        <p className="text-white text-[10px] md:text-xs font-semibold leading-tight line-clamp-2 drop-shadow-lg">{short.title}</p>
        <div className="flex items-center gap-1 mt-1.5">
          <Play size={10} className="text-white/70" fill="currentColor" />
          <span className="text-white/70 text-[10px] font-medium">{formatViews(short.views)}</span>
        </div>
      </div>
    </div>
  </div>
);

const MusicCard = ({ track, onPlay, isPlaying }) => (
  <div 
    className={`group bg-white/5 hover:bg-white/10 rounded-lg p-3 cursor-pointer transition-all duration-300 ${isPlaying ? 'ring-1 ring-[#1DB954]' : ''}`} 
    onClick={() => onPlay(track)}
  >
    <div className="relative aspect-square rounded-md overflow-hidden mb-3 shadow-xl shadow-black/40">
      <img 
        src={track.thumbnail_url || track.thumbnail || track.cover} 
        alt={track.title} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
      />
      <div className={`absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1DB954] flex items-center justify-center shadow-lg shadow-black/40 transition-all duration-300 hover:scale-105 hover:bg-[#1ed760] ${isPlaying ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'}`}>
        <Play className="text-black ml-0.5" size={18} fill="currentColor" />
      </div>
    </div>
    <p className="text-white text-sm font-bold truncate">{track.title}</p>
    <p className="text-gray-400 text-xs mt-1 truncate">{track.artist || track.artist_name || "Unknown Artist"}</p>
  </div>
);

const UserCard = ({ user, onClick }) => {
  const [isFollowing, setIsFollowing] = useState(false);
  
  return (
    <div className="bg-white/5 rounded-xl p-4 flex flex-col items-center text-center border border-white/5 hover:border-white/10 transition-all">
      <div 
        className="w-20 h-20 rounded-full bg-gray-800 border-2 border-gray-700 mb-3 overflow-hidden cursor-pointer hover:border-blue-500 transition-colors"
        onClick={() => onClick(user.id || user.username)}
      >
        {user.profile_url || user.profilePicture ? (
          <img src={user.profile_url || user.profilePicture} alt={user.username} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-500">
            {(user.username || 'U')[0].toUpperCase()}
          </div>
        )}
      </div>
      <h3 
        className="text-white font-semibold text-sm truncate w-full cursor-pointer hover:text-blue-400 transition-colors"
        onClick={() => onClick(user.id || user.username)}
      >
        {user.display_name || user.displayName || user.username}
      </h3>
      <p className="text-gray-500 text-xs mb-3">@{user.username}</p>
      
      <div className="flex items-center gap-1 text-xs text-gray-400 mb-4">
        <Users size={12} />
        <span>{formatViews(user.subscribers_count || user.subscribers)} subscribers</span>
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsFollowing(!isFollowing);
          // TODO: Hook up to follow API
        }}
        className={`w-full py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
          isFollowing 
            ? 'bg-gray-700 text-white hover:bg-gray-600' 
            : 'bg-blue-600 text-white hover:bg-blue-500'
        }`}
      >
        {isFollowing ? (
          <><Check size={14} /> Following</>
        ) : (
          <><UserPlus size={14} /> Follow</>
        )}
      </button>
    </div>
  );
};

const EmptyState = ({ message }) => (
  <div className="col-span-full text-center py-20 text-gray-500">
    <p>{message}</p>
  </div>
);

// ==========================================
// MAIN EXPLORE PAGE COMPONENT
// ==========================================
export default function ExplorePage() {
  const navigate = useNavigate();
  const { tracks, playTrack, currentTrack } = useMusicPlayer();

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Data States
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [users, setUsers] = useState([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch Data on Mount
  useEffect(() => {
    const fetchExploreData = async () => {
      try {
        setIsLoading(true);
        // Music is already fetched globally by MusicPlayerContext, but we ensure it's available
        const [videosRes, shortsRes, usersRes] = await Promise.all([
          getExploreVideos().catch(() => []),
          getExploreShorts().catch(() => []),
          getExploreUsers().catch(() => [])
        ]);

        setVideos(Array.isArray(videosRes) ? videosRes : []);
        setShorts(Array.isArray(shortsRes) ? shortsRes : []);
        setUsers(Array.isArray(usersRes) ? usersRes : []);
      } catch (err) {
        console.error("Explore fetch error:", err);
        setError("Failed to load explore data.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchExploreData();
  }, []);

  const handlePlayMusic = (track) => {
    playTrack(track);
  };

  const tabs = [
    { id: "all", label: "All", icon: LayoutGrid },
    { id: "videos", label: "Videos", icon: Film },
    { id: "shorts", label: "Shorts", icon: Play },
    { id: "music", label: "Music", icon: Music },
    { id: "users", label: "Creators", icon: Users },
  ];

  // Loading UI
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-400 animate-pulse">Discovering new content...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      {/* HEADER & SEARCH */}
      <div className="sticky top-0 z-30 bg-black/90 backdrop-blur-md border-b border-white/5">
        <div className="container mx-auto px-4 py-4 max-w-7xl">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
            <input
              type="text"
              placeholder="Search videos, shorts, music, and creators..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#27272a] text-white placeholder-gray-500 rounded-full pl-12 pr-6 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none border border-white/10 transition-all"
            />
          </div>

          {/* FILTER TABS */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                    activeTab === tab.id
                      ? "bg-white text-black"
                      : "bg-white/10 text-gray-300 hover:bg-white/20"
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CONTENT AREA */}
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {error && (
          <div className="text-center text-red-500 mb-8 p-4 bg-red-500/10 rounded-lg">
            {error}
          </div>
        )}

        {/* ==========================================
            ALL TAB (Vertical Sections)
        ========================================== */}
        {activeTab === "all" && (
          <div className="space-y-12">
            {/* Shorts Section */}
            {shorts.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Play size={20} className="text-pink-500" fill="currentColor" /> Trending Shorts
                  </h2>
                  <button onClick={() => setActiveTab("shorts")} className="text-sm text-blue-500 hover:underline">See all</button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 md:gap-3">
                  {shorts.slice(0, 7).map((short) => (
                    <ShortCard key={short.id} short={short} onClick={(id) => navigate(`/shorts/${id}`)} />
                  ))}
                </div>
              </section>
            )}

            {/* Music Section */}
            {tracks.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Music size={20} className="text-[#1DB954]" /> Hot Music
                  </h2>
                  <button onClick={() => setActiveTab("music")} className="text-sm text-blue-500 hover:underline">See all</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {tracks.slice(0, 6).map((track) => (
                    <MusicCard 
                      key={track.id} 
                      track={track} 
                      onPlay={handlePlayMusic} 
                      isPlaying={currentTrack?.id === track.id} 
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Videos Section */}
            {videos.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Film size={20} className="text-blue-500" /> Latest Videos
                  </h2>
                  <button onClick={() => setActiveTab("videos")} className="text-sm text-blue-500 hover:underline">See all</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
                  {videos.slice(0, 4).map((video) => (
                    <VideoCard key={video.id} video={video} onClick={(id) => navigate(`/watch/${id}`)} />
                  ))}
                </div>
              </section>
            )}

            {/* Users Section */}
            {users.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Users size={20} className="text-purple-500" /> Suggested Creators
                  </h2>
                  <button onClick={() => setActiveTab("users")} className="text-sm text-blue-500 hover:underline">See all</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {users.slice(0, 5).map((user) => (
                    <UserCard key={user.id} user={user} onClick={(id) => navigate(`/profile/${id}`)} />
                  ))}
                </div>
              </section>
            )}

            {shorts.length === 0 && tracks.length === 0 && videos.length === 0 && users.length === 0 && (
              <EmptyState message="No content found on the platform yet." />
            )}
          </div>
        )}

        {/* ==========================================
            INDIVIDUAL TABS (Full Grids)
        ========================================== */}
        
        {activeTab === "videos" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {videos.length > 0 ? videos.map((video) => (
              <VideoCard key={video.id} video={video} onClick={(id) => navigate(`/watch/${id}`)} />
            )) : <EmptyState message="No videos found." />}
          </div>
        )}

        {activeTab === "shorts" && (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 md:gap-3">
            {shorts.length > 0 ? shorts.map((short) => (
              <ShortCard key={short.id} short={short} onClick={(id) => navigate(`/shorts/${id}`)} />
            )) : <EmptyState message="No shorts found." />}
          </div>
        )}

        {activeTab === "music" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {tracks.length > 0 ? tracks.map((track) => (
              <MusicCard 
                key={track.id} 
                track={track} 
                onPlay={handlePlayMusic} 
                isPlaying={currentTrack?.id === track.id} 
              />
            )) : <EmptyState message="No music found." />}
          </div>
        )}

        {activeTab === "users" && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {users.length > 0 ? users.map((user) => (
              <UserCard key={user.id} user={user} onClick={(id) => navigate(`/profile/${id}`)} />
            )) : <EmptyState message="No creators found." />}
          </div>
        )}
      </div>
    </div>
  );
}
