import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { mockVideos, mockLivestreams, mockSubscriptions, mockCategories, mockTrending } from "../mockData";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import VideoGrid from "../components/VideoGrid";
import MiniPlayer from "../components/MiniPlayer";
import ShortsGrid from "../components/ShortsGrid";
import SkeletonLoader from "../components/SkeletonLoader";
import CategoryPills from "../components/CategoryPills";
import SectionHeader from "../components/SectionHeader";
import VirtualizedGrid from "../components/VirtualizedGrid";
import useInfiniteScroll from "../hooks/useInfiniteScroll";
import useDebounce from "../hooks/useDebounce";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { useWatchHistory } from "../context/WatchHistoryContext";
import { usePreferences } from "../context/PreferencesContext";

const MintZaHome = () => {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { 
    miniPlayer, 
    setMiniPlayer, 
    isMiniPlayerPlaying, 
    toggleMiniPlayerPlay,
    recentlyWatched
  } = useVideoPlayer();
  const { addToWatchHistory } = useWatchHistory();
  const { preferences, updatePreferences } = usePreferences();
  
  // State for content sections
  const [homeFeed, setHomeFeed] = useState({
    recommended: [],
    trending: [],
    newVideos: [],
    liveStreams: [],
    shorts: [],
    subscriptionsFeed: [],
    categories: []
  });
  
  // State for UI and interactions
  const [activeSection, setActiveSection] = useState("home");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState({
    recommended: true,
    trending: true,
    newVideos: true,
    liveStreams: true,
    shorts: true,
    subscriptionsFeed: true
  });
  const [error, setError] = useState({
    recommended: null,
    trending: null,
    newVideos: null,
    liveStreams: null,
    shorts: null,
    subscriptionsFeed: null
  });
  
  // State for filters and sorting
  const [viewMode, setViewMode] = useState(preferences.viewMode || "grid");
  const [sortBy, setSortBy] = useState(preferences.sortBy || "relevance");
  const [durationFilter, setDurationFilter] = useState(preferences.durationFilter || "any");
  const [uploadDateFilter, setUploadDateFilter] = useState(preferences.uploadDateFilter || "any");
  const [selectedFeatures, setSelectedFeatures] = useState(preferences.selectedFeatures || []);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(preferences.sidebarCollapsed || false);
  
  // Pagination and infinite scroll
  const [page, setPage] = useState({
    recommended: 1,
    trending: 1,
    newVideos: 1,
    liveStreams: 1,
    shorts: 1,
    subscriptionsFeed: 1
  });
  const [hasMore, setHasMore] = useState({
    recommended: true,
    trending: true,
    newVideos: true,
    liveStreams: true,
    shorts: true,
    subscriptionsFeed: true
  });
  
  // Refs for intersection observer
  const recommendedRef = useRef(null);
  const trendingRef = useRef(null);
  const newVideosRef = useRef(null);
  const liveStreamsRef = useRef(null);
  const shortsRef = useRef(null);
  const subscriptionsFeedRef = useRef(null);
  
  // Debounced search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  
  // Fetch data for different sections
  const fetchRecommended = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, recommended: true }));
    setError(prev => ({ ...prev, recommended: null }));
    
    try {
      // In a real app, this would be an API call
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data - in a real app, you'd fetch from an API
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newVideos = mockVideos.slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, recommended: newVideos }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          recommended: [...prev.recommended, ...newVideos] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        recommended: endIndex < mockVideos.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        recommended: "Failed to load recommended videos. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, recommended: false }));
    }
  }, []);
  
  const fetchTrending = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, trending: true }));
    setError(prev => ({ ...prev, trending: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newTrending = mockTrending.slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, trending: newTrending }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          trending: [...prev.trending, ...newTrending] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        trending: endIndex < mockTrending.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        trending: "Failed to load trending videos. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, trending: false }));
    }
  }, []);
  
  const fetchNewVideos = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, newVideos: true }));
    setError(prev => ({ ...prev, newVideos: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newVideos = [...mockVideos].sort((a, b) => 
        new Date(b.uploadDate) - new Date(a.uploadDate)
      ).slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, newVideos }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          newVideos: [...prev.newVideos, ...newVideos] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        newVideos: endIndex < mockVideos.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        newVideos: "Failed to load new videos. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, newVideos: false }));
    }
  }, []);
  
  const fetchLiveStreams = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, liveStreams: true }));
    setError(prev => ({ ...prev, liveStreams: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newStreams = mockLivestreams.slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, liveStreams: newStreams }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          liveStreams: [...prev.liveStreams, ...newStreams] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        liveStreams: endIndex < mockLivestreams.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        liveStreams: "Failed to load live streams. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, liveStreams: false }));
    }
  }, []);
  
  const fetchShorts = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, shorts: true }));
    setError(prev => ({ ...prev, shorts: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data - filtering for short videos
      const shortVideos = mockVideos.filter(video => video.duration < 60);
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newShorts = shortVideos.slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, shorts: newShorts }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          shorts: [...prev.shorts, ...newShorts] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        shorts: endIndex < shortVideos.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        shorts: "Failed to load shorts. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, shorts: false }));
    }
  }, []);
  
  const fetchSubscriptionsFeed = useCallback(async (pageNum = 1, reset = false) => {
    if (!isAuthenticated) return;
    
    setLoading(prev => ({ ...prev, subscriptionsFeed: true }));
    setError(prev => ({ ...prev, subscriptionsFeed: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data - videos from subscribed channels
      const subscriptionVideos = mockVideos.filter(video => 
        mockSubscriptions.some(sub => sub.channelId === video.channelId)
      );
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newVideos = subscriptionVideos.slice(startIndex, endIndex);
      
      if (reset) {
        setHomeFeed(prev => ({ ...prev, subscriptionsFeed: newVideos }));
      } else {
        setHomeFeed(prev => ({ 
          ...prev, 
          subscriptionsFeed: [...prev.subscriptionsFeed, ...newVideos] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        subscriptionsFeed: endIndex < subscriptionVideos.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        subscriptionsFeed: "Failed to load subscription feed. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, subscriptionsFeed: false }));
    }
  }, [isAuthenticated]);
  
  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Mock data
      setHomeFeed(prev => ({ ...prev, categories: mockCategories }));
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  }, []);
  
  // Initial data fetch
  useEffect(() => {
    fetchRecommended(1, true);
    fetchTrending(1, true);
    fetchNewVideos(1, true);
    fetchLiveStreams(1, true);
    fetchShorts(1, true);
    fetchCategories();
    
    if (isAuthenticated) {
      fetchSubscriptionsFeed(1, true);
    }
  }, [isAuthenticated, fetchRecommended, fetchTrending, fetchNewVideos, fetchLiveStreams, fetchShorts, fetchCategories, fetchSubscriptionsFeed]);
  
  // Search functionality
  useEffect(() => {
    if (debouncedSearchTerm) {
      // In a real app, this would trigger a search API call
      console.log("Searching for:", debouncedSearchTerm);
    }
  }, [debouncedSearchTerm]);
  
  // Infinite scroll for different sections
  useInfiniteScroll({
    ref: recommendedRef,
    hasMore: hasMore.recommended,
    isLoading: loading.recommended,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, recommended: prev.recommended + 1 }));
      fetchRecommended(page.recommended + 1);
    }
  });
  
  useInfiniteScroll({
    ref: trendingRef,
    hasMore: hasMore.trending,
    isLoading: loading.trending,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, trending: prev.trending + 1 }));
      fetchTrending(page.trending + 1);
    }
  });
  
  useInfiniteScroll({
    ref: newVideosRef,
    hasMore: hasMore.newVideos,
    isLoading: loading.newVideos,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, newVideos: prev.newVideos + 1 }));
      fetchNewVideos(page.newVideos + 1);
    }
  });
  
  useInfiniteScroll({
    ref: liveStreamsRef,
    hasMore: hasMore.liveStreams,
    isLoading: loading.liveStreams,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, liveStreams: prev.liveStreams + 1 }));
      fetchLiveStreams(page.liveStreams + 1);
    }
  });
  
  useInfiniteScroll({
    ref: shortsRef,
    hasMore: hasMore.shorts,
    isLoading: loading.shorts,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, shorts: prev.shorts + 1 }));
      fetchShorts(page.shorts + 1);
    }
  });
  
  useInfiniteScroll({
    ref: subscriptionsFeedRef,
    hasMore: hasMore.subscriptionsFeed,
    isLoading: loading.subscriptionsFeed,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, subscriptionsFeed: prev.subscriptionsFeed + 1 }));
      fetchSubscriptionsFeed(page.subscriptionsFeed + 1);
    }
  });
  
  // Save preferences when they change
  useEffect(() => {
    updatePreferences({
      viewMode,
      sortBy,
      durationFilter,
      uploadDateFilter,
      selectedFeatures,
      sidebarCollapsed: isSidebarCollapsed
    });
  }, [viewMode, sortBy, durationFilter, uploadDateFilter, selectedFeatures, isSidebarCollapsed, updatePreferences]);
  
  // Event handlers
  const handleVideoClick = (video) => {
    addToWatchHistory(video);
    
    if (miniPlayer) {
      setMiniPlayer(video);
    } else {
      navigate(`/watch/${video.id}`);
    }
  };
  
  const handleChannelClick = (channel) => {
    navigate(`/channel/${channel.id}`);
  };
  
  const handleMiniPlayerClose = () => {
    setMiniPlayer(null);
  };
  
  const handleMiniPlayerExpand = () => {
    if (miniPlayer) {
      navigate(`/watch/${miniPlayer.id}`);
      setMiniPlayer(null);
    }
  };
  
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    // In a real app, this would trigger a new API call with the category filter
    fetchRecommended(1, true);
  };
  
  const handleRefreshSection = (section) => {
    switch (section) {
      case "recommended":
        fetchRecommended(1, true);
        break;
      case "trending":
        fetchTrending(1, true);
        break;
      case "newVideos":
        fetchNewVideos(1, true);
        break;
      case "liveStreams":
        fetchLiveStreams(1, true);
        break;
      case "shorts":
        fetchShorts(1, true);
        break;
      case "subscriptionsFeed":
        fetchSubscriptionsFeed(1, true);
        break;
      default:
        break;
    }
  };
  
  // Memoized components for performance
  const RecommendedSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Recommended for you" 
        onRefresh={() => handleRefreshSection("recommended")}
      />
      {loading.recommended && homeFeed.recommended.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.recommended ? (
        <div className="error-message">{error.recommended}</div>
      ) : (
        <VirtualizedGrid
          videos={homeFeed.recommended}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.recommended}
        />
      )}
      <div ref={recommendedRef} className="scroll-trigger" />
    </section>
  ), [homeFeed.recommended, loading.recommended, error.recommended, viewMode, handleVideoClick, handleChannelClick]);
  
  const TrendingSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Trending" 
        onRefresh={() => handleRefreshSection("trending")}
      />
      {loading.trending && homeFeed.trending.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.trending ? (
        <div className="error-message">{error.trending}</div>
      ) : (
        <VirtualizedGrid
          videos={homeFeed.trending}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.trending}
        />
      )}
      <div ref={trendingRef} className="scroll-trigger" />
    </section>
  ), [homeFeed.trending, loading.trending, error.trending, viewMode, handleVideoClick, handleChannelClick]);
  
  const NewVideosSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="New videos" 
        onRefresh={() => handleRefreshSection("newVideos")}
      />
      {loading.newVideos && homeFeed.newVideos.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.newVideos ? (
        <div className="error-message">{error.newVideos}</div>
      ) : (
        <VirtualizedGrid
          videos={homeFeed.newVideos}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.newVideos}
        />
      )}
      <div ref={newVideosRef} className="scroll-trigger" />
    </section>
  ), [homeFeed.newVideos, loading.newVideos, error.newVideos, viewMode, handleVideoClick, handleChannelClick]);
  
  const LiveStreamsSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Live streams" 
        onRefresh={() => handleRefreshSection("liveStreams")}
      />
      {loading.liveStreams && homeFeed.liveStreams.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.liveStreams ? (
        <div className="error-message">{error.liveStreams}</div>
      ) : (
        <VirtualizedGrid
          videos={homeFeed.liveStreams}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.liveStreams}
        />
      )}
      <div ref={liveStreamsRef} className="scroll-trigger" />
    </section>
  ), [homeFeed.liveStreams, loading.liveStreams, error.liveStreams, viewMode, handleVideoClick, handleChannelClick]);
  
  const ShortsSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Shorts" 
        onRefresh={() => handleRefreshSection("shorts")}
      />
      {loading.shorts && homeFeed.shorts.length === 0 ? (
        <SkeletonLoader type="shorts" count={20} />
      ) : error.shorts ? (
        <div className="error-message">{error.shorts}</div>
      ) : (
        <ShortsGrid
          shorts={homeFeed.shorts}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          loading={loading.shorts}
        />
      )}
      <div ref={shortsRef} className="scroll-trigger" />
    </section>
  ), [homeFeed.shorts, loading.shorts, error.shorts, handleVideoClick, handleChannelClick]);
  
  const SubscriptionsSection = useMemo(() => {
    if (!isAuthenticated) return null;
    
    return (
      <section className="content-section">
        <SectionHeader 
          title="From your subscriptions" 
          onRefresh={() => handleRefreshSection("subscriptionsFeed")}
        />
        {loading.subscriptionsFeed && homeFeed.subscriptionsFeed.length === 0 ? (
          <SkeletonLoader type="grid" count={20} />
        ) : error.subscriptionsFeed ? (
          <div className="error-message">{error.subscriptionsFeed}</div>
        ) : (
          <VirtualizedGrid
            videos={homeFeed.subscriptionsFeed}
            onVideoClick={handleVideoClick}
            onChannelClick={handleChannelClick}
            viewMode={viewMode}
            loading={loading.subscriptionsFeed}
          />
        )}
        <div ref={subscriptionsFeedRef} className="scroll-trigger" />
      </section>
    );
  }, [isAuthenticated, homeFeed.subscriptionsFeed, loading.subscriptionsFeed, error.subscriptionsFeed, viewMode, handleVideoClick, handleChannelClick]);
  
  return (
    <div className={`mintza-home ${isDarkMode ? "dark-mode" : ""}`}>
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onUploadClick={() => navigate("/upload")}
        onAppsClick={() => {}}
        onNotificationsClick={() => navigate("/notifications")}
        notificationCount={0}
        onThemeToggle={toggleTheme}
        isDarkMode={isDarkMode}
        onSettingsClick={() => navigate("/settings")}
        user={user}
        onSignOut={() => navigate("/signin")}
      />

      <div className="main-layout">
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          subscriptions={mockSubscriptions}
          onChannelClick={handleChannelClick}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          user={user}
        />

        <main className="main-content">
          <CategoryPills
            categories={homeFeed.categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
          />
          
          <div className="content-container">
            {activeSection === "home" && (
              <>
                {RecommendedSection}
                {TrendingSection}
                {NewVideosSection}
                {ShortsSection}
                {LiveStreamsSection}
                {SubscriptionsSection}
              </>
            )}
            
            {activeSection === "trending" && TrendingSection}
            {activeSection === "shorts" && ShortsSection}
            {activeSection === "live" && LiveStreamsSection}
            {activeSection === "subscriptions" && SubscriptionsSection}
          </div>
        </main>
      </div>

      {miniPlayer && (
        <MiniPlayer
          video={miniPlayer}
          onClose={handleMiniPlayerClose}
          onExpand={handleMiniPlayerExpand}
          isPlaying={isMiniPlayerPlaying}
          onPlayPause={toggleMiniPlayerPlay}
        />
      )}
    </div>
  );
};

export default MintZaHome;
