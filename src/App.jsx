import React, { Suspense, lazy } from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";
import { PlayerProvider } from "./context/PlayerContext";
import MiniPlayer from "./components/MiniPlayer";

// Lazy-loaded pages
const Home = lazy(() => import("./pages/Home"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Messages = lazy(() => import("./pages/Messages"));
const Premium = lazy(() => import("./pages/Premium"));

// Error Boundary for lazy-loaded pages
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error in lazy-loaded page:", error, errorInfo);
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
          }}
        >
          Something went wrong while loading this page.
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <PlayerProvider>
      <Router>
        {/* Suspense fallback for lazy-loaded pages */}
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
              {/* Optional: 404 fallback */}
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

        {/* Global MiniPlayer */}
        <MiniPlayer />
      </Router>
    </PlayerProvider>
  );
}
