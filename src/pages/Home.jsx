import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import VideoModel from "../components/VideoModel"; // Your video card component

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
];

// Header Component
const Header = ({
  searchTerm,
  setSearchTerm,
  onUploadClick,
  onAppsClick,
  onNotificationsClick,
  notificationCount,
}) => {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">MintZa</div>
      </div>
      <div className="header-center">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search"
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
      </div>
      <div className="header-right">
        <button className="icon-btn" onClick={onUploadClick}>
          <i className="fas fa-video"></i>
        </button>
        <button className="icon-btn" onClick={onAppsClick}>
          <i className="fas fa-th"></i>
        </button>
        <button className="icon-btn" onClick={onNotificationsClick}>
          <i className="fas fa-bell"></i>
          {notificationCount > 0 && (
            <span className="notification-badge">{notificationCount}</span>
          )}
        </button>
        <img
          src="https://picsum.photos/seed/user/32/32"
          alt="User"
          className="user-avatar"
        />
      </div>
    </header>
  );
};

// Sidebar Component
const Sidebar = ({
  activePlatform,
  setActivePlatform,
  subscriptions,
  onChannelClick,
}) => {
  const menuItems = [
    { icon: "fas fa-home", label: "Home", platform: "home" },
    { icon: "fas fa-compass", label: "Explore", platform: "explore" },
    { icon: "fas fa-music", label: "Music", platform: "music" },
    { icon: "fas fa-broadcast-tower", label: "Live", platform: "live" },
    { icon: "fas fa-mobile-alt", label: "Shorts", platform: "shorts" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        {menuItems.map((item) => (
          <div
            key={item.platform}
            className={`sidebar-item ${
              activePlatform === item.platform ? "active" : ""
            }`}
            onClick={() => setActivePlatform(item.platform)}
          >
            <i className={item.icon}></i>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <div className="sidebar-divider"></div>
      <div className="sidebar-section">
        <h4>Subscriptions</h4>
        {subscriptions.map((channel) => (
          <div
            key={channel.id}
            className="sidebar-item"
            onClick={() => onChannelClick(channel)}
          >
            <i className="fas fa-circle" style={{ fontSize: "8px" }}></i>
            <span>{channel.name}</span>
          </div>
        ))}
      </div>
    </aside>
  );
};

// Video Grid
const VideoGrid = ({
  videos,
  categories,
  selectedCategory,
  setSelectedCategory,
  onVideoClick,
  onChannelClick,
}) => {
  return (
    <div className="video-grid-container">
      <div className="categories">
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
      <div className="content-grid">
        {videos.map((video) => (
          <VideoModel
            key={video.id}
            video={video}
            onClick={() => onVideoClick(video)}
            onChannelClick={onChannelClick}
          />
        ))}
      </div>
    </div>
  );
};

// Main MintZa Home Page
const MintZaHome = () => {
  const navigate = useNavigate();
  const [videos, setVideos] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activePlatform, setActivePlatform] = useState("home");
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch videos based on category or platform
  useEffect(() => {
  async function fetchVideos() {
    try {
      let endpoint = "/api/videos";
      if (activePlatform === "shorts") endpoint = "/api/videos/shorts";
      if (activePlatform === "live") endpoint = "/api/videos/live";

      const res = await axios.get(endpoint, {
        params: { category: selectedCategory, search: searchTerm },
      });

      const data = res.data;
      setVideos(Array.isArray(data) ? data : data.videos || []);
    } catch (err) {
      console.error(err);
      setVideos([]);
    }
  }

  fetchVideos();
}, [activePlatform, selectedCategory, searchTerm]);
  
  // Fetch subscriptions
  useEffect(() => {
  async function fetchSubscriptions() {
    try {
      const res = await axios.get("/api/subscriptions");
      const data = res.data;

      setSubscriptions(
        Array.isArray(data) ? data : data.subscriptions || []
      );
    } catch (err) {
      console.error(err);
      setSubscriptions([]);
    }
  }

  fetchSubscriptions();
}, []);

  // Fetch notifications
  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await axios.get("/api/notifications/count");
        setNotificationCount(res.data.count);
      } catch (err) {
        console.error(err);
      }
    }
    fetchNotifications();
  }, []);

  const handleVideoClick = (video) => {
    navigate(`/watch/${video.id}`);
  };

  const handleChannelClick = (channel) => {
    navigate(`/channel/${channel.id}`);
  };

  const handleNotificationsClick = () => {
    navigate("/notifications");
  };

  const handleUploadClick = () => {
    navigate("/upload");
  };

  return (
    <div className="mintza-home">
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onUploadClick={handleUploadClick}
        onAppsClick={() => console.log("Apps clicked")}
        onNotificationsClick={handleNotificationsClick}
        notificationCount={notificationCount}
      />

      <div className="main-layout">
        <Sidebar
          activePlatform={activePlatform}
          setActivePlatform={setActivePlatform}
          subscriptions={subscriptions}
          onChannelClick={handleChannelClick}
        />

        <main className="main-content">
          <VideoGrid
            videos={videos}
            categories={categories}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onVideoClick={handleVideoClick}
            onChannelClick={handleChannelClick}
          />
        </main>
      </div>
    </div>
  );
};

export default MintZaHome;
