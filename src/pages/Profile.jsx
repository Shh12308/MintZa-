import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Play, Grid, Music, LogOut, Verified, Search, MapPin,
  Users, Eye, ExternalLink, Mail, Camera, Pencil, Heart, Clock,
  MoreHorizontal, Volume2, Disc3, X, Minimize, Pause,
  SkipBack, SkipForward, Shuffle, Repeat, Repeat1, VolumeX, Volume1 
} from "lucide-react";
import { useMusicPlayer } from "../context/MusicPlayerContext";
import {
  getProfile,
  updateProfile,
  uploadProfilePic,
  uploadCoverPhoto,
  getMyVideos,
  getMyShorts
} from "../utils/api";

// ==========================================
// 1. NOW PLAYING COMPONENT
// ==========================================
function NowPlaying() {
  const {
    currentTrack, playing, togglePlay, nextTrack, prevTrack,
    progress, duration, seek, shuffle, setShuffle, repeat, setRepeat,
    volume, changeVolume, favorites, addToFavorites, removeFromFavorites,
    setShowFull
  } = useMusicPlayer();

  const [touchStartY, setTouchStartY] = useState(null);
  const [touchEndY, setTouchEndY] = useState(null);

  if (!currentTrack) return null;

  const handleTouchStart = (e) => setTouchStartY(e.touches[0].clientY);
  const handleTouchMove = (e) => setTouchEndY(e.touches[0].clientY);
  
  const handleTouchEnd = () => {
    if (touchStartY === null || touchEndY === null) return;
    const diff = touchStartY - touchEndY;
    if (diff > 50) nextTrack();
    else if (diff < -50) prevTrack();
    setTouchStartY(null);
    setTouchEndY(null);
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 bg-black flex flex-col items-center justify-between text-white z-50"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="absolute inset-0 bg-cover bg-center blur-3xl opacity-40 scale-110"
        style={{ backgroundImage: `url(${currentTrack.cover || currentTrack.thumbnail_url || currentTrack.thumbnail})` }}
      />
      <button className="absolute top-6 left-4 z-10 p-2 bg-gray-800/80 backdrop-blur rounded-full hover:bg-gray-700 transition" onClick={() => setShowFull(false)}>
        <Minimize size={24} />
      </button>
      <div className="z-10 w-full h-full flex flex-col p-6 max-w-lg mx-auto">
        <div className="h-12"></div>
        <div className="flex-1 flex items-center justify-center w-full px-4">
          <img src={currentTrack.cover || currentTrack.thumbnail_url || currentTrack.thumbnail} alt={currentTrack.title} className="w-full aspect-square object-cover rounded-2xl shadow-2xl bg-gray-800" />
        </div>
        <div className="text-center mt-6 mb-4 px-4">
          <h2 className="text-2xl font-bold mb-1 truncate">{currentTrack.title}</h2>
          <p className="text-lg text-gray-300 truncate">{currentTrack.artist || currentTrack.artist_name}</p>
        </div>
        <div className="w-full mb-6 px-2">
          <input type="range" value={progress} max={duration || 100} onChange={(e) => seek(Number(e.target.value))} className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white" />
          <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
             <span>{formatTime(progress)}</span>
             <span>{formatTime(duration)}</span>
          </div>
        </div>
        <div className="w-full flex items-center justify-between px-4 mb-8">
          <button onClick={() => setShuffle(!shuffle)} className={`p-3 rounded-full transition ${shuffle ? "text-blue-500" : "text-gray-400 hover:text-white"}`}>
            <Shuffle size={24} fill={shuffle ? "currentColor" : "none"} />
          </button>
          <button onClick={prevTrack} className="p-3 text-gray-300 hover:text-white"><SkipBack size={28} fill="currentColor" /></button>
          <button onClick={togglePlay} className="p-5 rounded-full bg-white text-black hover:scale-105 transition shadow-lg shadow-white/20">
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} className="ml-1" fill="currentColor" />}
          </button>
          <button onClick={nextTrack} className="p-3 text-gray-300 hover:text-white"><SkipForward size={28} fill="currentColor" /></button>
          <button onClick={() => setRepeat(repeat === "none" ? "all" : repeat === "all" ? "one" : "none")} className={`p-3 rounded-full transition ${repeat !== "none" ? "text-blue-500" : "text-gray-400 hover:text-white"}`}>
            {repeat === "one" ? <Repeat1 size={24} fill="currentColor" /> : <Repeat size={24} fill={repeat === "all" ? "currentColor" : "none"} />}
          </button>
        </div>
        <div className="w-full flex items-center justify-between px-4 pb-4">
          <button onClick={() => { if (favorites.includes(currentTrack.id)) removeFromFavorites(currentTrack.id); else addToFavorites(currentTrack.id); }} className={`transition ${favorites.includes(currentTrack.id) ? "text-red-500" : "text-gray-400"}`}>
            <Heart size={24} fill={favorites.includes(currentTrack.id) ? "currentColor" : "none"} />
          </button>
          <div className="flex items-center gap-2 w-1/3">
            <button onClick={() => changeVolume(0)} className="text-gray-400">
              {volume === 0 ? <VolumeX size={20} /> : volume < 0.5 ? <Volume1 size={20} /> : <Volume2 size={20} />}
            </button>
            <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => changeVolume(Number(e.target.value))} className="flex-1 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer" />
          </div>
          <button className="text-gray-400"><MoreHorizontal size={24} /></button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. EDIT PROFILE COMPONENT
// ==========================================
function EditProfileModal({ isOpen, onClose, profile, onSave, onUploadProfilePic, onUploadCoverPhoto, uploadingProfilePic, uploadingCoverPhoto }) {
  const [formData, setFormData] = useState({ displayName: "", bio: "", location: "", website: "" });
  const profilePicRef = useRef(null);
  const coverPhotoRef = useRef(null);

  useEffect(() => {
    if (profile) setFormData({ 
      displayName: profile.displayName || profile.username || "", 
      bio: profile.bio || "", 
      location: profile.location || "", 
      website: profile.website || "" 
    });
  }, [profile, isOpen]);

  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    await onSave(formData);
    if (profilePicRef.current?.files[0]) await onUploadProfilePic(profilePicRef.current.files[0]);
    if (coverPhotoRef.current?.files[0]) await onUploadCoverPhoto(coverPhotoRef.current.files[0]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-40 p-4 overflow-y-auto">
      <div className="bg-gray-900 rounded-lg w-full max-w-lg my-8 text-white">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold">Edit Profile</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-6 space-y-6">
          <div className="relative w-full h-32 md:h-48 bg-gray-800 rounded-lg overflow-hidden group">
            <img src={profile.coverPhoto || profile.cover_url || "/default-cover.jpg"} alt="Cover" className="w-full h-full object-cover" />
            <label htmlFor="cover-upload" className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <div className="bg-white text-black px-4 py-2 rounded-full flex items-center gap-2 font-medium text-sm">
                <Camera className="w-4 h-4" /> {uploadingCoverPhoto ? "Uploading..." : "Edit Cover"}
              </div>
            </label>
            <input ref={coverPhotoRef} id="cover-upload" type="file" accept="image/*" className="hidden" />
          </div>
          <div className="relative flex justify-start -mt-12 md:-mt-16 pl-4">
            <div className="relative w-24 h-24 md:w-32 md:h-32">
              <div className="w-full h-full rounded-full p-1 bg-black">
                <img src={profile.profilePicture || profile.profile_url || "/default-avatar.png"} alt="Profile" className="w-full h-full rounded-full object-cover" />
              </div>
              <label htmlFor="profile-upload" className="absolute bottom-1 right-1 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-110">
                <Camera className="w-4 h-4" />
              </label>
              <input ref={profilePicRef} id="profile-upload" type="file" accept="image/*" className="hidden" />
            </div>
          </div>
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Name</label>
              <input type="text" name="displayName" value={formData.displayName} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Bio</label>
              <textarea name="bio" value={formData.bio} onChange={handleChange} rows={3} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 resize-none text-white" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2"><MapPin className="w-4 h-4" /> Location</label>
                <input type="text" name="location" value={formData.location} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1 flex items-center gap-2"><ExternalLink className="w-4 h-4" /> Website</label>
                <input type="text" name="website" value={formData.website} onChange={handleChange} className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 text-white" />
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-gray-800 flex justify-end gap-3">
          <button onClick={onClose} className="px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium text-gray-300">Cancel</button>
          <button onClick={handleSave} disabled={uploadingProfilePic || uploadingCoverPhoto} className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition-colors font-medium">
            {uploadingProfilePic || uploadingCoverPhoto ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null} Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 3. TIKTOK SHORTS GRID
// ==========================================
const ShortsGrid = ({ shorts, onPlay }) => {
  const formatViews = (n) => { if (!n) return "0"; if (n >= 1000000) return (n / 1000000).toFixed(1) + "M"; if (n >= 1000) return (n / 1000).toFixed(1) + "K"; return n.toString(); };
  if (!shorts.length) return null;
  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 md:gap-3">
      {shorts.map((item) => (
        <div key={item.id} className="group cursor-pointer relative" onClick={() => onPlay?.(item.id)}>
          <div className="aspect-[9/16] rounded-lg overflow-hidden bg-gray-800 relative border border-white/5 group-hover:border-pink-500/50 transition-all duration-300">
            <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"></div>
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
              <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center scale-75 group-hover:scale-100 transition-transform duration-300 border border-white/20">
                <Play className="text-white ml-0.5" size={22} fill="currentColor" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-2 md:p-3">
              <p className="text-white text-[10px] md:text-xs font-semibold leading-tight line-clamp-2 drop-shadow-lg">{item.title}</p>
              <div className="flex items-center gap-1 mt-1.5">
                <Play size={10} className="text-white/70" fill="currentColor" />
                <span className="text-white/70 text-[10px] font-medium">{formatViews(item.views)}</span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ==========================================
// 4. SPOTIFY MUSIC COMPONENTS
// ==========================================
const MusicList = ({ tracks, onPlay, currentTrackId }) => {
  const [hoveredId, setHoveredId] = useState(null);
  const formatViews = (n) => { if (!n) return "0"; if (n >= 1000000) return (n / 1000000).toFixed(1) + "M"; if (n >= 1000) return (n / 1000).toFixed(1) + "K"; return n?.toString() || "0"; };

  return (
    <div>
      <div className="grid grid-cols-[40px_1fr_1fr_80px_40px] md:grid-cols-[40px_1fr_1fr_120px_60px] items-center gap-4 px-4 py-2 border-b border-white/10 text-gray-500 text-xs uppercase tracking-wider font-semibold select-none mb-2">
        <span className="text-center">#</span><span>Title</span><span className="hidden sm:block">Added</span><span className="text-right"><Clock size={14} className="inline" /></span><span></span>
      </div>
      <div className="space-y-0.5">
        {tracks.map((track, index) => {
          const isHovered = hoveredId === track.id;
          const isPlaying = currentTrackId === track.id;
          return (
            <div key={track.id} className={`group grid grid-cols-[40px_1fr_1fr_80px_40px] md:grid-cols-[40px_1fr_1fr_120px_60px] items-center gap-4 px-4 py-2.5 rounded-lg cursor-pointer transition-all duration-150 ${isPlaying ? "bg-white/10" : isHovered ? "bg-white/5" : "hover:bg-white/5"}`}
              onMouseEnter={() => setHoveredId(track.id)} onMouseLeave={() => setHoveredId(null)} onClick={() => onPlay(track)}>
              <div className="flex items-center justify-center">
                {isHovered || isPlaying ? (
                  <div className={`flex items-center justify-center transition-transform ${isPlaying ? "scale-100" : "scale-90 group-hover:scale-100"}`}>
                    {isPlaying ? (
                      <div className="flex items-end gap-[2px] h-4">
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "60%", animationDelay: "0ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "100%", animationDelay: "150ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "40%", animationDelay: "300ms" }}></span>
                        <span className="w-[3px] bg-[#1DB954] rounded-full animate-bounce" style={{ height: "80%", animationDelay: "100ms" }}></span>
                      </div>
                    ) : <Play size={16} className="text-white" fill="currentColor" />}
                  </div>
                ) : <span className="text-gray-500 text-sm font-medium">{index + 1}</span>}
              </div>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded flex-shrink-0 overflow-hidden bg-gray-800 shadow-md shadow-black/40">
                  <img src={track.thumbnail_url || track.thumbnail || track.cover} alt={track.title} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-medium truncate ${isPlaying ? "text-[#1DB954]" : "text-white"}`}>{track.title}</p>
                  <p className="text-xs text-gray-500 truncate">{track.artist || track.artist_name || "You"}</p>
                </div>
              </div>
              <div className="hidden sm:block text-xs text-gray-500 truncate">{track.created_at ? new Date(track.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : ""}</div>
              <div className="text-right text-xs text-gray-500 font-mono">{track.duration || "--:--"}</div>
              <div className="flex items-center justify-end gap-1">
                <span className="text-xs text-gray-600 hidden md:inline">{formatViews(track.views)}</span>
                <button onClick={(e) => e.stopPropagation()} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white transition-all p-1"><MoreHorizontal size={16} /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MusicFeaturedCard = ({ track, onPlay, isPlaying }) => (
  <div className={`group bg-white/5 hover:bg-white/10 rounded-lg p-4 cursor-pointer transition-all duration-300 ${isPlaying ? 'ring-1 ring-[#1DB954]' : ''}`} onClick={() => onPlay(track)}>
    <div className="relative aspect-square rounded-md overflow-hidden mb-4 shadow-xl shadow-black/40">
      <img src={track.thumbnail_url || track.thumbnail || track.cover} alt={track.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div className={`absolute bottom-2 right-2 w-12 h-12 rounded-full bg-[#1DB954] flex items-center justify-center shadow-lg shadow-black/40 transition-all duration-300 hover:scale-105 hover:bg-[#1ed760] ${isPlaying ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'}`}>
        <Play className="text-black ml-0.5" size={22} fill="currentColor" />
      </div>
    </div>
    <p className="text-white text-sm font-bold truncate">{track.title}</p>
    <p className="text-gray-400 text-xs mt-1 truncate">{track.artist || track.artist_name || "By you"}</p>
  </div>
);

const formatNumber = (num) => { if (!num) return "0"; if (num >= 1000000) return (num / 1000000).toFixed(1) + "M"; if (num >= 1000) return (num / 1000).toFixed(1) + "K"; return num.toString(); };

function EmptyState({ message, icon }) {
  return (
    <div className="text-center py-16 text-gray-500 border border-dashed border-gray-800 rounded-xl flex flex-col items-center gap-3">
      {icon}
      <p>{message}</p>
    </div>
