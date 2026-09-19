import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";

import "./styles/global.css";

// ============================================================
// GLOBAL CONTEXT / PROVIDERS
// ============================================================

import { InternetStatusProvider } from "./context/InternetStatusContext";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { GameProvider } from "./context/GameContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

// ============================================================
// GLOBAL COMPONENTS
// ============================================================

import ErrorBoundary from "./components/ErrorBoundary";
import LoadingSpinner from "./components/LoadingSpinner";
import BackgroundGlow from "./components/BackgroundGlow";
import GlobalMusicPlayer from "./components/GlobalMusicPlayer";
import WellnessCharacter from "./components/WellnessCharacter";

// ============================================================
// ROUTES
// ============================================================

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <InternetStatusProvider>
      <MusicPlayerProvider>
        <UnifiedVideoProvider>
          <GameProvider>
            <ErrorBoundary>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </ErrorBoundary>
          </GameProvider>
        </UnifiedVideoProvider>
      </MusicPlayerProvider>
    </InternetStatusProvider>
  );
}

// ============================================================
// APP SHELL
// ============================================================

function AppShell() {
  return (
    <div className="min-h-screen bg-[#080a10] text-white">
      {/* ======================================================
          GLOBAL BACKGROUND
      ====================================================== */}

      <BackgroundGlow />

      {/* ======================================================
          ROUTES
          
          AppRoutes controls which pages receive:
          - MintZa navigation
          - Social layout
          - Full-screen layouts
      ====================================================== */}

      <Suspense
        fallback={
          <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#080a10]">
            <LoadingSpinner />
          </div>
        }
      >
        <AppRoutes />
      </Suspense>

      {/* ======================================================
          GLOBAL MUSIC PLAYER
          
          Remains available throughout MintZa.
      ====================================================== */}

      <GlobalMusicPlayer />

      {/* ======================================================
          WELLNESS COMPANION
          
          The WellnessCharacter remains global so the
          wellbeing system can monitor the user's session
          regardless of which social page they are on.

          IMPORTANT:
          The character itself should decide when to appear.
          It should NOT block the entire app automatically.
      ====================================================== */}

      <WellnessCharacter />
    </div>
  );
}

export default App;
