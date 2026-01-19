import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { debounce, throttle } from "lodash";
import VideoModel from "../components/VideoModel";
import { useIntersectionObserver } from "../hooks/useIntersectionObserver";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useTheme } from "../hooks/useTheme";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
// Remove these unused imports:
// import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
// import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
// import { useAnalytics } from "../hooks/useAnalytics";
// import { useAuth } from "../hooks/useAuth";
// import { useNotifications } from "../hooks/useNotifications";
// import { useSearchHistory } from "../hooks/useSearchHistory";
// import { useWatchHistory } from "../hooks/useWatchHistory";
// import { useWatchLater } from "../hooks/useWatchLater";
// import { useLikes } from "../hooks/useLikes";
// import { useSubscriptions } from "../hooks/useSubscriptions";
// import { useTrending } from "../hooks/useTrending";
// import { useRecommendations } from "../hooks/useRecommendations";

// Then remove all the lines that use these hooks, or implement them if needed
const categories = [
  "All",
  "Gaming",
  "Music",
  "Live",
  "Sports",
  "News",
  "Learning",
  "Podcasts",
  "Comedy",
  "Technology",
  "Entertainment",
  "Science & Technology",
  "Fashion & Beauty",
  "Education",
  "Food",
  "Travel",
  "Fitness",
  "DIY",
  "Animals",
  "Animation"
];

const sortOptions = [
  { value: "relevance", label: "Relevance" },
  { value: "uploadDate", label: "Upload date" },
  { value: "viewCount", label: "View count" },
  { value: "rating", label: "Rating" }
];

const durationFilters = [
  { value: "any", label: "Any duration" },
  { value: "short", label: "Under 4 minutes" },
  { value: "medium", label: "4-20 minutes" },
  { value: "long", label: "Over 20 minutes" }
];

const features = [
  { value: "live", label: "Live" },
  { value: "4k", label: "4K" },
  { value: "hdr", label: "HDR" },
  { value: "subtitles", label: "Subtitles/CC" },
  { value: "creativeCommons", label: "Creative Commons" },
  { value: "360", label: "360°" },
  { value: "vr180", label: "VR180" },
  { value: "purchased", label: "Purchased" }
];

// Advanced Header Component with Search Suggestions
const Header = ({
  searchTerm,
  setSearchTerm,
  onUploadClick,
  onAppsClick,
  onNotificationsClick,
  notificationCount,
  onThemeToggle,
  isDarkMode,
  onSettingsClick,
  user,
  onSignOut
}) => {
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchHistory, { addToHistory, clearHistory }] = useSearchHistory();
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef(null);
  const { trackEvent } = useAnalytics();

  // Fetch search suggestions with debouncing
  const fetchSearchSuggestions = useCallback(
    debounce(async (query) => {
      if (query.trim() === "") {
        setSearchSuggestions([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await axios.get(`/api/search/suggestions?q=${encodeURIComponent(query)}`);
        setSearchSuggestions(response.data.suggestions || []);
      } catch (error) {
        console.error("Error fetching search suggestions:", error);
        setSearchSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 300),
    []
  );

  // Handle search input change
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    fetchSearchSuggestions(value);
    setShowSuggestions(true);
  };

  // Handle search submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      addToHistory(searchTerm);
      trackEvent("search", { query: searchTerm });
      setShowSuggestions(false);
      // Navigate to search results
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    setSearchTerm(suggestion);
    addToHistory(suggestion);
    setShowSuggestions(false);
    trackEvent("search_suggestion_click", { suggestion });
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="header">
      <div className="header-left">
        <button className="menu-btn">
          <i className="fas fa-bars"></i>
        </button>
        <div className="logo" onClick={() => window.location.reload()}>
          <span className="logo-text">Mint</span>
          <span className="logo-accent">Za</span>
        </div>
      </div>
      
      <div className="header-center" ref={searchInputRef}>
        <form className="search-container" onSubmit={handleSearchSubmit}>
          <div className="search-input-wrapper">
            <input
              type="text"
              placeholder="Search"
              className="search-input"
              value={searchTerm}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              ref={searchInputRef}
            />
            {isSearching && (
              <div className="search-loading">
                <i className="fas fa-spinner fa-spin"></i>
              </div>
            )}
          </div>
          <button type="submit" className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </form>
        
        {showSuggestions && (
          <div className="search-suggestions">
            {searchHistory.length > 0 && (
              <div className="suggestion-section">
                <div className="suggestion-header">
                  <span>Recent searches</span>
                  <button className="clear-history-btn" onClick={clearHistory}>
                    Clear
                  </button>
                </div>
                {searchHistory.slice(0, 5).map((term, index) => (
                  <div
                    key={index}
                    className="suggestion-item recent"
                    onClick={() => handleSuggestionClick(term)}
                  >
                    <i className="fas fa-history"></i>
                    <span>{term}</span>
                  </div>
                ))}
              </div>
            )}
            
            {searchSuggestions.length > 0 && (
              <div className="suggestion-section">
                <div className="suggestion-header">Suggestions</div>
                {searchSuggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="suggestion-item"
                    onClick={() => handleSuggestionClick(suggestion)}
                  >
                    <i className="fas fa-search"></i>
                    <span>{suggestion}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="header-right">
        <button className="icon-btn" onClick={onThemeToggle} title="Toggle theme">
          <i className={`fas fa-${isDarkMode ? "sun" : "moon"}`}></i>
        </button>
        
        <button className="icon-btn" onClick={onAppsClick} title="Apps">
          <i className="fas fa-th"></i>
        </button>
        
        <button className="icon-btn" onClick={onSettingsClick} title="Settings">
          <i className="fas fa-cog"></i>
        </button>
        
        <button className="icon-btn" onClick={onNotificationsClick} title="Notifications">
          <i className="fas fa-bell"></i>
          {notificationCount > 0 && (
            <span className="notification-badge">{notificationCount > 99 ? "99+" : notificationCount}</span>
          )}
        </button>
        
        <div className="user-menu">
          <img
            src={user?.avatar || "https://picsum.photos/seed/user/32/32"}
            alt="User"
            className="user-avatar"
          />
          <div className="user-dropdown">
            <div className="user-info">
              <img
                src={user?.avatar || "https://picsum.photos/seed/user/64/64"}
                alt="User"
                className="dropdown-avatar"
              />
              <div className="user-details">
                <div className="user-name">{user?.name || "User"}</div>
                <div className="user-email">{user?.email || "user@example.com"}</div>
                <div className="user-channel">
                  <i className="fas fa-check-circle verified"></i>
                  {user?.channelName || "Your Channel"}
                </div>
              </div>
            </div>
            <div className="dropdown-divider"></div>
            <button className="dropdown-item">
              <i className="fas fa-user-circle"></i>
              <span>Your channel</span>
            </button>
            <button className="dropdown-item">
              <i className="fas fa-purchase-circle"></i>
              <span>Purchases and memberships</span>
            </button>
            <button className="dropdown-item">
              <i className="fas fa-clock"></i>
              <span>Watch time</span>
            </button>
            <button className="dropdown-item">
              <i className="fas fa-cog"></i>
              <span>Settings</span>
            </button>
            <div className="dropdown-divider"></div>
            <button className="dropdown-item">
              <i className="fas fa-question-circle"></i>
              <span>Help</span>
            </button>
            <button className="dropdown-item">
              <i className="fas fa-comment"></i>
              <span>Send feedback</span>
            </button>
            <div className="dropdown-divider"></div>
            <button className="dropdown-item sign-out" onClick={onSignOut}>
              <i className="fas fa-sign-out-alt"></i>
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

// Advanced Sidebar with Collapsible Sections
const Sidebar = ({
  activePlatform,
  setActivePlatform,
  subscriptions,
  onChannelClick,
  isCollapsed,
  onToggleCollapse,
  user
}) => {
  const [expandedSections, setExpandedSections] = useState({
    main: true,
    subscriptions: true,
    more: false
  });

  const menuItems = [
    { icon: "fas fa-home", label: "Home", platform: "home", badge: null },
    { icon: "fas fa-compass", label: "Explore", platform: "explore", badge: null },
    { icon: "fas fa-play-circle", label: "Shorts", platform: "shorts", badge: null },
    { icon: "fas fa-broadcast-tower", label: "Live", platform: "live", badge: null },
    { icon: "fas fa-photo-video", label: "Movies & Shows", platform: "movies", badge: "NEW" },
  ];

  const libraryItems = [
    { icon: "fas fa-history", label: "History", platform: "history" },
    { icon: "fas fa-clock", label: "Watch later", platform: "watchlater" },
    { icon: "fas fa-thumbs-up", label: "Liked videos", platform: "liked" },
    { icon: "fas fa-music", label: "Your music", platform: "music" },
    { icon: "fas fa-download", label: "Downloads", platform: "downloads" },
  ];

  const exploreItems = [
    { icon: "fas fa-fire", label: "Trending", platform: "trending" },
    { icon: "fas fa-music", label: "Music", platform: "music" },
    { icon: "fas fa-gamepad", label: "Gaming", platform: "gaming" },
    { icon: "fas fa-newspaper", label: "News", platform: "news" },
    { icon: "fas fa-trophy", label: "Sports", platform: "sports" },
    { icon: "fas fa-graduation-cap", label: "Learning", platform: "learning" },
    { icon: "fas fa-tv", label: "Live", platform: "live" },
    { icon: "fas fa-video", label: "Videos", platform: "videos" },
    { icon: "fas fa-podcast", label: "Podcasts", platform: "podcasts" },
  ];

  const moreFromMintZa = [
    { icon: "fas fa-paint-brush", label: "MintZa Premium", platform: "premium" },
    { icon: "fas fa-film", label: "Movies & Shows", platform: "movies" },
    { icon: "fas fa-gamepad", label: "Gaming", platform: "gaming" },
    { icon: "fas fa-tv", label: "Live", platform: "live" },
  ];

  const settingsItems = [
    { icon: "fas fa-cog", label: "Settings", platform: "settings" },
    { icon: "fas fa-flag", label: "Report history", platform: "reports" },
    { icon: "fas fa-question-circle", label: "Help", platform: "help" },
    { icon: "fas fa-comment", label: "Send feedback", platform: "feedback" },
  ];

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <aside className={`sidebar ${isCollapsed ? "collapsed" : ""}`}>
      <div className="sidebar-content">
        <button className="sidebar-toggle" onClick={onToggleCollapse}>
          <i className={`fas fa-chevron-${isCollapsed ? "right" : "left"}`}></i>
        </button>
        
        <div className="sidebar-section">
          {menuItems.map((item) => (
            <div
              key={item.platform}
              className={`sidebar-item ${activePlatform === item.platform ? "active" : ""}`}
              onClick={() => setActivePlatform(item.platform)}
              title={isCollapsed ? item.label : ""}
            >
              <i className={item.icon}></i>
              {!isCollapsed && <span>{item.label}</span>}
              {item.badge && !isCollapsed && (
                <span className="sidebar-badge">{item.badge}</span>
              )}
            </div>
          ))}
        </div>

        {!isCollapsed && (
          <>
            <div className="sidebar-divider"></div>
            
            <div className="sidebar-section">
              <div 
                className="sidebar-section-header"
                onClick={() => toggleSection("library")}
              >
                <span>Library</span>
                <i className={`fas fa-chevron-${expandedSections.library ? "up" : "down"}`}></i>
              </div>
              {expandedSections.library && (
                <>
                  {libraryItems.map((item) => (
                    <div
                      key={item.platform}
                      className={`sidebar-item ${activePlatform === item.platform ? "active" : ""}`}
                      onClick={() => setActivePlatform(item.platform)}
                    >
                      <i className={item.icon}></i>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="sidebar-divider"></div>
            
            <div className="sidebar-section">
              <div 
                className="sidebar-section-header"
                onClick={() => toggleSection("subscriptions")}
              >
                <span>Subscriptions</span>
                <i className={`fas fa-chevron-${expandedSections.subscriptions ? "up" : "down"}`}></i>
              </div>
              {expandedSections.subscriptions && (
                <>
                  {subscriptions.slice(0, isCollapsed ? 0 : 5).map((channel) => (
                    <div
                      key={channel.id}
                      className="sidebar-item"
                      onClick={() => onChannelClick(channel)}
                    >
                      <img 
                        src={channel.avatar || `https://picsum.photos/seed/${channel.id}/24/24`} 
                        alt={channel.name} 
                        className="channel-avatar" 
                      />
                      <span>{channel.name}</span>
                      {channel.isLive && (
                        <span className="live-indicator">LIVE</span>
                      )}
                    </div>
                  ))}
                  {subscriptions.length > 5 && (
                    <div className="sidebar-item show-more">
                      <i className="fas fa-arrow-down"></i>
                      <span>Show {subscriptions.length - 5} more</span>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="sidebar-divider"></div>
            
            <div className="sidebar-section">
              <div 
                className="sidebar-section-header"
                onClick={() => toggleSection("explore")}
              >
                <span>Explore</span>
                <i className={`fas fa-chevron-${expandedSections.explore ? "up" : "down"}`}></i>
              </div>
              {expandedSections.explore && (
                <>
                  {exploreItems.map((item) => (
                    <div
                      key={item.platform}
                      className={`sidebar-item ${activePlatform === item.platform ? "active" : ""}`}
                      onClick={() => setActivePlatform(item.platform)}
                    >
                      <i className={item.icon}></i>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="sidebar-divider"></div>
            
            <div className="sidebar-section">
              <div 
                className="sidebar-section-header"
                onClick={() => toggleSection("more")}
              >
                <span>More from MintZa</span>
                <i className={`fas fa-chevron-${expandedSections.more ? "up" : "down"}`}></i>
              </div>
              {expandedSections.more && (
                <>
                  {moreFromMintZa.map((item) => (
                    <div
                      key={item.platform}
                      className={`sidebar-item ${activePlatform === item.platform ? "active" : ""}`}
                      onClick={() => setActivePlatform(item.platform)}
                    >
                      <i className={item.icon}></i>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="sidebar-divider"></div>
            
            <div className="sidebar-section">
              {settingsItems.map((item) => (
                <div
                  key={item.platform}
                  className={`sidebar-item ${activePlatform === item.platform ? "active" : ""}`}
                  onClick={() => setActivePlatform(item.platform)}
                >
                  <i className={item.icon}></i>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <div className="sidebar-footer">
              <div className="sidebar-links">
                <a href="/about">About</a>
                <a href="/press">Press</a>
                <a href="/copyright">Copyright</a>
                <a href="/contact">Contact us</a>
                <a href="/creators">Creators</a>
                <a href="/advertise">Advertise</a>
                <a href="/developers">Developers</a>
              </div>
              <div className="sidebar-links">
                <a href="/terms">Terms</a>
                <a href="/privacy">Privacy</a>
                <a href="/policy">Policy & Safety</a>
                <a href="/test">Test new features</a>
              </div>
              <div className="copyright">© 2023 MintZa LLC</div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};

// Advanced Video Grid with Infinite Scroll and Filters
const VideoGrid = ({
  videos,
  categories,
  selectedCategory,
  setSelectedCategory,
  onVideoClick,
  onChannelClick,
  loading,
  error,
  hasMore,
  onLoadMore,
  viewMode,
  setViewMode,
  sortBy,
  setSortBy,
  durationFilter,
  setDurationFilter,
  selectedFeatures,
  setSelectedFeatures,
  uploadDateFilter,
  setUploadDateFilter
}) => {
  const [showFilters, setShowFilters] = useState(false);
  const [filterCount, setFilterCount] = useState(0);
  const gridRef = useRef(null);
  const { trackEvent } = useAnalytics();

  // Calculate active filter count
  useEffect(() => {
    let count = 0;
    if (sortBy !== "relevance") count++;
    if (durationFilter !== "any") count++;
    if (uploadDateFilter !== "any") count++;
    if (selectedFeatures.length > 0) count++;
    setFilterCount(count);
  }, [sortBy, durationFilter, uploadDateFilter, selectedFeatures]);

  // Use intersection observer for infinite scroll
  const [isIntersecting, ref] = useIntersectionObserver({
    threshold: 0.1,
    rootMargin: "100px"
  });

  // Load more videos when bottom of grid is visible
  useEffect(() => {
    if (isIntersecting && hasMore && !loading) {
      onLoadMore();
      trackEvent("load_more_videos");
    }
  }, [isIntersecting, hasMore, loading, onLoadMore, trackEvent]);

  // Handle feature filter toggle
  const toggleFeature = (feature) => {
    setSelectedFeatures(prev => 
      prev.includes(feature) 
        ? prev.filter(f => f !== feature)
        : [...prev, feature]
    );
  };

  // Clear all filters
  const clearFilters = () => {
    setSortBy("relevance");
    setDurationFilter("any");
    setUploadDateFilter("any");
    setSelectedFeatures([]);
    setSelectedCategory("All");
  };

  return (
    <div className="video-grid-container">
      <div className="video-grid-header">
        <div className="categories-container">
          <div className="categories-scroll">
            {categories.map((cat) => (
              <div
                key={cat}
                className={`category-chip ${
                  selectedCategory === cat ? "active" : ""
                }`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </div>
            ))}
          </div>
        </div>
        
        <div className="grid-controls">
          <button 
            className={`filter-btn ${filterCount > 0 ? "active" : ""}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <i className="fas fa-filter"></i>
            <span>Filters</span>
            {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
          </button>
          
          <div className="view-mode-toggle">
            <button 
              className={`view-mode-btn ${viewMode === "grid" ? "active" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Grid view"
            >
              <i className="fas fa-th"></i>
            </button>
            <button 
              className={`view-mode-btn ${viewMode === "list" ? "active" : ""}`}
              onClick={() => setViewMode("list")}
              title="List view"
            >
              <i className="fas fa-list"></i>
            </button>
          </div>
        </div>
      </div>
      
      {showFilters && (
        <div className="filters-panel">
          <div className="filter-section">
            <h3>Sort by</h3>
            <div className="filter-options">
              {sortOptions.map(option => (
                <label key={option.value} className="filter-option">
                  <input
                    type="radio"
                    name="sortBy"
                    value={option.value}
                    checked={sortBy === option.value}
                    onChange={() => setSortBy(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="filter-section">
            <h3>Upload date</h3>
            <div className="filter-options">
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="any"
                  checked={uploadDateFilter === "any"}
                  onChange={() => setUploadDateFilter("any")}
                />
                <span>Any date</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="hour"
                  checked={uploadDateFilter === "hour"}
                  onChange={() => setUploadDateFilter("hour")}
                />
                <span>Last hour</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="today"
                  checked={uploadDateFilter === "today"}
                  onChange={() => setUploadDateFilter("today")}
                />
                <span>Today</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="week"
                  checked={uploadDateFilter === "week"}
                  onChange={() => setUploadDateFilter("week")}
                />
                <span>This week</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="month"
                  checked={uploadDateFilter === "month"}
                  onChange={() => setUploadDateFilter("month")}
                />
                <span>This month</span>
              </label>
              <label className="filter-option">
                <input
                  type="radio"
                  name="uploadDate"
                  value="year"
                  checked={uploadDateFilter === "year"}
                  onChange={() => setUploadDateFilter("year")}
                />
                <span>This year</span>
              </label>
            </div>
          </div>
          
          <div className="filter-section">
            <h3>Duration</h3>
            <div className="filter-options">
              {durationFilters.map(filter => (
                <label key={filter.value} className="filter-option">
                  <input
                    type="radio"
                    name="duration"
                    value={filter.value}
                    checked={durationFilter === filter.value}
                    onChange={() => setDurationFilter(filter.value)}
                  />
                  <span>{filter.label}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="filter-section">
            <h3>Features</h3>
            <div className="filter-options">
              {features.map(feature => (
                <label key={feature.value} className="filter-option">
                  <input
                    type="checkbox"
                    value={feature.value}
                    checked={selectedFeatures.includes(feature.value)}
                    onChange={() => toggleFeature(feature.value)}
                  />
                  <span>{feature.label}</span>
                </label>
              ))}
            </div>
          </div>
          
          <div className="filter-actions">
            <button className="btn-secondary" onClick={clearFilters}>
              Clear all filters
            </button>
          </div>
        </div>
      )}
      
      <div className={`content-grid ${viewMode}`} ref={gridRef}>
        {error && (
          <div className="error-message">
            <i className="fas fa-exclamation-triangle"></i>
            <p>Failed to load videos. Please try again.</p>
            <button className="btn-primary" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        )}
        
        {videos.length === 0 && !loading && !error && (
          <div className="empty-state">
            <i className="fas fa-film"></i>
            <p>No videos found</p>
            <p>Try adjusting your filters or search terms</p>
          </div>
        )}
        
        {videos.map((video) => (
          <VideoModel
            key={video.id}
            video={video}
            onClick={() => onVideoClick(video)}
            onChannelClick={onChannelClick}
            viewMode={viewMode}
          />
        ))}
        
        {loading && (
          <div className="loading-spinner">
            <i className="fas fa-spinner fa-spin"></i>
          </div>
        )}
      </div>
      
      {/* Element for intersection observer */}
      <div ref={ref} className="load-more-trigger"></div>
    </div>
  );
};

// Advanced Mini Player Component
const MiniPlayer = ({ video, onClose, onExpand, isPlaying, onPlayPause }) => {
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const miniPlayerRef = useRef(null);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - position.x,
      y: e.clientY - position.y
    });
  };

  const handleMouseMove = useCallback(
    throttle((e) => {
      if (isDragging) {
        setPosition({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y
        });
      }
    }, 16),
    [isDragging, dragStart]
  );

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove]);

  return (
    <div
      ref={miniPlayerRef}
      className="mini-player"
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
    >
      <div className="mini-player-header" onMouseDown={handleMouseDown}>
        <div className="mini-player-title">{video?.title || "Video"}</div>
        <div className="mini-player-controls">
          <button className="mini-player-btn" onClick={onPlayPause}>
            <i className={`fas fa-${isPlaying ? "pause" : "play"}`}></i>
          </button>
          <button className="mini-player-btn" onClick={onExpand}>
            <i className="fas fa-expand"></i>
          </button>
          <button className="mini-player-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>
      <div className="mini-player-content">
        {video?.thumbnailUrl && (
          <img src={video.thumbnailUrl} alt={video.title} />
        )}
      </div>
    </div>
  );
};

// Main MintZa Home Page Component
const MintZaHome = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const { notifications, markAsRead, notificationCount } = useNotifications();
  const { trackEvent } = useAnalytics();
  
  // State management
  const [videos, setVideos] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activePlatform, setActivePlatform] = useState("home");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useLocalStorage("viewMode", "grid");
  const [sortBy, setSortBy] = useState("relevance");
  const [durationFilter, setDurationFilter] = useState("any");
  const [uploadDateFilter, setUploadDateFilter] = useState("any");
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useLocalStorage("sidebarCollapsed", false);
  const [miniPlayer, setMiniPlayer] = useState(null);
  const [isMiniPlayerPlaying, setIsMiniPlayerPlaying] = useState(false);
  
  // Custom hooks
  const { watchHistory, addToWatchHistory } = useWatchHistory();
  const { watchLater, addToWatchLater, removeFromWatchLater } = useWatchLater();
  const { likedVideos, likeVideo, unlikeVideo } = useLikes();
  const { trending } = useTrending();
  const { recommendations } = useRecommendations();

  // Keyboard shortcuts
  useKeyboardShortcuts({
    "k": () => {
      if (miniPlayer) {
        setIsMiniPlayerPlaying(!isMiniPlayerPlaying);
      }
    },
    "Escape": () => {
      if (miniPlayer) {
        setMiniPlayer(null);
      }
    },
    "/": (e) => {
      e.preventDefault();
      document.querySelector(".search-input")?.focus();
    }
  });

  // Fetch videos based on filters and platform
  const fetchVideos = useCallback(async (reset = false) => {
    if (reset) {
      setLoading(true);
      setError(null);
      setPage(1);
      setVideos([]);
    } else {
      setLoading(true);
    }

    try {
      let endpoint = "/api/videos";
      if (activePlatform === "shorts") endpoint = "/api/videos/shorts";
      if (activePlatform === "live") endpoint = "/api/videos/live";
      if (activePlatform === "trending") endpoint = "/api/videos/trending";
      if (activePlatform === "recommended") endpoint = "/api/videos/recommended";

      const params = {
        page: reset ? 1 : page,
        category: selectedCategory,
        search: searchTerm,
        sortBy,
        duration: durationFilter,
        uploadDate: uploadDateFilter,
        features: selectedFeatures.join(",")
      };

      const response = await axios.get(endpoint, { params });
      const newVideos = response.data.videos || [];
      
      if (reset) {
        setVideos(newVideos);
      } else {
        setVideos(prev => [...prev, ...newVideos]);
      }
      
      setHasMore(newVideos.length > 0);
      setPage(prev => prev + 1);
      trackEvent("videos_loaded", { 
        count: newVideos.length, 
        platform: activePlatform,
        category: selectedCategory 
      });
    } catch (err) {
      console.error("Error fetching videos:", err);
      setError(err);
      trackEvent("videos_load_error", { error: err.message });
    } finally {
      setLoading(false);
    }
  }, [activePlatform, selectedCategory, searchTerm, sortBy, durationFilter, uploadDateFilter, selectedFeatures, page, trackEvent]);

  // Initial data fetch
  useEffect(() => {
    fetchVideos(true);
  }, [activePlatform, selectedCategory, sortBy, durationFilter, uploadDateFilter, selectedFeatures]);

  // Fetch subscriptions
  useEffect(() => {
    async function fetchSubscriptions() {
      try {
        const res = await axios.get("/api/subscriptions");
        setSubscriptions(Array.isArray(res.data) ? res.data : res.data.subscriptions || []);
      } catch (err) {
        console.error("Error fetching subscriptions:", err);
        setSubscriptions([]);
      }
    }

    fetchSubscriptions();
  }, []);

  // Handle video click
  const handleVideoClick = (video) => {
    addToWatchHistory(video);
    trackEvent("video_click", { videoId: video.id, videoTitle: video.title });
    
    // If mini player is already open, replace the video
    if (miniPlayer) {
      setMiniPlayer(video);
    } else {
      navigate(`/watch/${video.id}`);
    }
  };

  // Handle channel click
  const handleChannelClick = (channel) => {
    trackEvent("channel_click", { channelId: channel.id, channelName: channel.name });
    navigate(`/channel/${channel.id}`);
  };

  // Handle notifications click
  const handleNotificationsClick = () => {
    markAsRead();
    navigate("/notifications");
  };

  // Handle upload click
  const handleUploadClick = () => {
    trackEvent("upload_click");
    navigate("/upload");
  };

  // Handle settings click
  const handleSettingsClick = () => {
    navigate("/settings");
  };

  // Handle sign out
  const handleSignOut = () => {
    trackEvent("sign_out");
    signOut();
    navigate("/signin");
  };

  // Handle mini player close
  const handleMiniPlayerClose = () => {
    setMiniPlayer(null);
    setIsMiniPlayerPlaying(false);
  };

  // Handle mini player expand
  const handleMiniPlayerExpand = () => {
    if (miniPlayer) {
      navigate(`/watch/${miniPlayer.id}`);
      setMiniPlayer(null);
    }
  };

  // Handle mini player play/pause
  const handleMiniPlayerPlayPause = () => {
    setIsMiniPlayerPlaying(!isMiniPlayerPlaying);
  };

  // Handle search
  useEffect(() => {
    if (searchTerm.trim() !== "") {
      const timeoutId = setTimeout(() => {
        fetchVideos(true);
      }, 500);
      
      return () => clearTimeout(timeoutId);
    }
  }, [searchTerm]);

  // Handle online status
  useEffect(() => {
    if (!isOnline) {
      // Show offline notification
      console.log("You are currently offline. Some features may not be available.");
    }
  }, [isOnline]);

  return (
    <div className={`mintza-home ${isDarkMode ? "dark-mode" : ""}`}>
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onUploadClick={handleUploadClick}
        onAppsClick={() => console.log("Apps clicked")}
        onNotificationsClick={handleNotificationsClick}
        notificationCount={notificationCount}
        onThemeToggle={toggleTheme}
        isDarkMode={isDarkMode}
        onSettingsClick={handleSettingsClick}
        user={user}
        onSignOut={handleSignOut}
      />

      <div className="main-layout">
        <Sidebar
          activePlatform={activePlatform}
          setActivePlatform={setActivePlatform}
          subscriptions={subscriptions}
          onChannelClick={handleChannelClick}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          user={user}
        />

        <main className="main-content">
          <VideoGrid
            videos={videos}
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onVideoClick={handleVideoClick}
            onChannelClick={handleChannelClick}
            loading={loading}
            error={error}
            hasMore={hasMore}
            onLoadMore={() => fetchVideos(false)}
            viewMode={viewMode}
            setViewMode={setViewMode}
            sortBy={sortBy}
            setSortBy={setSortBy}
            durationFilter={durationFilter}
            setDurationFilter={setDurationFilter}
            selectedFeatures={selectedFeatures}
            setSelectedFeatures={setSelectedFeatures}
            uploadDateFilter={uploadDateFilter}
            setUploadDateFilter={setUploadDateFilter}
          />
        </main>
      </div>
      
      {miniPlayer && (
        <MiniPlayer
          video={miniPlayer}
          onClose={handleMiniPlayerClose}
          onExpand={handleMiniPlayerExpand}
          isPlaying={isMiniPlayerPlaying}
          onPlayPause={handleMiniPlayerPlayPause}
        />
      )}
      
      {!isOnline && (
        <div className="offline-indicator">
          <i className="fas fa-wifi"></i>
          <span>You are offline</span>
        </div>
      )}
    </div>
  );
};

export default MintZaHome;
