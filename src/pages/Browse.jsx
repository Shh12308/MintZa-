import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Home,
  Explore,
  Subscriptions,
  Library,
  History,
  Video,
  Clock,
  ThumbsUp,
  Bell,
  MessageSquare,
  User,
  Settings,
  Flag,
  HelpCircle,
  Send,
  MoreVert,
  X,
  Menu,
  Mic,
  VideoCall,
  Podcast,
  TrendingUp,
  ShoppingBag,
  Music,
  Film,
  GamingConsoleIcon,
  Newspaper,
  Trophy,
  Lightbulb,
  Shirt,
  Fitness,
  Palette,
  CookingPot,
  Heart,
  Share2,
  Download,
  PlaylistAdd,
  WatchLater,
  CheckCircle,
  Eye,
  Calendar,
  ChevronDown,
  ChevronRight,
  Search,
  FilterList,
  Close,
  ThumbUpOffAlt,
  ThumbDownOffAlt,
  BellOff,
  Volume2,
  VolumeX,
  Maximize2,
  SkipBack,
  SkipForward,
  Repeat,
  Shuffle,
  PictureInPicture,
  Subtitles,
  Cpu
} from 'lucide-react';

// Video Modal Component
const VideoModal = ({ video, isOpen, onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showCaptions, setShowCaptions] = useState(false);
  const [videoQuality, setVideoQuality] = useState('auto');
  const [relatedVideos, setRelatedVideos] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const videoRef = useRef(null);
  const progressBarRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (video && isOpen) {
      // Fetch related videos
      fetchRelatedVideos();
      // Fetch comments
      fetchComments();
    }
  }, [video, isOpen]);

  const fetchRelatedVideos = async () => {
    try {
      const res = await fetch(`/api/videos/${video.id}/related`);
      const data = await res.json();
      setRelatedVideos(data);
    } catch (error) {
      console.error('Failed to fetch related videos:', error);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/videos/${video.id}/comments`);
      const data = await res.json();
      setComments(data);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e) => {
    if (videoRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = pos * duration;
      setCurrentTime(pos * duration);
    }
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
    }
  };

  const handleMuteToggle = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handlePlaybackRateChange = (rate) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const handleLike = async () => {
    try {
      await fetch(`/api/videos/${video.id}/like`, { method: 'POST' });
      // Update UI to reflect like
    } catch (error) {
      console.error('Failed to like video:', error);
    }
  };

  const handleSubscribe = async () => {
    try {
      await fetch(`/api/users/${video.channel.id}/subscribe`, { method: 'POST' });
      // Update UI to reflect subscription
    } catch (error) {
      console.error('Failed to subscribe:', error);
    }
  };

  const handleCommentSubmit = async () => {
    if (!newComment.trim()) return;
    
    try {
      const res = await fetch(`/api/videos/${video.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newComment })
      });
      const comment = await res.json();
      setComments(prev => [comment, ...prev]);
      setNewComment('');
    } catch (error) {
      console.error('Failed to post comment:', error);
    }
  };

  const formatTime = (seconds) => {
    const date = new Date(seconds * 1000);
    const hh = date.getUTCHours();
    const mm = date.getUTCMinutes();
    const ss = date.getUTCSeconds().toString().padStart(2, '0');
    if (hh) {
      return `${hh}:${mm.toString().padStart(2, '0')}:${ss}`;
    }
    return `${mm}:${ss}`;
  };

  const formatViewCount = (count) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M views`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K views`;
    }
    return `${count} views`;
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return `${Math.floor(interval)} years ago`;
    
    interval = seconds / 2592000;
    if (interval > 1) return `${Math.floor(interval)} months ago`;
    
    interval = seconds / 86400;
    if (interval > 1) return `${Math.floor(interval)} days ago`;
    
    interval = seconds / 3600;
    if (interval > 1) return `${Math.floor(interval)} hours ago`;
    
    interval = seconds / 60;
    if (interval > 1) return `${Math.floor(interval)} minutes ago`;
    
    return 'Just now';
  };

  if (!isOpen || !video) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col">
      <div className="flex flex-1 overflow-hidden">
        {/* Main Video Player */}
        <div className="flex-1 flex flex-col bg-black">
          <div className="relative flex-1">
            <video
              ref={videoRef}
              src={video.videoUrl}
              className="w-full h-full"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onClick={handlePlayPause}
            />
            
            {/* Video Controls Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300">
              <div className="absolute bottom-0 left-0 right-0 p-4">
                {/* Progress Bar */}
                <div 
                  ref={progressBarRef}
                  className="relative h-1 bg-gray-600 rounded-full mb-4 cursor-pointer"
                  onClick={handleSeek}
                >
                  <div 
                    className="h-full bg-red-600 rounded-full"
                    style={{ width: `${(currentTime / duration) * 100}%` }}
                  />
                </div>
                
                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handlePlayPause}
                      className="text-white hover:text-gray-300"
                    >
                      {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                    </button>
                    
                    <button className="text-white hover:text-gray-300">
                      <SkipBack className="w-5 h-5" />
                    </button>
                    
                    <button className="text-white hover:text-gray-300">
                      <SkipForward className="w-5 h-5" />
                    </button>
                    
                    <div className="flex items-center gap-2 relative">
                      <button
                        onClick={handleMuteToggle}
                        onMouseEnter={() => setShowVolumeSlider(true)}
                        className="text-white hover:text-gray-300"
                      >
                        {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                      
                      {showVolumeSlider && (
                        <div 
                          className="absolute bottom-8 left-0 bg-gray-800 p-2 rounded"
                          onMouseLeave={() => setShowVolumeSlider(false)}
                        >
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={volume}
                            onChange={handleVolumeChange}
                            className="w-24"
                          />
                        </div>
                      )}
                    </div>
                    
                    <span className="text-white text-sm">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button className="text-white hover:text-gray-300">
                      <Settings className="w-5 h-5" />
                    </button>
                    
                    <button
                      onClick={() => setShowCaptions(!showCaptions)}
                      className={`text-white hover:text-gray-300 ${showCaptions ? 'text-blue-400' : ''}`}
                    >
                      <Subtitles className="w-5 h-5" />
                    </button>
                    
                    <div className="relative">
                      <button className="text-white hover:text-gray-300 flex items-center gap-1">
                        <span className="text-sm">{videoQuality}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <button className="text-white hover:text-gray-300">
                      <PictureInPicture className="w-5 h-5" />
                    </button>
                    
                    <button className="text-white hover:text-gray-300">
                      <Maximize2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-70"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        
        {/* Video Info and Comments */}
        <div className="w-full md:w-1/3 bg-white text-black overflow-y-auto">
          <div className="p-4">
            <h1 className="text-xl font-bold mb-2">{video.title}</h1>
            
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-600">
                {formatViewCount(video.views)} • {formatTimeAgo(video.publishedAt)}
              </span>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  className="flex items-center gap-1 text-sm hover:bg-gray-100 p-2 rounded"
                >
                  <ThumbsUp className="w-5 h-5" />
                  <span>{video.likes || 0}</span>
                </button>
                
                <button className="flex items-center gap-1 text-sm hover:bg-gray-100 p-2 rounded">
                  <ThumbDownOffAlt className="w-5 h-5" />
                </button>
                
                <button className="flex items-center gap-1 text-sm hover:bg-gray-100 p-2 rounded">
                  <Share2 className="w-5 h-5" />
                  <span>Share</span>
                </button>
                
                <button className="flex items-center gap-1 text-sm hover:bg-gray-100 p-2 rounded">
                  <Download className="w-5 h-5" />
                </button>
                
                <button className="flex items-center gap-1 text-sm hover:bg-gray-100 p-2 rounded">
                  <WatchLater className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            {/* Channel Info */}
            <div className="flex items-center justify-between mb-4 p-3 bg-gray-100 rounded-lg">
              <div className="flex items-center gap-3">
                <img
                  src={video.channel.avatarUrl || '/default-avatar.png'}
                  alt={video.channel.name}
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <h3 
                    className="font-medium cursor-pointer hover:text-blue-600"
                    onClick={() => navigate(`/profile/${video.channel.id}`)}
                  >
                    {video.channel.name}
                  </h3>
                  <span className="text-sm text-gray-600">
                    {video.channel.subscribers || 0} subscribers
                  </span>
                </div>
              </div>
              
              <button
                onClick={handleSubscribe}
                className="bg-red-600 text-white px-4 py-2 rounded-full hover:bg-red-700"
              >
                Subscribe
              </button>
            </div>
            
            {/* Description */}
            <div className="mb-4">
              <div className="text-sm whitespace-pre-wrap">
                {video.description}
              </div>
            </div>
            
            {/* Comments */}
            <div className="border-t pt-4">
              <h2 className="text-lg font-semibold mb-4">
                {comments.length} Comments
              </h2>
              
              <div className="flex gap-3 mb-4">
                <img
                  src="/current-user-avatar.png"
                  alt="You"
                  className="w-10 h-10 rounded-full"
                />
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="w-full border-b border-gray-300 pb-1 focus:border-blue-500 outline-none"
                  />
                </div>
                <button
                  onClick={handleCommentSubmit}
                  disabled={!newComment.trim()}
                  className="text-blue-600 hover:text-blue-700 disabled:text-gray-400"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                {comments.map(comment => (
                  <div key={comment.id} className="flex gap-3">
                    <img
                      src={comment.user.avatarUrl || '/default-avatar.png'}
                      alt={comment.user.name}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 
                          className="font-medium cursor-pointer hover:text-blue-600"
                          onClick={() => navigate(`/profile/${comment.user.id}`)}
                        >
                          {comment.user.name}
                        </h4>
                        <span className="text-sm text-gray-600">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm mt-1">{comment.text}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <button className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800">
                          <ThumbsUp className="w-4 h-4" />
                          <span>{comment.likes || 0}</span>
                        </button>
                        <button className="text-sm text-gray-600 hover:text-gray-800">
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main Browse Component
const Browse = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const searchInputRef = useRef(null);

  // Categories for the sidebar
  const categories = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'trending', name: 'Trending', icon: TrendingUp },
    { id: 'subscriptions', name: 'Subscriptions', icon: User },
    { id: 'library', name: 'Library', icon: Library },
    { id: 'history', name: 'History', icon: History },
    { id: 'your_videos', name: 'Your videos', icon: Video },
    { id: 'watch_later', name: 'Watch later', icon: Clock },
    { id: 'liked_videos', name: 'Liked videos', icon: ThumbsUp },
    { id: 'shorts', name: 'Shorts', icon: Cpu },
    { id: 'livestreams', name: 'Live', icon: VideoCall },
    { id: 'music', name: 'Music', icon: Music },
    { id: 'gaming', name: 'Gaming', icon: GamingConsoleIcon },
    { id: 'news', name: 'News', icon: Newspaper },
    { id: 'sports', name: 'Sports', icon: Trophy },
    { id: 'learning', name: 'Learning', icon: Lightbulb },
    { id: 'fashion_beauty', name: 'Fashion & Beauty', icon: Shirt },
    { id: 'fitness', name: 'Fitness', icon: Fitness },
    { id: 'cooking', name: 'Cooking', icon: CookingPot },
  ];

  // Content categories for filter
  const contentCategories = [
    { id: 'all', name: 'All' },
    { id: 'music', name: 'Music' },
    { id: 'gaming', name: 'Gaming' },
    { id: 'education', name: 'Education' },
    { id: 'entertainment', name: 'Entertainment' },
    { id: 'news', name: 'News' },
    { id: 'sports', name: 'Sports' },
    { id: 'tech', name: 'Technology' },
    { id: 'lifestyle', name: 'Lifestyle' },
  ];

  // Infinite query for videos
  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(
    ['videos', activeCategory, searchTerm],
    async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        page: pageParam,
        limit: 20,
        ...(activeCategory !== 'all' && { category: activeCategory }),
        ...(searchTerm && { search: searchTerm }),
      });

      const res = await fetch(`/api/videos?${params}`);
      if (!res.ok) throw new Error('Failed to fetch videos');

      return res.json();
    },
    {
      getNextPageParam: (lastPage) =>
        lastPage?.hasNextPage ? lastPage.page + 1 : undefined,
    }
  );

  // Flatten pages to get all videos
  const videos = data?.pages.flatMap(page => page.videos) || [];

  // Fetch search suggestions when search term changes
  useEffect(() => {
    if (searchTerm.trim()) {
      const fetchSuggestions = async () => {
        try {
          const res = await fetch(`/api/search/suggestions?q=${encodeURIComponent(searchTerm)}`);
          const data = await res.json();
          setSearchSuggestions(data);
        } catch (error) {
          console.error('Failed to fetch search suggestions:', error);
        }
      };
      
      const debounceTimer = setTimeout(fetchSuggestions, 300);
      return () => clearTimeout(debounceTimer);
    } else {
      setSearchSuggestions([]);
    }
  }, [searchTerm]);

  // Format view count
  const formatViewCount = (count) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M views`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K views`;
    }
    return `${count} views`;
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return `${Math.floor(interval)} years ago`;
    
    interval = seconds / 2592000;
    if (interval > 1) return `${Math.floor(interval)} months ago`;
    
    interval = seconds / 86400;
    if (interval > 1) return `${Math.floor(interval)} days ago`;
    
    interval = seconds / 3600;
    if (interval > 1) return `${Math.floor(interval)} hours ago`;
    
    interval = seconds / 60;
    if (interval > 1) return `${Math.floor(interval)} minutes ago`;
    
    return 'Just now';
  };

  // Handle search
  const handleSearch = (e) => {
    e.preventDefault();
    setShowSearchSuggestions(false);
    // Search is already triggered by the infinite query when searchTerm changes
  };

  // Handle video click
  const handleVideoClick = (video) => {
    setSelectedVideo(video);
  };

  // Handle category click
  const handleCategoryClick = (categoryId) => {
    setActiveCategory(categoryId);
  };

  return (
    <div className="flex h-screen bg-gray-100 text-black">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white flex flex-col transition-all duration-300`}>
        {/* Logo and Menu Toggle */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className={`flex items-center gap-3 ${!sidebarOpen && 'justify-center'}`}>
            <div className="bg-red-600 rounded-lg p-1">
              <Play className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && <span className="font-bold text-xl">YouTube</span>}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 rounded hover:bg-gray-800"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2">
          {categories.slice(0, 5).map(category => (
            <button
              key={category.id}
              onClick={() => handleCategoryClick(category.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 ${
                activeCategory === category.id ? 'bg-gray-800' : ''
              }`}
            >
              <category.icon className="w-5 h-5" />
              {sidebarOpen && <span>{category.name}</span>}
            </button>
          ))}

          <div className="border-t border-gray-800 my-2"></div>

          {categories.slice(5).map(category => (
            <button
              key={category.id}
              onClick={() => handleCategoryClick(category.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 ${
                activeCategory === category.id ? 'bg-gray-800' : ''
              }`}
            >
              <category.icon className="w-5 h-5" />
              {sidebarOpen && <span>{category.name}</span>}
            </button>
          ))}
        </div>

        {/* User Section */}
        <div className="border-t border-gray-800 p-4">
          <div className="flex items-center gap-3">
            <img
              src="/current-user-avatar.png"
              alt="User"
              className="w-8 h-8 rounded-full"
            />
            {sidebarOpen && (
              <div>
                <p className="font-medium">User Name</p>
                <button className="text-sm text-blue-400 hover:text-blue-300">
                  Manage account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm z-10">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4 flex-1">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded hover:bg-gray-100"
              >
                <Menu className="w-6 h-6" />
              </button>

              {/* Search Bar */}
              <form onSubmit={handleSearch} className="relative flex-1 max-w-2xl">
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => setShowSearchSuggestions(true)}
                    className="w-full border border-gray-300 rounded-l-full py-2 px-4 pr-10 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="absolute right-0 top-0 h-full bg-gray-100 border border-l-0 border-gray-300 rounded-r-full px-3 hover:bg-gray-200"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                </div>

                {/* Search Suggestions */}
                {showSearchSuggestions && searchSuggestions.length > 0 && (
                  <div className="absolute top-full mt-1 w-full bg-white border border-gray-300 rounded-b-lg shadow-lg z-20">
                    {searchSuggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => {
                          setSearchTerm(suggestion.query);
                          setShowSearchSuggestions(false);
                        }}
                      >
                        <Search className="w-4 h-4 text-gray-500" />
                        <span>{suggestion.query}</span>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </div>

            {/* User Actions */}
            <div className="flex items-center gap-2">
              <button className="p-2 rounded-full hover:bg-gray-100">
                <VideoCall className="w-6 h-6" />
              </button>
              <button className="p-2 rounded-full hover:bg-gray-100">
                <Bell className="w-6 h-6" />
              </button>
              <button className="p-2 rounded-full hover:bg-gray-100">
                <Settings className="w-6 h-6" />
              </button>
              <img
                src="/current-user-avatar.png"
                alt="User"
                className="w-8 h-8 rounded-full cursor-pointer"
                onClick={() => navigate('/profile/me')}
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex overflow-x-auto scrollbar-hide px-4 pb-2">
            {contentCategories.map(category => (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category.id)}
                className={`px-3 py-1 mr-2 whitespace-nowrap rounded ${
                  activeCategory === category.id
                    ? 'bg-gray-800 text-white'
                    : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </header>

        {/* Video Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="bg-white rounded-lg overflow-hidden shadow">
                  <div className="aspect-video bg-gray-300 animate-pulse"></div>
                  <div className="p-3">
                    <div className="h-4 bg-gray-300 rounded mb-2 animate-pulse"></div>
                    <div className="h-3 bg-gray-300 rounded w-3/4 animate-pulse"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64">
              <p className="text-red-500 mb-2">Failed to load videos</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {videos.map(video => (
                <div
                  key={video.id}
                  className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleVideoClick(video)}
                >
                  <div className="relative aspect-video bg-gray-200">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                    {video.duration && (
                      <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                        {video.duration}
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="flex gap-3">
                      <img
                        src={video.channel.avatarUrl || '/default-avatar.png'}
                        alt={video.channel.name}
                        className="w-9 h-9 rounded-full"
                      />
                      <div className="flex-1">
                        <h3 className="font-medium line-clamp-2 text-sm mb-1">
                          {video.title}
                        </h3>
                        <div className="flex items-center text-xs text-gray-600">
                          <span
                            className="hover:text-gray-800 cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/profile/${video.channel.id}`);
                            }}
                          >
                            {video.channel.name}
                          </span>
                          <span className="mx-1">•</span>
                          <span>{formatViewCount(video.views)}</span>
                          <span className="mx-1">•</span>
                          <span>{formatTimeAgo(video.publishedAt)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Load More Button */}
          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-blue-800"
              >
                {isFetchingNextPage ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Video Modal */}
      <VideoModal
        video={selectedVideo}
        isOpen={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </div>
  );
};

export default Browse;
