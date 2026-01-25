import React, { Suspense, lazy } from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";
import { PlayerProvider } from "./context/PlayerContext";
import MiniPlayer from "./components/MiniPlayer";

// Lazy-loaded pages
const Home = lazy(() => import("./pages/MintZaHome"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Messages = lazy(() => import("./pages/Messages"));
const Premium = lazy(() => import("./pages/Premium"));

// Error Boundary for catching rendering errors
// We will use this component twice for maximum safety
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // You can also log the error to an error reporting service here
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
          Something went wrong while loading the application.
          <br />
          Please check the browser console for details.
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    // Outer ErrorBoundary: Catches critical errors in the PlayerProvider or Router
    <ErrorBoundary>
      <PlayerProvider>
        <Router>
          {/* Inner ErrorBoundary: Catches errors in pages and the MiniPlayer */}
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

            {/* The MiniPlayer is now safely inside the ErrorBoundary */}
            <MiniPlayer />
          </ErrorBoundary>
        </Router>
      </PlayerProvider>
    </ErrorBoundary>
  );
}
