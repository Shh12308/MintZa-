
import React, { Suspense, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";

import "./styles/global.css";
import { AccountStatusProvider } from "./context/AccountStatusContext";
import { CartProvider } from "./context/CartContext";

import ErrorBoundary from "./components/ErrorBoundary";
import { InternetStatusProvider } from "./context/InternetStatusContext";
import LoadingSpinner from "./components/LoadingSpinner";

import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { GameProvider } from "./context/GameContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

import GlobalMusicPlayer from "./components/GlobalMusicPlayer";
import { StoryProvider } from "./components/stories/StoryContext";

import { applyTheme } from "./utils/theme";

const AppRoutes = React.lazy(
  () => import("./routes/AppRoutes")
);

function App() {
  useEffect(() => {
    const savedTheme =
      localStorage.getItem("mintza-theme") || "dark";

    applyTheme(savedTheme);
  }, []);

  return (
    <CartProvider>
      <InternetStatusProvider>
        <MusicPlayerProvider>
          <UnifiedVideoProvider>
            <GameProvider>
              <ErrorBoundary>
                <BrowserRouter>
                  <AccountStatusProvider>
                    <StoryProvider>
                      <Suspense fallback={<LoadingSpinner />}>
                        <AppRoutes />
                      </Suspense>

                      <GlobalMusicPlayer />
                    </StoryProvider>
                  </AccountStatusProvider>
                </BrowserRouter>
              </ErrorBoundary>
            </GameProvider>
          </UnifiedVideoProvider>
        </MusicPlayerProvider>
      </InternetStatusProvider>
    </CartProvider>
  );
}

export default App;
