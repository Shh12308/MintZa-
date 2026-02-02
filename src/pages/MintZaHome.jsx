import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { mockVideos, mockLivestreams, mockSubscriptions } from "../mockData";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import VideoGrid from "../components/VideoGrid";
import MiniPlayer from "../components/MiniPlayer";

const MintZaHome = () => {
  const navigate = useNavigate();

  // Basic state only
  const [videos, setVideos] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activePlatform, setActivePlatform] = useState("home");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error] = useState(null);
  const [viewMode, setViewMode] = useState("grid");
  const [sortBy, setSortBy] = useState("relevance");
  const [durationFilter, setDurationFilter] = useState("any");
  const [uploadDateFilter, setUploadDateFilter] = useState("any");
  const [selectedFeatures, setSelectedFeatures] = useState([]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [miniPlayer, setMiniPlayer] = useState(null);
  const [isMiniPlayerPlaying, setIsMiniPlayerPlaying] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Load mock data
  useEffect(() => {
    setVideos(mockVideos);
    setLivestreams(mockLivestreams);
    setSubscriptions(mockSubscriptions);
    setLoading(false);
  }, []);

  const handleVideoClick = (video) => {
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
    setIsMiniPlayerPlaying(false);
  };

  const handleMiniPlayerExpand = () => {
    if (miniPlayer) {
      navigate(`/watch/${miniPlayer.id}`);
      setMiniPlayer(null);
    }
  };

  const handleMiniPlayerPlayPause = () => {
    setIsMiniPlayerPlaying(!isMiniPlayerPlaying);
  };

  return (
    <div className={`mintza-home ${isDarkMode ? "dark-mode" : ""}`}>
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onUploadClick={() => navigate("/upload")}
        onAppsClick={() => {}}
        onNotificationsClick={() => navigate("/notifications")}
        notificationCount={0}
        onThemeToggle={() => setIsDarkMode(!isDarkMode)}
        isDarkMode={isDarkMode}
        onSettingsClick={() => navigate("/settings")}
        user={null}
        onSignOut={() => navigate("/signin")}
      />

      <div className="main-layout">
        <Sidebar
          activePlatform={activePlatform}
          setActivePlatform={setActivePlatform}
          subscriptions={subscriptions}
          onChannelClick={handleChannelClick}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() =>
            setIsSidebarCollapsed(!isSidebarCollapsed)
          }
          user={null}
        />

        <main className="main-content">
          <VideoGrid
            videos={videos}
            categories={[
              "All",
              "Gaming",
              "Music",
              "Live",
              "Sports",
              "News",
            ]}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onVideoClick={handleVideoClick}
            onChannelClick={handleChannelClick}
            loading={loading}
            error={error}
            hasMore={false}
            onLoadMore={() => {}}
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
    </div>
  );
};

export default MintZaHome;
