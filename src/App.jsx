import React, { Suspense, lazy, createContext, useState, useEffect } from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";

// ------------------- CONTEXTS ------------------- //

// PlayerContext (auto pause when offline)
export const PlayerContext = createContext();
export const PlayerProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queuedActions, setQueuedActions] = useState([]);

  const playVideo = (video) => {
    setCurrentVideo(video);
    setIsPlaying(true);
  };

  const pauseVideo = () => setIsPlaying(false);

  const queueAction = (action) => {
    setQueuedActions((prev) => [...prev, action]);
  };

  const runQueuedActions = () => {
    queuedActions.forEach((action) => action());
    setQueuedActions([]);
  };

  return (
    <PlayerContext.Provider
      value={{ currentVideo, isPlaying, playVideo, pauseVideo, queueAction, runQueuedActions }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

// WatchHistoryContext
export const WatchHistoryContext = createContext();
export const WatchHistoryProvider = ({ children }) => {
  const [watchHistory, setWatchHistory] = useState([]);

  useEffect(() => {
    const storedHistory = localStorage.getItem("watchHistory");
    if (storedHistory) setWatchHistory(JSON.parse(storedHistory));
  }, []);

  useEffect(() => {
    localStorage.setItem("watchHistory", JSON.stringify(watchHistory));
  }, [watchHistory]);

  const addToHistory = (video) => {
    setWatchHistory((prev) => {
      if (prev.find((v) => v.id === video.id)) return prev;
      return [...prev, video];
    });
  };

  const clearHistory = () => setWatchHistory([]);

  return (
    <WatchHistoryContext.Provider value={{ watchHistory, addToHistory, clearHistory }}>
      {children}
    </WatchHistoryContext.Provider>
  );
};

// ------------------- GLOBAL CONNECTION MONITOR ------------------- //
export const InternetStatus = ({ children }) => {
  const [online, setOnline] = useState(navigator.onLine);
  const [latency, setLatency] = useState(null);
  const [slowNetwork, setSlowNetwork] = useState(false);

  // Detect online/offline
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Smart slow network detection
  useEffect(() => {
    let interval;
    if (online) {
      const ping = async () => {
        const start = Date.now();
        try {
          await fetch("/favicon.ico", { cache: "no-store" });
          const duration = Date.now() - start;
          setLatency(duration);
          setSlowNetwork(duration > 2000); // >2s is slow
        } catch {
          setLatency(null);
          setSlowNetwork(true);
        }
      };
      ping();
      interval = setInterval(ping, 5000);
    }
    return () => clearInterval(interval);
  }, [online]);

  // Auto pause video if offline
  useEffect(() => {
    if (!online) {
      const event = new Event("pauseVideo");
      window.dispatchEvent(event);
    }
  }, [online]);

  return (
    <>
      {/* Premium MintZa top banner */}
      {!online || slowNetwork ? (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            padding: "10px",
            backgroundColor: "#ff4757",
            color: "#fff",
            textAlign: "center",
            fontWeight: "bold",
            zIndex: 9999,
            fontFamily: "sans-serif",
          }}
        >
          {online
            ? `Slow network detected! Latency: ${latency}ms`
            : "No Internet Connection. Some features are offline."}
        </div>
      ) : null}
      <div style={{ marginTop: !online || slowNetwork ? "40px" : 0 }}>{children}</div>
    </>
  );
};

// ------------------- LAZY PAGES ------------------- //
const Home = lazy(() => import("./pages/MintZaHome"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Messages = lazy(() => import("./pages/Messages"));
const Premium = lazy(() => import("./pages/Premium"));

// ------------------- ERROR BOUNDARY ------------------- //
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Error caught by ErrorBoundary:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: "100vw",
            height: "100vh",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: "1.5rem",
            color: "red",
            textAlign: "center",
            padding: "20px",
          }}
        >
          Something went wrong.
        </div>
      );
    }
    return this.props.children;
  }
}

// ------------------- MAIN APP ------------------- //
export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlayerProvider>
          <WatchHistoryProvider>
            <InternetStatus>
              <Router>
                <ErrorBoundary>
                  <Suspense
                    fallback={
                      <div
                        style={{
                          width: "100vw",
                          height: "100vh",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          fontSize: "1.5rem",
                          color: "white",
                        }}
                      >
                        Loading...
                      </div>
                    }
                  >
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/messages" element={<Messages />} />
                      <Route path="/premium" element={<Premium />} />

                      <Route
                        path="*"
                        element={
                          <div
                            style={{
                              width: "100vw",
                              height: "100vh",
                              display: "flex",
                              justifyContent: "center",
                              alignItems: "center",
                              fontSize: "1.5rem",
                            }}
                          >
                            Page Not Found
                          </div>
                        }
                      />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </Router>
            </InternetStatus>
          </WatchHistoryProvider>
        </PlayerProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
