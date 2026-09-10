import React, { useEffect, useState } from "react";
import { SearchBar, MobileSearchButton } from "../components/UnifiedSearch";
import { Link, useLocation } from "react-router-dom";
import { 
  Radio, Users, Video, MoreHorizontal, Home, MessageSquare, Bell, 
  Menu, ChevronLeft, Settings, History, User 
} from "lucide-react";
import { BACKEND } from "../utils/api";

// ✅ NEW: Import custom socket hook
import { useSocketEvent } from "../hooks/useSocket";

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
          src={stream.thumbnail || "https://via.placeholder.com/640x360/18181b/9146FF?text=Live"}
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
          {stream.viewers || 0}
        </div>
      </div>

      <div className="flex gap-3 mt-3 px-1">
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-[#18181b] border border-[#26262c]">
          <img 
            src={stream.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${stream.creator_name || 'guest'}`} 
            alt={stream.creator_name || 'Creator'} 
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-col min-w-0">
          <h3 className="text-[#efeff1] font-semibold text-sm leading-tight truncate group-hover:text-[#bf94ff] transition-colors">
            {stream.title || "Untitled Stream"}
          </h3>
          <p className="text-[#adadb8] text-xs mt-1 truncate">
            {stream.creator_name || "Unknown Creator"}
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
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Sidebar State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  
  const location = useLocation();
  const allowedRoles = ["content_creator", "musician", "admin"];

    // --- DATA FETCHING ---
  const fetchUserRole = async () => {
    try {
      const token = localStorage.getItem("mintza_token");
      if (!token) return setUserRole(null);
      
      const res = await fetch(`${BACKEND}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const role = data?.user?.role || data?.role;
        setUserRole(role);
      } else {
        setUserRole(null);
      }
    } catch (err) {
      setUserRole(null);
    }
  };

  const loadStreams = async () => {
    try {
      //  修复 1: 使用正确的后端路由 /api/livestreams/active
      const res = await fetch(`${BACKEND}/api/livestreams/active`);
      if (!res.ok) throw new Error("Failed to fetch streams");
      const data = await res.json();
      
      //  修复 2: 映射后端字段到前端期望的字段
      const normalized = (data.livestreams || []).map(s => ({
        id: s.id || s.stream_id,
        title: s.title,
        thumbnail: s.thumbnail_url,      // 映射 thumbnail_url -> thumbnail
        category: s.category,
        viewers: s.views,                // 映射 views -> viewers
        creator_name: s.username,        // 映射 username -> creator_name
        avatar: s.profile_url,           // 映射 profile_url -> avatar
        is_live: s.is_live
      }));
      
      setStreams(normalized);
      setError(null);
    } catch (err) {
      if (err instanceof DOMException) return; 
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserRole();
    loadStreams();
    //  修复 3: 移除了前端的 cleanup 请求，避免未登录时的 401 错误
  }, []);

  const loadStreams = async () => {
    try {
      const res = await fetch(`${BACKEND}/api/livestreams`);
      if (!res.ok) throw new Error("Failed to fetch streams");
      const data = await res.json();
      
      // ✅ FIX: Normalize stream IDs
      const normalized = (data.streams || []).map(s => ({
        ...s,
        id: s.id || s.stream_id
      }));
      setStreams(normalized);
      setError(null);
    } catch (err) {
      if (err instanceof DOMException) return; 
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserRole();
    loadStreams();
    
    // Optional: Silently trigger cleanup on the backend when visiting the page
    fetch(`${BACKEND}/api/livestreams/cleanup`, { method: "POST" }).catch(() => {});
  }, []);

  // ✅ FIX: Socket Integration aligned with backend event names
  useSocketEvent("viewer-count-update", ({ streamId, count }) => {
    setStreams(prev => prev.map(s => {
      if (s.id === streamId || s.stream_id === streamId) {
        return { ...s, viewers: count };
      }
      return s;
    }));
  });

  useSocketEvent("stream-started", (newStream) => {
    const normalized = { ...newStream, id: newStream.id || newStream.stream_id };
    setStreams(prev => {
      if (prev.some(s => s.id === normalized.id)) return prev;
      return [normalized, ...prev];
    });
  });

  useSocketEvent("stream-ended", ({ streamId }) => {
    setStreams(prev => prev.filter(s => s.id !== streamId && s.stream_id !== streamId));
  });

  const canGoLive = userRole && allowedRoles.includes(userRole);
  const canCollapseSidebar = () => window.innerWidth > 768;

  // Navigation Links Configuration
  const mainNav = [
    { name: 'Home', icon: Home, path: '/' },
    { name: 'Livestreams', icon: Radio, path: '/lives' },
    { name: 'Shorts', icon: Video, path: '/shorts' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { type: 'divider' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
    { name: 'Library', icon: History, path: '/library' },
  ];

  const categories = ["All", "Just Chatting", "Gaming", "Music", "Sports", "IRL", "Tech", "Education", "Art"];

  // ✅ FIX: Filter streams by active category
  const filteredStreams = streams.filter(stream => {
    if (activeCategory === "All") return true;
    const cat = stream.category || "Just Chatting";
    return cat.toLowerCase() === activeCategory.toLowerCase();
  });

  return (
    <div className="bg-[#0e0e10] min-h-screen text-[#efeff1] font-sans flex">
      
      {/* SIDEBAR OVERLAY (Mobile) */}
      <div 
        className={`fixed inset-0 bg-black/50 z-50 transition-opacity md:hidden ${isMobileSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} 
        onClick={() => setIsMobileSidebarOpen(false)}
      ></div>

      {/* SIDEBAR */}
      <aside 
        className={`
          fixed md:sticky top-0 h-screen bg-[#0e0e10] border-r border-[#1f1f23] z-50 transition-all duration-300
          ${isSidebarCollapsed ? 'w-[70px]' : 'w-[240px]'} 
          ${isMobileSidebarOpen ? 'left-0' : '-left-[240px]'} md:left-0
          flex flex-col
        `}
      >
        {/* Logo Header */}
        <div className="p-4 h-16 flex items-center justify-between border-b border-[#1f1f23]">
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
              <Radio className="text-[#9146FF]" size={24} fill="#9146FF" />
              <span className="font-bold text-xl tracking-tight">MintZa</span>
            </div>
          )}
          {isSidebarCollapsed && <Radio className="text-[#9146FF] mx-auto" size={24} fill="#9146FF" />}
          
          <button 
            onClick={() => {
               if(window.innerWidth < 768) setIsMobileSidebarOpen(false);
               else setIsSidebarCollapsed(!isSidebarCollapsed);
            }}
            className="hidden md:block text-[#adadb8] hover:text-white p-1 rounded hover:bg-[#26262c]"
          >
            <ChevronLeft size={20} className={isSidebarCollapsed ? "rotate-180" : ""} />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {mainNav.map((item, idx) => {
            if (item.type === 'divider') return (
              <div key={idx} className="my-2 border-t border-[#1f1f23] mx-1"></div>
            );
            // ✅ FIX: useLocation for active routing
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => window.innerWidth < 768 && setIsMobileSidebarOpen(false)}
                className={`
                  flex items-center gap-4 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${isActive ? 'bg-[#26262c] text-[#9146FF]' : 'text-[#adadb8] hover:bg-[#1f1f23] hover:text-white'}
                `}
              >
                <item.icon size={22} />
                {!isSidebarCollapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-[#1f1f23]">
          <Link 
            to="/settings" 
            className={`
              flex items-center gap-4 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
              ${isSidebarCollapsed ? 'justify-center' : ''}
              text-[#adadb8] hover:bg-[#1f1f23] hover:text-white
            `}
          >
            <Settings size={22} />
            {!isSidebarCollapsed && <span>Settings</span>}
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* TOP HEADER (Search & User) */}
        <header className="h-16 bg-[#0e0e10] border-b border-[#1f1f23] flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4 flex-1">
            <button 
              onClick={() => setIsMobileSidebarOpen(true)} 
              className="md:hidden text-[#efeff1] p-1"
            >
              <Menu size={24} />
            </button>
            
            {/* ✅ FIX: Search Bar Structure Fixed */}
            <div className="hidden md:block w-full max-w-md">
              <SearchBar placeholder="Search streams, creators..." />
            </div>
            <div className="md:hidden">
              <MobileSearchButton />
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
             {/* Go Live Button if Authorized */}
             {canGoLive && (
                <Link
                  to="/start-stream"
                  className="hidden sm:flex items-center gap-2 bg-[#9146FF] hover:bg-[#772ce8] text-white font-bold px-3 py-1.5 rounded text-sm transition-colors"
                >
                  <Video size={16} /> Go Live
                </Link>
              )}
            <Link to="/notifications" className="relative p-2 rounded-full hover:bg-[#26262c] text-[#efeff1]">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0e0e10]"></span>
            </Link>
            <Link to="/profile" className="w-8 h-8 rounded-full bg-[#26262c] overflow-hidden border border-[#1f1f23]">
              <img 
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" 
                alt="Profile" 
                className="w-full h-full"
              />
            </Link>
          </div>
        </header>

        {/* CATEGORY HEADER (Sticky) */}
        <div className="border-b border-[#1f1f23] bg-[#0e0e10] sticky top-16 z-20">
          <div className="px-4 md:px-6 overflow-x-auto hide-scrollbar">
            <div className="flex gap-3 py-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 font-semibold text-xs md:text-sm whitespace-nowrap border-b-2 transition-colors ${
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

        {/* STREAM GRID CONTENT */}
        <div className="flex-1 px-4 md:px-6 py-6 overflow-y-auto pb-20 md:pb-6">
          {error && (
            <div className="bg-[#1f1f23] border border-red-900 text-red-500 p-4 rounded-lg text-center mb-6">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8">
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => <StreamCardSkeleton key={i} />)
            ) : filteredStreams.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#adadb8]">
                <Radio size={48} className="mb-4 opacity-50" />
                <p className="text-lg font-semibold">
                  {streams.length === 0 ? "No one is live right now." : `No streams in ${activeCategory} category.`}
                </p>
                <p className="text-sm mt-2">
                  {canGoLive ? "You can start your own stream!" : "Log in to get started."}
                </p>
              </div>
            ) : (
              filteredStreams.map((stream) => <StreamCard key={stream.id} stream={stream} />)
            )}
          </div>
        </div>

        {/* MOBILE NAV BAR */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0e0e10] border-t border-[#1f1f23] flex justify-around py-3 z-40 text-[10px]">
          <Link to="/" className="flex flex-col items-center gap-1 text-[#adadb8]">
            <Home size={24} /> <span>Home</span>
          </Link>
          <Link to="/lives" className="flex flex-col items-center gap-1 text-[#9146FF]">
            <Radio size={24} /> <span>Live</span>
          </Link>
          <Link to="/shorts" className="flex flex-col items-center gap-1 text-[#adadb8]">
            <Video size={24} /> <span>Shorts</span>
          </Link>
          <Link to="/profile" className="flex flex-col items-center gap-1 text-[#adadb8]">
             <div className="w-6 h-6 rounded-full bg-[#26262c] flex items-center justify-center">
                <User size={14} />
             </div> 
             <span>Profile</span>
          </Link>
        </nav>

      </main>
    </div>
  );
}
