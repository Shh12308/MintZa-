import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

// --- Context Imports ---
import { ThemeProvider } from "./context/ThemeContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoProvider";
import { NotificationProvider } from "./context/NotificationContext";
import { SocketProvider } from "./context/SocketContext";
import { AuthProvider } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { PremiumProvider } from "./context/PremiumContext";
import { PlayerProvider } from "./context/PlayerContext";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { CallOverlayProvider } from "./context/CallContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

// --- Lazy Load Routes ---
// Keeps the split to avoid the circular dependency crash
const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <NotificationProvider>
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
                              {/* 
                                fallback={null} ensures no UI is rendered by React 
                                while loading, relying on the HTML splash screen 
                                or just a blank transition. 
                              */}
                              <UnifiedVideoProvider> {/* ✅ ADD THIS */}

        <Suspense fallback={<LoadingFallback />}>

          <AppRoutes />

        </Suspense>

      </UnifiedVideoProvider>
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
        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
