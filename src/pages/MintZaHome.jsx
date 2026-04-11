import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Play, Mic, Video, MoreHorizontal,
  TrendingUp, ShieldCheck
} from 'lucide-react';
import { useCallOverlay } from '../hooks/useCallOverlay';
import axios from 'axios';

// --- Category Chip ---
const CategoryChip = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap ${
      isActive 
        ? 'bg-black text-white dark:bg-white dark:text-black' 
        : 'bg-gray-200 dark:bg-gray-800'
    }`}
  >
    {label}
  </button>
);

// --- Video Card ---
const VideoCard = ({ video, onClick }) => (
  <div onClick={() => onClick(video.id)} className="cursor-pointer">
    <img src={video.thumbnail_url} className="rounded-xl mb-2" />
    <h3 className="text-sm font-semibold">{video.title}</h3>
  </div>
);

const MintZaHome = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef(null);

  const { sidebarOpen, toggleSidebar, searchTerm, setSearchTerm } = useCallOverlay();

  const [videos, setVideos] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");

  // ✅ UPDATED categories
  const categories = [
    "All","Gaming","Fitness","Sports","Music","Movies",
    "News","Live","Coding","AI","Podcasts","Travel","Comedy"
  ];

  // ✅ ROUTES SIDEBAR
  const mainNav = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'ShortsPage', path: '/shorts', icon: PlayCircle },
    { name: 'Messages', path: '/messages', icon: MessageSquare },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const exploreNav = [
    { name: 'Livestreams', path: '/livestreams', icon: Radio },
    { name: 'Shop', path: '/shop', icon: ShoppingBag },
    { name: 'Music', path: '/music', icon: Play },
    { name: 'Premium', path: '/premium', icon: ShieldCheck },
    { name: 'Upload Video', path: '/upload', icon: Video },
  ];

  useEffect(() => {
    axios.get('/api/videos/recommended')
      .then(res => setVideos(res.data.videos || []))
      .catch(() => setVideos([]));
  }, []);

  const handleVideoClick = (id) => {
    navigate(`/watch/${id}`);
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white">

      {/* SIDEBAR */}
      <div className={`${sidebarOpen ? 'w-60' : 'w-[72px]'} bg-black flex flex-col transition-all`}>

        {/* Top */}
        <div className="h-14 flex items-center px-3">
          <button onClick={toggleSidebar}>
            <Menu />
          </button>
        </div>

        {/* NAV */}
        <div className="flex-1 px-2 space-y-1">

          {mainNav.map(item => {
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg ${
                  isActive ? 'bg-gray-800' : 'hover:bg-gray-800'
                }`}
              >
                <item.icon />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            );
          })}

          <div className="border-t border-gray-700 my-3"></div>

          {exploreNav.map(item => {
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-4 px-3 py-2 rounded-lg ${
                  isActive ? 'bg-gray-800' : 'hover:bg-gray-800'
                }`}
              >
                <item.icon />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN */}
      <div className="flex-1 flex flex-col">

        {/* HEADER */}
        <header className="h-14 flex items-center justify-between px-4">

          {/* SEARCH */}
          <div className="flex w-full max-w-2xl mx-auto gap-2">

            <div className="flex flex-1 items-center border border-gray-700 rounded-full overflow-hidden">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="flex-1 px-4 py-2 bg-transparent outline-none"
              />

              <button className="px-4">
                <Search />
              </button>
            </div>

            <button className="p-2 bg-gray-800 rounded-full">
              <Mic />
            </button>
          </div>

          {/* RIGHT */}
          <div className="flex gap-3">
            <Video />
            <Bell />
            <User />
          </div>
        </header>

        {/* FILTER TABS */}
        <div className="flex gap-2 overflow-x-auto px-4 py-2">
          {categories.map(cat => (
            <CategoryChip
              key={cat}
              label={cat}
              isActive={activeFilter === cat}
              onClick={() => setActiveFilter(cat)}
            />
          ))}
        </div>

        {/* VIDEOS */}
        <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {videos.map(video => (
            <VideoCard
              key={video.id}
              video={video}
              onClick={handleVideoClick}
            />
          ))}
        </div>

      </div>
    </div>
  );
};

export default MintZaHome;
