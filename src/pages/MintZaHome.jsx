// src/pages/MintZaHome.jsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import from ./home.css";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import VideoGrid from "../components/VideoGrid";
import ShortsGrid from "../components/ShortsGrid";
import VideoModel from "../components/VideoModel";
import SectionHeader from "../components/SectionHeader";
import CategoryPills from "../components/CategoryPills";
import SkeletonLoader from "../components/SkeletonLoader";
import Footer from "../components/Footer";

import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useVideoPlayer } from "../context/VideoPlayerContext";
import { useWatchHistory } from "../context/WatchHistoryContext";
import { usePreferences } from "../context/PreferencesContext";

import useDebounce from "../hooks/useDebounce";
import useInfiniteScroll from "../hooks/useInfiniteScroll";

const MintZaHome = () => {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { miniPlayer, setMiniPlayer, isMiniPlayerPlaying, toggleMiniPlayerPlay } = useVideoPlayer();
  const { addToWatchHistory } = useWatchHistory();
  const { preferences, updatePreferences } = usePreferences();

  const [activeTab, setActiveTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, 500);

  const [browseContent, setBrowseContent] = useState({
    videos: [],
    shorts: [],
    profiles: [],
    livestreams: [],
    categories: [],
  });

  const [loading, setLoading] = useState({
    videos: true,
    shorts: true,
    profiles: true,
    livestreams: true,
  });

  const [page, setPage] = useState({
    videos: 1,
    shorts: 1,
    profiles: 1,
    livestreams: 1,
  });

  const [hasMore, setHasMore] = useState({
    videos: true,
    shorts: true,
    profiles: true,
    livestreams: true,
  });

  const videosRef = useRef(null);
  const shortsRef = useRef(null);
  const profilesRef = useRef(null);
  const livestreamsRef = useRef(null);

  // ======================
  // Fetch functions
  // ======================
  const fetchVideos = useCallback(async (pageNum = 1, reset = false) => {
    if (!isAuthenticated) return;
    setLoading(prev => ({ ...prev, videos: true }));
    try {
      const res = await axios.get(`/api/videos?page=${pageNum}&limit=20&search=${debouncedSearchTerm}`);
      const newVideos = res.data.videos.sort((a, b) =>
        b.likes + b.views + b.followersScore + b.interestScore -
        (a.likes + a.views + a.followersScore + a.interestScore)
      );
      if (reset) setBrowseContent(prev => ({ ...prev, videos: newVideos }));
      else setBrowseContent(prev => ({ ...prev, videos: [...prev.videos, ...newVideos] }));
      setHasMore(prev => ({ ...prev, videos: newVideos.length === 20 }));
      setPage(prev => ({ ...prev, videos: pageNum }));
    } catch (err) {
      console.error("Error fetching videos:", err);
    } finally {
      setLoading(prev => ({ ...prev, videos: false }));
    }
  }, [debouncedSearchTerm, isAuthenticated]);

  const fetchShorts = useCallback(async (pageNum = 1, reset = false) => {
    if (!isAuthenticated) return;
    setLoading(prev => ({ ...prev, shorts: true }));
    try {
      const res = await axios.get(`/api/shorts?page=${pageNum}&limit=20&search=${debouncedSearchTerm}`);
      const newShorts = res.data.shorts;
      if (reset) setBrowseContent(prev => ({ ...prev, shorts: newShorts }));
      else setBrowseContent(prev => ({ ...prev, shorts: [...prev.shorts, ...newShorts] }));
      setHasMore(prev => ({ ...prev, shorts: newShorts.length === 20 }));
      setPage(prev => ({ ...prev, shorts: pageNum }));
    } catch (err) {
      console.error("Error fetching shorts:", err);
    } finally {
      setLoading(prev => ({ ...prev, shorts: false }));
    }
  }, [debouncedSearchTerm, isAuthenticated]);

  const fetchProfiles = useCallback(async (pageNum = 1, reset = false) => {
    if (!isAuthenticated) return;
    setLoading(prev => ({ ...prev, profiles: true }));
    try {
      const res = await axios.get(`/api/users?page=${pageNum}&limit=20&search=${debouncedSearchTerm}&is_kid=false`);
      const newProfiles = res.data.users;
      if (reset) setBrowseContent(prev => ({ ...prev, profiles: newProfiles }));
      else setBrowseContent(prev => ({ ...prev, profiles: [...prev.profiles, ...newProfiles] }));
      setHasMore(prev => ({ ...prev, profiles: newProfiles.length === 20 }));
      setPage(prev => ({ ...prev, profiles: pageNum }));
    } catch (err) {
      console.error("Error fetching profiles:", err);
    } finally {
      setLoading(prev => ({ ...prev, profiles: false }));
    }
  }, [debouncedSearchTerm, isAuthenticated]);

  const fetchLivestreams = useCallback(async (pageNum = 1, reset = false) => {
    if (!isAuthenticated) return;
    setLoading(prev => ({ ...prev, livestreams: true }));
    try {
      const res = await axios.get(`/api/livestreams?page=${pageNum}&limit=20&search=${debouncedSearchTerm}`);
      const newStreams = res.data.streams;
      if (reset) setBrowseContent(prev => ({ ...prev, livestreams: newStreams }));
      else setBrowseContent(prev => ({ ...prev, livestreams: [...prev.livestreams, ...newStreams] }));
      setHasMore(prev => ({ ...prev, livestreams: newStreams.length === 20 }));
      setPage(prev => ({ ...prev, livestreams: pageNum }));
    } catch (err) {
      console.error("Error fetching livestreams:", err);
    } finally {
      setLoading(prev => ({ ...prev, livestreams: false }));
    }
  }, [debouncedSearchTerm, isAuthenticated]);

  // ======================
  // Initial fetch + search
  // ======================
  useEffect(() => {
    if (!isAuthenticated) navigate("/signin");
    fetchVideos(1, true);
    fetchShorts(1, true);
    fetchProfiles(1, true);
    fetchLivestreams(1, true);
  }, [fetchVideos, fetchShorts, fetchProfiles, fetchLivestreams, isAuthenticated, navigate]);

  useEffect(() => {
    if (debouncedSearchTerm) {
      fetchProfiles(1, true);
      fetchVideos(1, true);
      fetchShorts(1, true);
      fetchLivestreams(1, true);
    }
  }, [debouncedSearchTerm, fetchProfiles, fetchVideos, fetchShorts, fetchLivestreams]);

  // ======================
  // Infinite scroll
  // ======================
  useInfiniteScroll({ ref: videosRef, hasMore: hasMore.videos, isLoading: loading.videos, onLoadMore: () => fetchVideos(page.videos + 1) });
  useInfiniteScroll({ ref: shortsRef, hasMore: hasMore.shorts, isLoading: loading.shorts, onLoadMore: () => fetchShorts(page.shorts + 1) });
  useInfiniteScroll({ ref: profilesRef, hasMore: hasMore.profiles, isLoading: loading.profiles, onLoadMore: () => fetchProfiles(page.profiles + 1) });
  useInfiniteScroll({ ref: livestreamsRef, hasMore: hasMore.livestreams, isLoading: loading.livestreams, onLoadMore: () => fetchLivestreams(page.livestreams + 1) });

  // ======================
  // Event handlers
  // ======================
  const handleVideoClick = video => {
    addToWatchHistory(video);
    navigate(`/video/${video.id}`); // opens VideoModal.jsx
  };

  const handleShortClick = short => navigate(`/shorts/${short.id}`);
  const handleStreamClick = stream => navigate(`/watchstream/${stream.id}`);
  const handleProfileClick = profile => navigate(`/profile/${profile.id}`);

  // ======================
  // Memoized sections
  // ======================
  const VideosSection = useMemo(() => (
    <section>
      <SectionHeader title="Videos" />
      {loading.videos ? <SkeletonLoader type="grid" count={20} /> :
        <VideoGrid videos={browseContent.videos} onClick={handleVideoClick} />}
      <div ref={videosRef}></div>
    </section>
  ), [browseContent.videos, loading.videos]);

  const ShortsSection = useMemo(() => (
    <section>
      <SectionHeader title="Shorts" />
      {loading.shorts ? <SkeletonLoader type="shorts" count={20} /> :
        <ShortsGrid shorts={browseContent.shorts} onClick={handleShortClick} />}
      <div ref={shortsRef}></div>
    </section>
  ), [browseContent.shorts, loading.shorts]);

  const ProfilesSection = useMemo(() => (
    <section>
      <SectionHeader title="Profiles" />
      {loading.profiles ? <SkeletonLoader type="profile" count={20} /> :
        <div className="profiles-grid">
          {browseContent.profiles.map(profile => (
            <div key={profile.id} onClick={() => handleProfileClick(profile)}>{profile.username}</div>
          ))}
        </div>}
      <div ref={profilesRef}></div>
    </section>
  ), [browseContent.profiles, loading.profiles]);

  const LivestreamsSection = useMemo(() => (
    <section>
      <SectionHeader title="Live Streams" />
      {loading.livestreams ? <SkeletonLoader type="grid" count={20} /> :
        <VideoGrid videos={browseContent.livestreams} onClick={handleStreamClick} />}
      <div ref={livestreamsRef}></div>
    </section>
  ), [browseContent.livestreams, loading.livestreams]);

  // ======================
  // Render
  // ======================
  return (
    <div className={`mintza-home ${isDarkMode ? "dark-mode" : ""}`}>
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onUploadClick={() => navigate("/upload")}
        onNotificationsClick={() => navigate("/notifications")}
        onThemeToggle={toggleTheme}
        isDarkMode={isDarkMode}
        user={user}
      />

      <div className="main-layout">
        <Sidebar user={user} activeSection="home" />

        <main className="main-content">
          <div className="browse-tabs">
            {["all", "videos", "shorts", "profiles", "livestreams"].map(tab => (
              <button key={tab} className={`tab-button ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="content-container">
            {activeTab === "all" && <>
              {VideosSection}
              {ShortsSection}
              {ProfilesSection}
              {LivestreamsSection}
            </>}
            {activeTab === "videos" && VideosSection}
            {activeTab === "shorts" && ShortsSection}
            {activeTab === "profiles" && ProfilesSection}
            {activeTab === "livestreams" && LivestreamsSection}
          </div>
        </main>
      </div>

      {miniPlayer && <VideoModel video={miniPlayer} onClose={() => setMiniPlayer(null)} isPlaying={isMiniPlayerPlaying} onPlayPause={toggleMiniPlayerPlay} />}

      <Footer
        tabs={[
          { label: "Videos", path: "/videos" },
          { label: "Shorts", path: "/shorts" },
          { label: "Livestreams", path: "/livestreams" },
          { label: "Music", path: "/music" },
          { label: "Upload", path: "/upload" }
        ]}
      />
    </div>
  );
};

export default MintZaHome;
