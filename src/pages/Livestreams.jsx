import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radio, Users, Gamepad2, Mic, MoreHorizontal, Video, ChevronLeft } from 'lucide-react';
import { BACKEND } from '../utils/api';

// --- SKELETON LOADER COMPONENT ---
const StreamCardSkeleton = () => (
  <div className="flex flex-col gap-3 cursor-default">
    {/* Thumbnail Skeleton */}
    <div className="aspect-video w-full bg-[#18181b] rounded-xl animate-pulse relative overflow-hidden">
      <div className="absolute bottom-2 left-2 w-16 h-5 bg-[#26262c] rounded-md"></div>
    </div>
    {/* Meta Skeleton */}
    <div className="flex gap-3">
      <div className="w-10 h-10 rounded-full bg-[#18181b] flex-shrink-0 animate-pulse"></div>
      <div className="flex flex-col gap-2 flex-1">
        <div className="h-4 bg-[#18181b] rounded w-3/4 animate-pulse"></div>
        <div className="h-3 bg-[#26262c] rounded w-1/2 animate-pulse"></div>
      </div>
    </div>
  </div>
);

// --- STREAM CARD COMPONENT ---
const StreamCard = ({ stream }) => {
  return (
    <Link 
      to={`/live/${stream.id}`} 
      className="group block"
    >
      {/* Thumbnail Container */}
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#18181b] border border-transparent group-hover:border-[#9146FF] transition-all duration-200">
        {/* Image */}
        <img
          src={stream.thumbnail}
          alt={stream.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />

        {/* Live Badge (Twitch Style) */}
        <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded uppercase tracking-wide flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
          Live
        </div>

        {/* Viewer Count (Kick/Twitch Overlay) */}
        <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded flex items-center gap-1">
          <Users size={12} />
          {stream.viewers}
        </div>
      </div>

      {/* Stream Info */}
      <div className="flex gap-3 mt-3 px-1">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-[#18181b] border border-[#26262c]">
          <img 
            src={stream.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} 
            alt={stream.creator_name} 
            className="w-full h-full object-cover"
          />
        </div>

        {/* Text Details */}
        <div className="flex flex-col min-w-0">
          <h3 className="text-[#efeff1] font-semibold text-sm leading-tight truncate group-hover:text-[#bf94ff] transition-colors">
            {stream.title}
          </h3>
          <p className="text-[#adadb8] text-xs mt-1 truncate">
            {stream.creator_name}
          </p>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-[#adadb8] text-xs font-semibold bg-[#26262c] px-1.5 py-0.5 rounded hover:bg-[#303032] transition-colors">
               {stream.category || "Just Chatting"}
             </span>
             <span className="text-[#adadb8] text-xs">
               {stream.tags || "English"}
             </span>
          </div>
        </div>
        
        {/* Options Menu (Visual) */}
        <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity self-start">
          <button className="text-[#adadb8] hover:text-white p-1 rounded hover:bg-[#26262c]">
            <MoreHorizontal size={16} />
          </button>
        </div>
      </div>
    </Link>
  );
};

export default function Livestreams() {
  const [streams, setStreams] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Roles allowed to stream
  const allowedRoles = ["creator", "musician", "admin"];

  // --- FETCH DATA ---
  const loadStreams = async () => {
    try {
      // FIX: Connected to BACKEND constant from utils/api
      const res = await fetch(`${BACKEND}/api/livestreams`);
      
      if (!res.ok) throw new Error("Failed to fetch streams");
      
      const data = await res.json();
      setStreams(data.streams || []);
    } catch (err) {
      console.error("Stream Fetch Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Get user role
    const storedRole = localStorage.getItem("role");
    setUserRole(storedRole);
    
    loadStreams();

    // Polling interval (30 seconds)
    const interval = setInterval(loadStreams, 30000);
    return () => clearInterval(interval);
  }, []);

  // --- CATEGORIES (Static for Visual Effect) ---
  const categories = [
    "All", "Just Chatting", "Gaming", "Music", "Sports", "IRL", "Crypto", "Tech"
  ];
  const [activeCategory, setActiveCategory] = useState("All");

  return (
    <div className="bg-[#0e0e10] min-h-screen text-[#efeff1] font-sans">
      
      {/* TOP NAVIGATION / HEADER */}
      <div className="border-b border-[#1f1f23] bg-[#0e0e10] sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          
          {/* Left: Title & Mobile Toggle */}
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-[#26262c] rounded-full md:hidden">
              <Menu size={20} />
            </button>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2">
              <Radio className="text-[#9146FF]" size={24} fill="#9146FF" />
              Browse Streamers
            </h1>
          </div>

          {/* Right: "Go Live" Button */}
          {allowedRoles.includes(userRole) && (
            <Link
              to="/start-stream"
              className="bg-[#9146FF] hover:bg-[#772ce8] text-white font-bold px-4 py-2 rounded-md transition-colors flex items-center gap-2 shadow-[0_0_10px_rgba(145,70,255,0.3)]"
            >
              <Video size={18} />
              Go Live
            </Link>
          )}
        </div>

        {/* CATEGORY SCROLL BAR (Twitch Style) */}
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 overflow-x-auto pb-0 hide-scrollbar">
          <div className="flex gap-3 border-b border-[#1f1f23]">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-3 font-semibold text-sm whitespace-nowrap border-b-2 transition-colors ${
                  activeCategory === cat
                    ? "text-[#9146FF] border-[#9146FF]"
                    : "text-[#adadb8] border-transparent hover:text-[#efeff1]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-6">
        
        {/* ERROR STATE */}
        {error && (
          <div className="bg-[#1f1f23] border border-red-900 text-red-500 p-4 rounded-lg text-center mb-6">
            {error}
          </div>
        )}

        {/* STREAM GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-6 gap-y-8">
          {loading ? (
            // Render 8 Skeletons while loading
            Array.from({ length: 8 }).map((_, i) => (
              <StreamCardSkeleton key={i} />
            ))
          ) : streams.length === 0 ? (
            // Empty State
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#adadb8]">
              <Radio size={48} className="mb-4 opacity-50" />
              <p className="text-lg font-semibold">No one is live right now.</p>
              <p className="text-sm mt-2">Why not start your own stream?</p>
            </div>
          ) : (
            // Live Streams
            streams.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// Helper component for Menu icon import if needed in future
function Menu({ size, className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
  );
}
