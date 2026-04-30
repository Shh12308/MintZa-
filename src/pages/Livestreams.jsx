import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Radio, Users, Video, MoreHorizontal, User } from 'lucide-react';
import { BACKEND } from '../utils/api';

// --- SKELETON LOADER COMPONENT ---
const StreamCardSkeleton = () => (
  <div className="flex flex-col gap-3 cursor-default">
    <div className="aspect-video w-full bg-[#18181b] rounded-xl animate-pulse relative overflow-hidden">
      <div className="absolute bottom-2 left-2 w-16 h-5 bg-[#26262c] rounded-md"></div>
    </div>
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
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#18181b] border border-transparent group-hover:border-[#9146FF] transition-all duration-200">
        <img
          src={stream.thumbnail}
          alt={stream.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded uppercase tracking-wide flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
          Live
        </div>
        <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white text-xs font-medium px-1.5 py-0.5 rounded flex items-center gap-1">
          <Users size={12} />
          {stream.viewers}
        </div>
      </div>

      <div className="flex gap-3 mt-3 px-1">
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-[#18181b] border border-[#26262c]">
          <img 
            src={stream.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} 
            alt={stream.creator_name} 
            className="w-full h-full object-cover"
          />
        </div>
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
          </div>
        </div>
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
  const [userRole, setUserRole] = useState(null); // Fetching from DB
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Define which roles are allowed to start a stream
  const allowedRoles = ["creator", "musician", "admin"];

  // --- FETCH USER ROLE FROM DATABASE ---
  const fetchUserRole = async () => {
    try {
      // Call your backend to get current user details
      const res = await fetch(`${BACKEND}/users/me`);
      
      if (res.ok) {
        const data = await res.json();
        // Adjust path based on your API response structure (e.g. data.data.role or data.role)
        const role = data.data?.role || data.role;
        setUserRole(role);
      } else {
        // User is likely not logged in or session expired
        setUserRole(null);
      }
    } catch (err) {
      console.error("Auth check failed:", err);
      setUserRole(null);
    }
  };

  // --- FETCH STREAMS ---
  const loadStreams = async () => {
    try {
      const res = await fetch(`${BACKEND}/api/livestreams`);
      if (!res.ok) throw new Error("Failed to fetch streams");
      const data = await res.json();
      setStreams(data.streams || []);
      setError(null);
    } catch (err) {
      console.error("Stream Fetch Error:", err);
      // Ignore DOMExceptions (Tab switching)
      if (err instanceof DOMException) {
        return; 
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 1. Check user role from Database
    fetchUserRole();
    
    // 2. Load streams
    loadStreams();

    // Polling interval
    const interval = setInterval(loadStreams, 30000);
    return () => clearInterval(interval);
  }, []);

  // Determine if user can go live
  const canGoLive = userRole && allowedRoles.includes(userRole);

  // Static categories
  const categories = [
    "All", "Just Chatting", "Gaming", "Music", "Sports", "IRL", "Tech"
  ];
  const [activeCategory, setActiveCategory] = useState("All");

  return (
    <div className="bg-[#0e0e10] min-h-screen text-[#efeff1] font-sans">
      
      {/* STICKY HEADER */}
      <div className="border-b border-[#1f1f23] bg-[#0e0e10] sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          
          {/* Logo / Title */}
          <div className="flex items-center gap-4">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight flex items-center gap-2">
              <Radio className="text-[#9146FF]" size={24} fill="#9146FF" />
              Browse Streamers
            </h1>
          </div>

          {/* CONDITIONAL BUTTON: Only show if role matches DB */}
          <div className="flex items-center gap-3">
            {canGoLive ? (
              <Link
                to="/start-stream"
                className="bg-[#9146FF] hover:bg-[#772ce8] text-white font-bold px-4 py-2 rounded-md transition-colors flex items-center gap-2 shadow-[0_0_10px_rgba(145,70,255,0.3)]"
              >
                <Video size={18} />
                Go Live
              </Link>
            ) : userRole ? (
              // User is logged in but not a creator
              <span className="text-[#adadb8] text-xs italic hidden sm:block">
                Creator required to stream
              </span>
            ) : (
              // User is not logged in
              <Link
                to="/login"
                className="text-[#adadb8] hover:text-white text-sm font-semibold flex items-center gap-1"
              >
                <User size={16} />
                Login
              </Link>
            )}
          </div>
        </div>

        {/* CATEGORY BAR */}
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

      {/* CONTENT */}
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-6">
        
        {error && (
          <div className="bg-[#1f1f23] border border-red-900 text-red-500 p-4 rounded-lg text-center mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-6 gap-y-8">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <StreamCardSkeleton key={i} />
            ))
          ) : streams.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#adadb8]">
              <Radio size={48} className="mb-4 opacity-50" />
              <p className="text-lg font-semibold">No one is live right now.</p>
              <p className="text-sm mt-2">
                {canGoLive ? "You can start your own stream!" : "Log in to get started."}
              </p>
            </div>
          ) : (
            streams.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
