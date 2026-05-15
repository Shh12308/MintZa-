import React, { Suspense, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

// --- Context Imports ---
import { ThemeProvider } from "./context/ThemeContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";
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
const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  // 🔥 Remove splash screen when React is ready
  useEffect(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) {
      splash.classList.add("hidden");

      // Remove after fade-out
      setTimeout(() => {
        if (splash) splash.remove();
      }, 300);
    }
  }, []);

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
                              <UnifiedVideoProvider>

                                {/* No fallback UI → splash screen handles loading */}
                                <Suspense fallback={null}>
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
