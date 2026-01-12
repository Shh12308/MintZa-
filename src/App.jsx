import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { PlayerProvider } from "./context/PlayerContext";
import MiniPlayer from "./components/MiniPlayer";
import React, { Suspense, lazy } from "react";

// Lazy-loaded pages
const Home = lazy(() => import("./pages/Home"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Messages = lazy(() => import("./pages/Messages"));
const Premium = lazy(() => import("./pages/Premium"));

export default function App() {
  return (
    <PlayerProvider>
      <Router>
        <Suspense fallback={<div>Loading...</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/premium" element={<Premium />} />
            {/* Add more pages as needed */}
          </Routes>
        </Suspense>

        {/* MiniPlayer is global and always visible */}
        <MiniPlayer />
      </Router>
    </PlayerProvider>
  );
}
