// contexts/CallOverlayContext.tsx
import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Phone, PhoneOff, Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, 
  MessageSquare, Users, Settings, Volume2, VolumeX, Maximize2, 
  PictureInPicture, ScreenShare, X, ChevronDown, Search, FilterList,
  Bell, ShoppingBag, PlayCircle, Radio, User, Send, MoreVertical,
  Heart, Share2, Download, History, Clock, TrendingUp, Home,
  UserPlus, UserCheck, Ban, Crown, Star, Gift, CreditCard
} from 'lucide-react';

// Types
interface CallParticipant {
  id: string;
  name: string;
  avatar?: string;
  isMuted?: boolean;
  isVideoOff?: boolean;
  isScreenSharing?: boolean;
  isHost?: boolean;
  role?: 'host' | 'moderator' | 'speaker' | 'audience';
}

interface CallData {
  id: string;
  title: string;
  type: 'video' | 'voice' | 'webinar' | 'livestream';
  host: string;
  participants: CallParticipant[];
  startTime: Date;
  duration?: number;
  isRecording?: boolean;
  isLive?: boolean;
  viewerCount?: number;
  settings: {
    allowScreenShare: boolean;
    allowRecording: boolean;
    waitingRoom: boolean;
    maxParticipants?: number;
  };
}

interface CallHistory {
  id: string;
  title: string;
  type: 'video' | 'voice' | 'webinar' | 'livestream';
  date: Date;
  duration: number;
  participants: number;
}

interface Notification {
  id: string;
  type: 'message' | 'like' | 'comment' | 'subscribe' | 'live' | 'mention';
  title: string;
  message: string;
  user: {
    name: string;
    avatar?: string;
  };
  timestamp: Date;
  read: boolean;
}

interface Message {
  id: string;
  sender: {
    id: string;
    name: string;
    avatar?: string;
  };
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'file' | 'call';
}

interface Short {
  id: string;
  title: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration: string;
  views: number;
  creator: {
    name: string;
    avatar?: string;
  };
  likes: number;
  comments: number;
  createdAt: Date;
}

interface Product {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  rating: number;
  reviews: number;
  creator: string;
}

// Context
interface CallOverlayContextType {
  // Call State
  callData: CallData | null;
  activeCall: boolean;
  incomingCall: CallData | null;
  callHistory: CallHistory[];
  participants: CallParticipant[];
  isHost: boolean;
  isMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
  isRecording: boolean;
  callDuration: number;
  
  // UI State
  minimized: boolean;
  position: { x: number; y: number };
  sidebarOpen: boolean;
  activeSection: 'home' | 'shorts' | 'livestreams' | 'shop' | 'messages' | 'notifications' | 'profile';
  
  // Content State
  shorts: Short[];
  livestreams: CallData[];
  products: Product[];
  notifications: Notification[];
  messages: Message[];
  unreadNotifications: number;
  unreadMessages: number;
  
  // Search & Filter
  searchTerm: string;
  searchFilters: {
    category: string;
    dateRange: string;
    duration: string;
    quality: string;
  };
  
  // Call Actions
  startCall: (type: 'video' | 'voice' | 'webinar' | 'livestream', title: string) => void;
  endCall: () => void;
  acceptIncomingCall: () => void;
  declineIncomingCall: () => void;
  toggleMute: () => void;
  toggleVideo: () => void;
  toggleScreenShare: () => void;
  toggleRecording: () => void;
  addParticipant: (participantId: string, participantName: string) => void;
  removeParticipant: (participantId: string) => void;
  muteParticipant: (participantId: string) => void;
  toggleHost: () => void;
  
  // UI Actions
  toggleMinimize: () => void;
  moveCall: (x: number, y: number) => void;
  toggleSidebar: () => void;
  setActiveSection: (section: string) => void;
  
  // Content Actions
  likeShort: (shortId: string) => void;
  commentOnShort: (shortId: string, comment: string) => void;
  purchaseProduct: (productId: string) => void;
  sendMessage: (message: string, recipientId?: string) => void;
  markNotificationAsRead: (notificationId: string) => void;
  
  // Search Actions
  setSearchTerm: (term: string) => void;
  updateSearchFilters: (filters: any) => void;
  performSearch: () => void;
}

const CallOverlayContext = createContext<CallOverlayContextType | null>(null);

// Provider Component
export const CallOverlayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Call State
  const [callData, setCallData] = useState<CallData | null>(null);
  const [activeCall, setActiveCall] = useState(false);
  const [incomingCall, setIncomingCall] = useState<CallData | null>(null);
  const [callHistory, setCallHistory] = useState<CallHistory[]>([]);
  const [participants, setParticipants] = useState<CallParticipant[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  
  // UI State
  const [minimized, setMinimized] = useState(false);
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState<'home' | 'shorts' | 'livestreams' | 'shop' | 'messages' | 'notifications' | 'profile'>('home');
  
  // Content State
  const [shorts, setShorts] = useState<Short[]>([]);
  const [livestreams, setLivestreams] = useState<CallData[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  
  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFilters, setSearchFilters] = useState({
    category: 'all',
    dateRange: 'all',
    duration: 'all',
    quality: 'all'
  });
  
  // Refs
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Effects
  useEffect(() => {
    if (activeCall) {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
      setCallDuration(0);
    }
    
    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
    };
  }, [activeCall]);
  
  // Load initial data
  useEffect(() => {
    loadShorts();
    loadLivestreams();
    loadProducts();
    loadNotifications();
    loadMessages();
  }, []);
  
  // Data loading functions
  const loadShorts = async () => {
    try {
      const res = await fetch('/api/shorts');
      const data = await res.json();
      setShorts(data);
    } catch (error) {
      console.error('Failed to load shorts:', error);
    }
  };
  
  const loadLivestreams = async () => {
    try {
      const res = await fetch('/api/livestreams');
      const data = await res.json();
      setLivestreams(data);
    } catch (error) {
      console.error('Failed to load livestreams:', error);
    }
  };
  
  const loadProducts = async () => {
    try {
      const res = await fetch('/api/shop/products');
      const data = await res.json();
      setProducts(data);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };
  
  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      setNotifications(data);
      setUnreadNotifications(data.filter((n: Notification) => !n.read).length);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };
  
  const loadMessages = async () => {
    try {
      const res = await fetch('/api/messages');
      const data = await res.json();
      setMessages(data);
      setUnreadMessages(data.filter((m: Message) => !m.read).length);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };
  
  // Call Actions
  const startCall = useCallback((type: 'video' | 'voice' | 'webinar' | 'livestream', title: string) => {
    const newCall: CallData = {
      id: `call-${Date.now()}`,
      title,
      type,
      host: 'current-user',
      participants: [],
      startTime: new Date(),
      settings: {
        allowScreenShare: type !== 'voice',
        allowRecording: type === 'webinar' || type === 'livestream',
        waitingRoom: type === 'webinar',
        maxParticipants: type === 'voice' ? 50 : type === 'video' ? 25 : 1000
      }
    };
    
    setCallData(newCall);
    setActiveCall(true);
    setIsHost(true);
    
    // Add to call history
    const historyEntry: CallHistory = {
      id: newCall.id,
      title,
      type,
      date: new Date(),
      duration: 0,
      participants: 1
    };
    setCallHistory(prev => [historyEntry, ...prev]);
  }, []);
  
  const endCall = useCallback(() => {
    if (callData) {
      // Update call history with duration
      setCallHistory(prev => prev.map(call => 
        call.id === callData.id 
          ? { ...call, duration: callDuration, participants: participants.length }
          : call
      ));
    }
    
    setCallData(null);
    setActiveCall(false);
    setParticipants([]);
    setIsHost(false);
    setIsMuted(false);
    setIsVideoOff(false);
    setIsScreenSharing(false);
    setIsRecording(false);
  }, [callData, callDuration, participants]);
  
  const acceptIncomingCall = useCallback(() => {
    if (incomingCall) {
      setCallData(incomingCall);
      setActiveCall(true);
      setIncomingCall(null);
      setIsHost(false);
    }
  }, [incomingCall]);
  
  const declineIncomingCall = useCallback(() => {
    setIncomingCall(null);
  }, []);
  
  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);
  
  const toggleVideo = useCallback(() => {
    setIsVideoOff(prev => !prev);
  }, []);
  
  const toggleScreenShare = useCallback(() => {
    setIsScreenSharing(prev => !prev);
  }, []);
  
  const toggleRecording = useCallback(() => {
    setIsRecording(prev => !prev);
  }, []);
  
  const addParticipant = useCallback((participantId: string, participantName: string) => {
    const newParticipant: CallParticipant = {
      id: participantId,
      name: participantName,
      role: isHost ? 'audience' : 'speaker'
    };
    
    setParticipants(prev => [...prev, newParticipant]);
    
    if (callData) {
      setCallData(prev => prev ? {
        ...prev,
        participants: [...prev.participants, newParticipant]
      } : null);
    }
  }, [isHost, callData]);
  
  const removeParticipant = useCallback((participantId: string) => {
    setParticipants(prev => prev.filter(p => p.id !== participantId));
    
    if (callData) {
      setCallData(prev => prev ? {
        ...prev,
        participants: prev.participants.filter(p => p.id !== participantId)
      } : null);
    }
  }, [callData]);
  
  const muteParticipant = useCallback((participantId: string) => {
    setParticipants(prev => prev.map(p => 
      p.id === participantId ? { ...p, isMuted: !p.isMuted } : p
    ));
  }, []);
  
  const toggleHost = useCallback(() => {
    setIsHost(prev => !prev);
  }, []);
  
  // UI Actions
  const toggleMinimize = useCallback(() => {
    setMinimized(prev => !prev);
  }, []);
  
  const moveCall = useCallback((x: number, y: number) => {
    setPosition({ x, y });
  }, []);
  
  const toggleSidebar = useCallback(() => {
    setSidebarOpen(prev => !prev);
  }, []);
  
  // Content Actions
  const likeShort = useCallback((shortId: string) => {
    setShorts(prev => prev.map(short => 
      short.id === shortId 
        ? { ...short, likes: short.likes + 1 }
        : short
    ));
  }, []);
  
  const commentOnShort = useCallback((shortId: string, comment: string) => {
    // Implementation for commenting on shorts
    console.log(`Comment "${comment}" on short ${shortId}`);
  }, []);
  
  const purchaseProduct = useCallback((productId: string) => {
    // Implementation for purchasing products
    console.log(`Purchase product ${productId}`);
  }, []);
  
  const sendMessage = useCallback((message: string, recipientId?: string) => {
    const newMessage: Message = {
      id: `msg-${Date.now()}`,
      sender: {
        id: 'current-user',
        name: 'You'
      },
      content: message,
      timestamp: new Date(),
      type: 'text'
    };
    
    setMessages(prev => [newMessage, ...prev]);
    setUnreadMessages(prev => prev + 1);
  }, []);
  
  const markNotificationAsRead = useCallback((notificationId: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    ));
    setUnreadNotifications(prev => Math.max(0, prev - 1));
  }, []);
  
  // Search Actions
  const updateSearchFilters = useCallback((filters: any) => {
    setSearchFilters(prev => ({ ...prev, ...filters }));
  }, []);
  
  const performSearch = useCallback(() => {
    console.log(`Searching for "${searchTerm}" with filters:`, searchFilters);
    // Implementation for search
  }, [searchTerm, searchFilters]);
  
  const value: CallOverlayContextType = {
    // Call State
    callData,
    activeCall,
    incomingCall,
    callHistory,
    participants,
    isHost,
    isMuted,
    isVideoOff,
    isScreenSharing,
    isRecording,
    callDuration,
    
    // UI State
    minimized,
    position,
    sidebarOpen,
    activeSection,
    
    // Content State
    shorts,
    livestreams,
    products,
    notifications,
    messages,
    unreadNotifications,
    unreadMessages,
    
    // Search & Filter
    searchTerm,
    searchFilters,
    
    // Call Actions
    startCall,
    endCall,
    acceptIncomingCall,
    declineIncomingCall,
    toggleMute,
    toggleVideo,
    toggleScreenShare,
    toggleRecording,
    addParticipant,
    removeParticipant,
    muteParticipant,
    toggleHost,
    
    // UI Actions
    toggleMinimize,
    moveCall,
    toggleSidebar,
    setActiveSection,
    
    // Content Actions
    likeShort,
    commentOnShort,
    purchaseProduct,
    sendMessage,
    markNotificationAsRead,
    
    // Search Actions
    setSearchTerm,
    updateSearchFilters,
    performSearch
  };
  
  return (
    <CallOverlayContext.Provider value={value}>
      {children}
    </CallOverlayContext.Provider>
  );
};

// Hook
export const useCallOverlay = () => {
  const context = useContext(CallOverlayContext);
  if (!context) {
    throw new Error('useCallOverlay must be used within a CallOverlayProvider');
  }
  return context;
};

// Main Browse Component with YouTube-like Interface
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, FilterList, Mic, VideoCall, Settings, TrendingUp,
  Clock, History, ThumbsUp, Eye, ChevronDown, X, Menu,
  Heart, Share2, Download, MoreVert, Send, Volume2, VolumeX,
  Maximize2, PictureInPicture, SkipBack, SkipForward, Play,
  Pause, Monitor, Users, Crown, Star, Gift, CreditCard,
  Shirt, Smartphone, Headphones, Gamepad2, BookOpen,
  Dumbbell, Pizza, Music2, Camera, Palette, Code
} from 'lucide-react';

const Browse: React.FC = () => {
  const navigate = useNavigate();
  const {
    // Call state
    callData,
    activeCall,
    incomingCall,
    startCall,
    endCall,
    acceptIncomingCall,
    declineIncomingCall,
    toggleMute,
    toggleVideo,
    isMuted,
    isVideoOff,
    callDuration,
    participants,
    
    // UI state
    sidebarOpen,
    toggleSidebar,
    activeSection,
    setActiveSection,
    minimized,
    toggleMinimize,
    
    // Content state
    shorts,
    livestreams,
    products,
    notifications,
    messages,
    unreadNotifications,
    unreadMessages,
    
    // Search state
    searchTerm,
    setSearchTerm,
    searchFilters,
    updateSearchFilters,
    performSearch,
    
    // Content actions
    likeShort,
    sendMessage,
    markNotificationAsRead,
    purchaseProduct
  } = useCallOverlay();
  
  // Local state
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const searchInputRef = useRef(null);
  
  // Categories
  const categories = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'shorts', name: 'Shorts', icon: PlayCircle },
    { id: 'livestreams', name: 'Livestreams', icon: Radio },
    { id: 'shop', name: 'Shop', icon: ShoppingBag },
    { id: 'messages', name: 'Messages', icon: MessageSquare },
    { id: 'notifications', name: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'profile', name: 'Profile', icon: User },
  ];
  
  // Shop categories
  const shopCategories = [
    { id: 'electronics', name: 'Electronics', icon: Smartphone },
    { id: 'fashion', name: 'Fashion', icon: Shirt },
    { id: 'audio', name: 'Audio', icon: Headphones },
    { id: 'gaming', name: 'Gaming', icon: Gamepad2 },
    { id: 'books', name: 'Books', icon: BookOpen },
    { id: 'fitness', name: 'Fitness', icon: Dumbbell },
    { id: 'food', name: 'Food', icon: Pizza },
    { id: 'music', name: 'Music', icon: Music2 },
    { id: 'cameras', name: 'Cameras', icon: Camera },
    { id: 'art', name: 'Art', icon: Palette },
    { id: 'software', name: 'Software', icon: Code },
  ];
  
  // Format duration
  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
  };
  
  // Format view count
  const formatViewCount = (count: number) => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };
  
  // Format time ago
  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return `${Math.floor(interval)}y ago`;
    interval = seconds / 2592000;
    if (interval > 1) return `${Math.floor(interval)}mo ago`;
    interval = seconds / 86400;
    if (interval > 1) return `${Math.floor(interval)}d ago`;
    interval = seconds / 3600;
    if (interval > 1) return `${Math.floor(interval)}h ago`;
    interval = seconds / 60;
    if (interval > 1) return `${Math.floor(interval)}m ago`;
    return 'just now';
  };
  
  return (
    <div className="flex h-screen bg-gray-100 text-black overflow-hidden">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white flex flex-col transition-all duration-300`}>
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className={`flex items-center gap-3 ${!sidebarOpen && 'justify-center'}`}>
            <div className="bg-red-600 rounded-lg p-1">
              <Play className="w-6 h-6 text-white" />
            </div>
            {sidebarOpen && <span className="font-bold text-xl">StreamHub</span>}
          </div>
          <button
            onClick={toggleSidebar}
            className="p-1 rounded hover:bg-gray-800"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>
        
        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2">
          {categories.map(category => (
            <button
              key={category.id}
              onClick={() => setActiveSection(category.id as any)}
              className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 relative ${
                activeSection === category.id ? 'bg-gray-800' : ''
              }`}
            >
              <category.icon className="w-5 h-5" />
              {sidebarOpen && <span>{category.name}</span>}
              {category.badge && category.badge > 0 && (
                <span className="absolute right-3 bg-red-600 text-white text-xs rounded-full px-2 py-0.5">
                  {category.badge > 99 ? '99+' : category.badge}
                </span>
              )}
            </button>
          ))}
          
          {/* Shop Categories (when shop is active) */}
          {activeSection === 'shop' && sidebarOpen && (
            <>
              <div className="border-t border-gray-800 my-2"></div>
              <div className="px-3 py-2 text-xs text-gray-400 uppercase">Categories</div>
              {shopCategories.map(category => (
                <button
                  key={category.id}
                  className="w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 pl-6"
                >
                  <category.icon className="w-4 h-4" />
                  <span className="text-sm">{category.name}</span>
                </button>
              ))}
            </>
          )}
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
              <div className="flex-1">
                <p className="font-medium text-sm">John Doe</p>
                <p className="text-xs text-gray-400">@johndoe</p>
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
              {/* Search Bar */}
              <div className="relative flex-1 max-w-2xl">
                <div className="relative">
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search videos, shorts, livestreams, products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => setShowSearchSuggestions(true)}
                    className="w-full border border-gray-300 rounded-l-full py-2 px-4 pr-10 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    onClick={performSearch}
                    className="absolute right-0 top-0 h-full bg-gray-100 border border-l-0 border-gray-300 rounded-r-full px-3 hover:bg-gray-200"
                  >
                    <Search className="w-5 h-5" />
                  </button>
                </div>
                
                {/* Search Suggestions */}
                {showSearchSuggestions && (
                  <div className="absolute top-full mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg z-20">
                    <div className="p-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                        <FilterList className="w-4 h-4" />
                        <span>Filters</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={searchFilters.category}
                          onChange={(e) => updateSearchFilters({ category: e.target.value })}
                          className="text-sm border rounded p-1"
                        >
                          <option value="all">All Categories</option>
                          <option value="videos">Videos</option>
                          <option value="shorts">Shorts</option>
                          <option value="livestreams">Livestreams</option>
                          <option value="products">Products</option>
                        </select>
                        <select
                          value={searchFilters.dateRange}
                          onChange={(e) => updateSearchFilters({ dateRange: e.target.value })}
                          className="text-sm border rounded p-1"
                        >
                          <option value="all">Any Time</option>
                          <option value="today">Today</option>
                          <option value="week">This Week</option>
                          <option value="month">This Month</option>
                          <option value="year">This Year</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* User Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => startCall('video', 'New Video Call')}
                className="p-2 rounded-full hover:bg-gray-100"
              >
                <VideoCall className="w-6 h-6" />
              </button>
              <button
                onClick={() => setShowMessages(!showMessages)}
                className="relative p-2 rounded-full hover:bg-gray-100"
              >
                <MessageSquare className="w-6 h-6" />
                {unreadMessages > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadMessages > 99 ? '99+' : unreadMessages}
                  </span>
                )}
              </button>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-full hover:bg-gray-100"
              >
                <Bell className="w-6 h-6" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </button>
              <button className="p-2 rounded-full hover:bg-gray-100">
                <Settings className="w-6 h-6" />
              </button>
              <img
                src="/current-user-avatar.png"
                alt="User"
                className="w-8 h-8 rounded-full cursor-pointer"
                onClick={() => setActiveSection('profile')}
              />
            </div>
          </div>
        </header>
        
        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Home Section */}
          {activeSection === 'home' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {/* Videos Grid */}
              {shorts.slice(0, 8).map(short => (
                <div
                  key={short.id}
                  className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => setSelectedVideo(short)}
                >
                  <div className="relative aspect-video bg-gray-200">
                    <img
                      src={short.thumbnailUrl}
                      alt={short.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                      {short.duration}
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium line-clamp-2 text-sm mb-1">{short.title}</h3>
                    <div className="flex items-center text-xs text-gray-600">
                      <span>{short.creator.name}</span>
                      <span className="mx-1">•</span>
                      <span>{formatViewCount(short.views)} views</span>
                      <span className="mx-1">•</span>
                      <span>{formatTimeAgo(short.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          likeShort(short.id);
                        }}
                        className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-800"
                      >
                        <Heart className="w-3 h-3" />
                        <span>{formatViewCount(short.likes)}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Shorts Section */}
          {activeSection === 'shorts' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
              {shorts.map(short => (
                <div
                  key={short.id}
                  className="relative aspect-[9/16] bg-gray-200 rounded-lg overflow-hidden cursor-pointer group"
                  onClick={() => setSelectedVideo(short)}
                >
                  <img
                    src={short.thumbnailUrl}
                    alt={short.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-2 left-2 right-2">
                      <h3 className="text-white text-xs font-medium line-clamp-2">{short.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-white text-xs">{formatViewCount(short.views)} views</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            likeShort(short.id);
                          }}
                          className="text-white"
                        >
                          <Heart className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Livestreams Section */}
          {activeSection === 'livestreams' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {livestreams.map(stream => (
                <div
                  key={stream.id}
                  className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => setSelectedVideo(stream)}
                >
                  <div className="relative aspect-video bg-gray-200">
                    <div className="absolute inset-0 bg-red-600/20"></div>
                    <div className="absolute top-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                      <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                      LIVE
                    </div>
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">
                      <Eye className="w-3 h-3 inline mr-1" />
                      {formatViewCount(stream.viewerCount || 0)}
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm mb-1">{stream.title}</h3>
                    <div className="flex items-center text-xs text-gray-600">
                      <span>{stream.host}</span>
                      <span className="mx-1">•</span>
                      <span>{stream.participants.length} watching</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Shop Section */}
          {activeSection === 'shop' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {products.map(product => (
                <div
                  key={product.id}
                  className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition-shadow cursor-pointer"
                >
                  <div className="relative aspect-square bg-gray-200">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.rating >= 4.5 && (
                      <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        Popular
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm mb-1 line-clamp-2">{product.name}</h3>
                    <div className="flex items-center gap-1 mb-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${i < Math.floor(product.rating) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
                        />
                      ))}
                      <span className="text-xs text-gray-600">({product.reviews})</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">${product.price}</span>
                      <button
                        onClick={() => purchaseProduct(product.id)}
                        className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {/* Messages Section */}
          {activeSection === 'messages' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-lg shadow">
                <div className="border-b p-4">
                  <h2 className="text-xl font-semibold">Messages</h2>
                </div>
                <div className="h-96 overflow-y-auto p-4">
                  {messages.map(message => (
                    <div key={message.id} className="flex gap-3 mb-4">
                      <img
                        src={message.sender.avatar || '/default-avatar.png'}
                        alt={message.sender.name}
                        className="w-10 h-10 rounded-full"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{message.sender.name}</span>
                          <span className="text-xs text-gray-500">{formatTimeAgo(message.timestamp)}</span>
                        </div>
                        <p className="text-sm">{message.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t p-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      className="flex-1 border rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={() => {
                        if (messageInput.trim()) {
                          sendMessage(messageInput);
                          setMessageInput('');
                        }
                      }}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Notifications Section */}
          {activeSection === 'notifications' && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-lg shadow">
                <div className="border-b p-4">
                  <h2 className="text-xl font-semibold">Notifications</h2>
                </div>
                <div className="divide-y">
                  {notifications.map(notification => (
                    <div
                      key={notification.id}
                      className={`p-4 hover:bg-gray-50 cursor-pointer ${!notification.read ? 'bg-blue-50' : ''}`}
                      onClick={() => markNotificationAsRead(notification.id)}
                    >
                      <div className="flex gap-3">
                        <img
                          src={notification.user.avatar || '/default-avatar.png'}
                          alt={notification.user.name}
                          className="w-10 h-10 rounded-full"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{notification.user.name}</span>
                            <span className="text-xs text-gray-500">{formatTimeAgo(notification.timestamp)}</span>
                          </div>
                          <p className="text-sm font-medium">{notification.title}</p>
                          <p className="text-sm text-gray-600">{notification.message}</p>
                        </div>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          {/* Profile Section */}
          {activeSection === 'profile' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-lg shadow">
                <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
                <div className="px-6 pb-6">
                  <div className="flex items-end -mt-12 mb-4">
                    <img
                      src="/current-user-avatar.png"
                      alt="Profile"
                      className="w-24 h-24 rounded-full border-4 border-white"
                    />
                    <div className="ml-4 mb-2">
                      <h2 className="text-2xl font-bold">John Doe</h2>
                      <p className="text-gray-600">@johndoe</p>
                    </div>
                    <button className="ml-auto mb-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                      Edit Profile
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-4 py-4 border-t">
                    <div className="text-center">
                      <div className="text-2xl font-bold">1.2K</div>
                      <div className="text-gray-600">Followers</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">847</div>
                      <div className="text-gray-600">Following</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">156</div>
                      <div className="text-gray-600">Videos</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Call Overlay */}
      {activeCall && callData && (
        <div
          className={`fixed bg-gray-900 text-white shadow-2xl rounded-lg overflow-hidden ${
            minimized ? 'w-80 h-20' : 'w-96 h-96'
          }`}
          style={{ left: position.x, top: position.y }}
        >
          {/* Call Header */}
          <div className="bg-gray-800 p-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span className="text-sm font-medium">{callData.title}</span>
              <span className="text-xs text-gray-400">({formatDuration(callDuration)})</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={toggleMinimize}
                className="p-1 hover:bg-gray-700 rounded"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                onClick={endCall}
                className="p-1 hover:bg-red-600 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {!minimized && (
            <>
              {/* Call Content */}
              <div className="p-4 h-48 flex flex-col">
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <Users className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-sm">{participants.length + 1} participants</p>
                  </div>
                </div>
                
                {/* Call Controls */}
                <div className="flex items-center justify-center gap-2 mt-4">
                  <button
                    onClick={toggleMute}
                    className={`p-3 rounded-full ${isMuted ? 'bg-red-600' : 'bg-gray-700'} hover:opacity-80`}
                  >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={toggleVideo}
                    className={`p-3 rounded-full ${isVideoOff ? 'bg-red-600' : 'bg-gray-700'} hover:opacity-80`}
                  >
                    {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                  </button>
                  <button
                    onClick={endCall}
                    className="p-3 bg-red-600 rounded-full hover:opacity-80"
                  >
                    <PhoneOff className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
      
      {/* Incoming Call Modal */}
      {incomingCall && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Incoming Call</h3>
              <p className="text-gray-600 mb-4">{incomingCall.title}</p>
              <p className="text-sm text-gray-500 mb-6">from {incomingCall.host}</p>
              <div className="flex gap-3">
                <button
                  onClick={acceptIncomingCall}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                >
                  Accept
                </button>
                <button
                  onClick={declineIncomingCall}
                  className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
                >
                  Decline
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Video Modal (for selected videos) */}
      {selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex">
          <div className="flex-1 flex flex-col">
            <div className="flex items-center justify-between p-4">
              <h2 className="text-white text-xl">{selectedVideo.title}</h2>
              <button
                onClick={() => setSelectedVideo(null)}
                className="text-white hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center">
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                {/* Video player would go here */}
                <div className="w-full h-full flex items-center justify-center">
                  <Play className="w-16 h-16 text-white/50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Browse;
