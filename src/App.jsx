import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
// import AppRoutes from "./routes/AppRoutes"; // REMOVED: Using Lazy import below
import "./styles/global.css";

// --- Context Imports ---
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";
// KEEP IMPORTS FOR REFERENCE, BUT WE WILL COMMENT THEM OUT IN THE JSX
import { SocketProvider } from "./context/SocketContext";
import { AuthProvider } from "./context/AuthContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

import { UserProvider } from "./context/UserContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { PremiumProvider } from "./context/PremiumContext";
import { PlayerProvider } from "./context/PlayerContext";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { CallOverlayProvider } from "./context/CallContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

// --- FIX: Lazy Load Routes ---
// This splits the routes into a separate chunk, breaking the immediate circular dependency.
const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

// Loading fallback component
const LoadingFallback = () => (
  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    alignItems: 'center', 
    height: '100vh',
    color: '#fff',
    background: '#000',
    flexDirection: 'column',
    fontFamily: 'sans-serif'
  }}>
    <h2>Loading MintZa...</h2>
    <p>If this persists, check console for errors.</p>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <NotificationProvider>
          
          {/* 
             DEBUGGING STEP:
             We have commented out the inner providers to isolate the crash.
             If the app loads like this, the bug is inside one of the commented-out contexts.
          */}
          
          {/* START COMMENTED BLOCK */}
          {/*
          <SocketProvider>
            <AuthProvider>
              <UserProvider>
                <PreferencesProvider>
                  <PremiumProvider>
                    <PlayerProvider>
                      <MusicPlayerProvider>
                        <WatchHistoryProvider>
                          <CallOverlayProvider>
                            <InternetStatusProvider>
          */}
          {/* END COMMENTED BLOCK */}

                              <UnifiedVideoProvider> {/* ✅ ADD THIS */}

        <Suspense fallback={<LoadingFallback />}>

          <AppRoutes />

        </Suspense>

      </UnifiedVideoProvider>

          {/* START COMMENTED BLOCK (Closing Tags) */}
          {/*
                            </InternetStatusProvider>
                          </CallOverlayProvider>
                        </WatchHistoryProvider>
                      </MusicPlayerProvider>
                    </PlayerProvider>
                  </PremiumProvider>
                </PreferencesProvider>
              </UserProvider>
            </AuthProvider>
          </SocketProvider>
          */}
          {/* END COMMENTED BLOCK */}

        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
