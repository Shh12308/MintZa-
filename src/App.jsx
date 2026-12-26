import React, { Suspense, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";

import "./styles/global.css";
import { AccountStatusProvider } from "./context/AccountStatusContext";

import ErrorBoundary from "./components/ErrorBoundary";
import { InternetStatusProvider } from "./context/InternetStatusContext";
import LoadingSpinner from "./components/LoadingSpinner";

import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { GameProvider } from "./context/GameContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

import GlobalMusicPlayer from "./components/GlobalMusicPlayer";

import { StoryProvider } from "./components/stories/StoryContext";

// Global theme utility
import { applyTheme } from "./utils/theme";

const AppRoutes = React.lazy(
  () => import("./routes/AppRoutes")
);

function App() {
  // Apply the saved theme across the entire platform
  useEffect(() => {
    const savedTheme =
      localStorage.getItem("mintza-theme") || "dark";

    applyTheme(savedTheme);
  }, []);

  return (
    <InternetStatusProvider>
      <MusicPlayerProvider>
        <UnifiedVideoProvider>
          <GameProvider>
            <ErrorBoundary>
               <AccountStatusProvider>
              <BrowserRouter>
                <StoryProvider>
                  <Suspense fallback={<LoadingSpinner />}>
                    <AppRoutes />
                  </Suspense>

                  <GlobalMusicPlayer />
                </StoryProvider>
              </BrowserRouter>
            </ErrorBoundary>
             </AccountStatusProvider>
          </GameProvider>
        </UnifiedVideoProvider>
      </MusicPlayerProvider>
    </InternetStatusProvider>
  );
}

export default App;
