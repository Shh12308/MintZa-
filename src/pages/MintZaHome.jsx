import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { 
  mockVideos, 
  mockLivestreams, 
  mockSubscriptions, 
  mockCategories, 
  mockTrending,
  mockProfiles,
  mockShopItems
} from "../mockData";
import Header from "../components/Header";
import Sidebar from "../components/Header";
import VideoGrid from "../components/VideoGrid";
import MiniPlayer from "../components/MiniPlayer";
import ShortsGrid from "../components/ShortsGrid";
import SkeletonLoader from "../components/SkeletonLoader";
import CategoryPills from "../components/CategoryPills";
import SectionHeader from "../components/SectionHeader";
import VirtualizedGrid from "../components/VirtualizedGrid";
import ProfileCard from "../components/ProfileCard";
import ShopGrid from "../components/ShopGrid";
import useInfiniteScroll from "../hooks/useInfiniteScroll";
import useDebounce from "../hooks/useDebounce";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { useWatchHistory } from "../context/WatchHistoryContext";
import { usePreferences } from "../context/PreferencesContext";

const MintZaBrowse = () => {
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
  const [browseContent, setBrowseContent] = useState({
    videos: [],
    shorts: [],
    profiles: [],
    livestreams: [],
    shopItems: [],
    categories: []
  });
  
  // State for UI and interactions
  const [activeTab, setActiveTab] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState({
    videos: true,
    shorts: true,
    profiles: true,
    livestreams: true,
    shopItems: true
  });
  const [error, setError] = useState({
    videos: null,
    shorts: null,
    profiles: null,
    livestreams: null,
    shopItems: null
  });
  
  // State for filters and sorting
  const [viewMode, setViewMode] = useState(preferences.viewMode || "grid");
  const [sortBy, setSortBy] = useState(preferences.sortBy || "relevance");
  const [durationFilter, setDurationFilter] = useState(preferences.durationFilter || "any");
  const [uploadDateFilter, setUploadDateFilter] = useState(preferences.uploadDateFilter || "any");
  const [selectedFeatures, setSelectedFeatures] = useState(preferences.selectedFeatures || []);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(preferences.sidebarCollapsed || false);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 100 });
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination and infinite scroll
  const [page, setPage] = useState({
    videos: 1,
    shorts: 1,
    profiles: 1,
    livestreams: 1,
    shopItems: 1
  });
  const [hasMore, setHasMore] = useState({
    videos: true,
    shorts: true,
    profiles: true,
    livestreams: true,
    shopItems: true
  });
  
  // Refs for intersection observer
  const videosRef = useRef(null);
  const shortsRef = useRef(null);
  const profilesRef = useRef(null);
  const livestreamsRef = useRef(null);
  const shopItemsRef = useRef(null);
  
  // Debounced search term
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  
  // Fetch data for different sections
  const fetchVideos = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, videos: true }));
    setError(prev => ({ ...prev, videos: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data - in a real app, you'd fetch from an API
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newVideos = mockVideos.slice(startIndex, endIndex);
      
      if (reset) {
        setBrowseContent(prev => ({ ...prev, videos: newVideos }));
      } else {
        setBrowseContent(prev => ({ 
          ...prev, 
          videos: [...prev.videos, ...newVideos] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        videos: endIndex < mockVideos.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        videos: "Failed to load videos. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, videos: false }));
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
        setBrowseContent(prev => ({ ...prev, shorts: newShorts }));
      } else {
        setBrowseContent(prev => ({ 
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
  
  const fetchProfiles = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, profiles: true }));
    setError(prev => ({ ...prev, profiles: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newProfiles = mockProfiles.slice(startIndex, endIndex);
      
      if (reset) {
        setBrowseContent(prev => ({ ...prev, profiles: newProfiles }));
      } else {
        setBrowseContent(prev => ({ 
          ...prev, 
          profiles: [...prev.profiles, ...newProfiles] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        profiles: endIndex < mockProfiles.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        profiles: "Failed to load profiles. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, profiles: false }));
    }
  }, []);
  
  const fetchLivestreams = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, livestreams: true }));
    setError(prev => ({ ...prev, livestreams: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newStreams = mockLivestreams.slice(startIndex, endIndex);
      
      if (reset) {
        setBrowseContent(prev => ({ ...prev, livestreams: newStreams }));
      } else {
        setBrowseContent(prev => ({ 
          ...prev, 
          livestreams: [...prev.livestreams, ...newStreams] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        livestreams: endIndex < mockLivestreams.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        livestreams: "Failed to load live streams. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, livestreams: false }));
    }
  }, []);
  
  const fetchShopItems = useCallback(async (pageNum = 1, reset = false) => {
    setLoading(prev => ({ ...prev, shopItems: true }));
    setError(prev => ({ ...prev, shopItems: null }));
    
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock data
      const startIndex = (pageNum - 1) * 20;
      const endIndex = startIndex + 20;
      const newItems = mockShopItems.slice(startIndex, endIndex);
      
      if (reset) {
        setBrowseContent(prev => ({ ...prev, shopItems: newItems }));
      } else {
        setBrowseContent(prev => ({ 
          ...prev, 
          shopItems: [...prev.shopItems, ...newItems] 
        }));
      }
      
      setHasMore(prev => ({ 
        ...prev, 
        shopItems: endIndex < mockShopItems.length 
      }));
    } catch (err) {
      setError(prev => ({ 
        ...prev, 
        shopItems: "Failed to load shop items. Please try again." 
      }));
    } finally {
      setLoading(prev => ({ ...prev, shopItems: false }));
    }
  }, []);
  
  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      // Simulating API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Mock data
      setBrowseContent(prev => ({ ...prev, categories: mockCategories }));
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  }, []);
  
  // Initial data fetch
  useEffect(() => {
    fetchVideos(1, true);
    fetchShorts(1, true);
    fetchProfiles(1, true);
    fetchLivestreams(1, true);
    fetchShopItems(1, true);
    fetchCategories();
  }, [fetchVideos, fetchShorts, fetchProfiles, fetchLivestreams, fetchShopItems, fetchCategories]);
  
  // Search functionality
  useEffect(() => {
    if (debouncedSearchTerm) {
      // In a real app, this would trigger a search API call
      console.log("Searching for:", debouncedSearchTerm);
      
      // Reset and fetch new data based on search term
      fetchVideos(1, true);
      fetchShorts(1, true);
      fetchProfiles(1, true);
      fetchLivestreams(1, true);
      fetchShopItems(1, true);
    }
  }, [debouncedSearchTerm, fetchVideos, fetchShorts, fetchProfiles, fetchLivestreams, fetchShopItems]);
  
  // Infinite scroll for different sections
  useInfiniteScroll({
    ref: videosRef,
    hasMore: hasMore.videos,
    isLoading: loading.videos,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, videos: prev.videos + 1 }));
      fetchVideos(page.videos + 1);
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
    ref: profilesRef,
    hasMore: hasMore.profiles,
    isLoading: loading.profiles,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, profiles: prev.profiles + 1 }));
      fetchProfiles(page.profiles + 1);
    }
  });
  
  useInfiniteScroll({
    ref: livestreamsRef,
    hasMore: hasMore.livestreams,
    isLoading: loading.livestreams,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, livestreams: prev.livestreams + 1 }));
      fetchLivestreams(page.livestreams + 1);
    }
  });
  
  useInfiniteScroll({
    ref: shopItemsRef,
    hasMore: hasMore.shopItems,
    isLoading: loading.shopItems,
    onLoadMore: () => {
      setPage(prev => ({ ...prev, shopItems: prev.shopItems + 1 }));
      fetchShopItems(page.shopItems + 1);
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
  
  const handleProfileClick = (profile) => {
    navigate(`/profile/${profile.id}`);
  };
  
  const handleShopItemClick = (item) => {
    navigate(`/shop/${item.id}`);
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
    fetchVideos(1, true);
    fetchShorts(1, true);
    fetchProfiles(1, true);
    fetchLivestreams(1, true);
    fetchShopItems(1, true);
  };
  
  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };
  
  const handleFilterChange = (filterType, value) => {
    switch (filterType) {
      case "sortBy":
        setSortBy(value);
        break;
      case "duration":
        setDurationFilter(value);
        break;
      case "uploadDate":
        setUploadDateFilter(value);
        break;
      case "features":
        setSelectedFeatures(value);
        break;
      case "priceRange":
        setPriceRange(value);
        break;
      default:
        break;
    }
    
    // Reset and fetch new data with filters
    fetchVideos(1, true);
    fetchShorts(1, true);
    fetchProfiles(1, true);
    fetchLivestreams(1, true);
    fetchShopItems(1, true);
  };
  
  const handleRefreshSection = (section) => {
    switch (section) {
      case "videos":
        fetchVideos(1, true);
        break;
      case "shorts":
        fetchShorts(1, true);
        break;
      case "profiles":
        fetchProfiles(1, true);
        break;
      case "livestreams":
        fetchLivestreams(1, true);
        break;
      case "shopItems":
        fetchShopItems(1, true);
        break;
      default:
        break;
    }
  };
  
  // Memoized components for performance
  const VideosSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Videos" 
        onRefresh={() => handleRefreshSection("videos")}
      />
      {loading.videos && browseContent.videos.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.videos ? (
        <div className="error-message">{error.videos}</div>
      ) : (
        <VirtualizedGrid
          videos={browseContent.videos}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.videos}
        />
      )}
      <div ref={videosRef} className="scroll-trigger" />
    </section>
  ), [browseContent.videos, loading.videos, error.videos, viewMode, handleVideoClick, handleChannelClick]);
  
  const ShortsSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Shorts" 
        onRefresh={() => handleRefreshSection("shorts")}
      />
      {loading.shorts && browseContent.shorts.length === 0 ? (
        <SkeletonLoader type="shorts" count={20} />
      ) : error.shorts ? (
        <div className="error-message">{error.shorts}</div>
      ) : (
        <ShortsGrid
          shorts={browseContent.shorts}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          loading={loading.shorts}
        />
      )}
      <div ref={shortsRef} className="scroll-trigger" />
    </section>
  ), [browseContent.shorts, loading.shorts, error.shorts, handleVideoClick, handleChannelClick]);
  
  const ProfilesSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Profiles" 
        onRefresh={() => handleRefreshSection("profiles")}
      />
      {loading.profiles && browseContent.profiles.length === 0 ? (
        <SkeletonLoader type="profile" count={20} />
      ) : error.profiles ? (
        <div className="error-message">{error.profiles}</div>
      ) : (
        <div className="profiles-grid">
          {browseContent.profiles.map(profile => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onClick={() => handleProfileClick(profile)}
            />
          ))}
        </div>
      )}
      <div ref={profilesRef} className="scroll-trigger" />
    </section>
  ), [browseContent.profiles, loading.profiles, error.profiles, handleProfileClick]);
  
  const LivestreamsSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Live Streams" 
        onRefresh={() => handleRefreshSection("livestreams")}
      />
      {loading.livestreams && browseContent.livestreams.length === 0 ? (
        <SkeletonLoader type="grid" count={20} />
      ) : error.livestreams ? (
        <div className="error-message">{error.livestreams}</div>
      ) : (
        <VirtualizedGrid
          videos={browseContent.livestreams}
          onVideoClick={handleVideoClick}
          onChannelClick={handleChannelClick}
          viewMode={viewMode}
          loading={loading.livestreams}
        />
      )}
      <div ref={livestreamsRef} className="scroll-trigger" />
    </section>
  ), [browseContent.livestreams, loading.livestreams, error.livestreams, viewMode, handleVideoClick, handleChannelClick]);
  
  const ShopSection = useMemo(() => (
    <section className="content-section">
      <SectionHeader 
        title="Shop" 
        onRefresh={() => handleRefreshSection("shopItems")}
      />
      {loading.shopItems && browseContent.shopItems.length === 0 ? (
        <SkeletonLoader type="shop" count={20} />
      ) : error.shopItems ? (
        <div className="error-message">{error.shopItems}</div>
      ) : (
        <ShopGrid
          items={browseContent.shopItems}
          onItemClick={handleShopItemClick}
          loading={loading.shopItems}
        />
      )}
      <div ref={shopItemsRef} className="scroll-trigger" />
    </section>
  ), [browseContent.shopItems, loading.shopItems, error.shopItems, handleShopItemClick]);
  
  return (
    <div className={`mintza-browse ${isDarkMode ? "dark-mode" : ""}`}>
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
          activeSection="browse"
          setActiveSection={() => {}}
          subscriptions={mockSubscriptions}
          onChannelClick={handleChannelClick}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          user={user}
        />

        <main className="main-content">
          <div className="browse-tabs">
            <button 
              className={`tab-button ${activeTab === "all" ? "active" : ""}`}
              onClick={() => handleTabChange("all")}
            >
              All
            </button>
            <button 
              className={`tab-button ${activeTab === "videos" ? "active" : ""}`}
              onClick={() => handleTabChange("videos")}
            >
              Videos
            </button>
            <button 
              className={`tab-button ${activeTab === "shorts" ? "active" : ""}`}
              onClick={() => handleTabChange("shorts")}
            >
              Shorts
            </button>
            <button 
              className={`tab-button ${activeTab === "profiles" ? "active" : ""}`}
              onClick={() => handleTabChange("profiles")}
            >
              Profiles
            </button>
            <button 
              className={`tab-button ${activeTab === "livestreams" ? "active" : ""}`}
              onClick={() => handleTabChange("livestreams")}
            >
              Live Streams
            </button>
            <button 
              className={`tab-button ${activeTab === "shop" ? "active" : ""}`}
              onClick={() => handleTabChange("shop")}
            >
              Shop
            </button>
          </div>
          
          <div className="browse-controls">
            <CategoryPills
              categories={browseContent.categories}
              selectedCategory={selectedCategory}
              onCategoryChange={handleCategoryChange}
            />
            
            <div className="filter-controls">
              <button 
                className="filter-toggle-button"
                onClick={() => setShowFilters(!showFilters)}
              >
                Filters {showFilters ? "▲" : "▼"}
              </button>
              
              <div className={`filter-panel ${showFilters ? "show" : ""}`}>
                <div className="filter-group">
                  <label>Sort by:</label>
                  <select 
                    value={sortBy} 
                    onChange={(e) => handleFilterChange("sortBy", e.target.value)}
                  >
                    <option value="relevance">Relevance</option>
                    <option value="date">Upload date</option>
                    <option value="viewCount">View count</option>
                    <option value="rating">Rating</option>
                  </select>
                </div>
                
                <div className="filter-group">
                  <label>Duration:</label>
                  <select 
                    value={durationFilter} 
                    onChange={(e) => handleFilterChange("duration", e.target.value)}
                  >
                    <option value="any">Any duration</option>
                    <option value="short">Under 4 minutes</option>
                    <option value="medium">4-20 minutes</option>
                    <option value="long">Over 20 minutes</option>
                  </select>
                </div>
                
                <div className="filter-group">
                  <label>Upload date:</label>
                  <select 
                    value={uploadDateFilter} 
                    onChange={(e) => handleFilterChange("uploadDate", e.target.value)}
                  >
                    <option value="any">Any time</option>
                    <option value="today">Today</option>
                    <option value="week">This week</option>
                    <option value="month">This month</option>
                    <option value="year">This year</option>
                  </select>
                </div>
                
                {activeTab === "shop" && (
                  <div className="filter-group">
                    <label>Price range:</label>
                    <div className="price-range-inputs">
                      <input 
                        type="number" 
                        min="0" 
                        max="100" 
                        value={priceRange.min} 
                        onChange={(e) => handleFilterChange("priceRange", { ...priceRange, min: e.target.value })}
                      />
                      <span>-</span>
                      <input 
                        type="number" 
                        min="0" 
                        max="100" 
                        value={priceRange.max} 
                        onChange={(e) => handleFilterChange("priceRange", { ...priceRange, max: e.target.value })}
                      />
                    </div>
                  </div>
                )}
                
                <div className="filter-group">
                  <label>Features:</label>
                  <div className="checkbox-group">
                    <label>
                      <input 
                        type="checkbox" 
                        checked={selectedFeatures.includes("4K")}
                        onChange={(e) => {
                          if (e.target.checked) {
                            handleFilterChange("features", [...selectedFeatures, "4K"]);
                          } else {
                            handleFilterChange("features", selectedFeatures.filter(f => f !== "4K"));
                          }
                        }}
                      />
                      4K
                    </label>
                    <label>
                      <input 
                        type="checkbox" 
                        checked={selectedFeatures.includes("HDR")}
                        onChange={(e) => {
                          if (e.target.checked) {
                            handleFilterChange("features", [...selectedFeatures, "HDR"]);
                          } else {
                            handleFilterChange("features", selectedFeatures.filter(f => f !== "HDR"));
                          }
                        }}
                      />
                      HDR
                    </label>
                    <label>
                      <input 
                        type="checkbox" 
                        checked={selectedFeatures.includes("CC")}
                        onChange={(e) => {
                          if (e.target.checked) {
                            handleFilterChange("features", [...selectedFeatures, "CC"]);
                          } else {
                            handleFilterChange("features", selectedFeatures.filter(f => f !== "CC"));
                          }
                        }}
                      />
                      Closed captions
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="content-container">
            {activeTab === "all" && (
              <>
                {VideosSection}
                {ShortsSection}
                {ProfilesSection}
                {LivestreamsSection}
                {ShopSection}
              </>
            )}
            
            {activeTab === "videos" && VideosSection}
            {activeTab === "shorts" && ShortsSection}
            {activeTab === "profiles" && ProfilesSection}
            {activeTab === "livestreams" && LivestreamsSection}
            {activeTab === "shop" && ShopSection}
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

export default MintZaBrowse;
