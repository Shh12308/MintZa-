import React, { Suspense, useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";
import AppRoutes from "./routes/AppRoutes";

// --- Context Imports ---
import { ThemeProvider } from "./context/ThemeContext";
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

function App() {
  // 🔥 Remove splash screen when React is ready
  useEffect(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) {
      splash.classList.add("hidden");

      setTimeout(() => {
        splash?.remove();
      }, 300);
    }
  }, []);

  return (
    <BrowserRouter>
      <ThemeProvider>
        <NotificationProvider>
          {(notificationCtx) => {
            const { addNotification } = notificationCtx;

            return (
              <SocketProvider>
                <AuthProvider>
                  <UserProvider>
                    <PreferencesProvider>
                      <PremiumProvider>
                        <PlayerProvider>
                          <MusicPlayerProvider>
                            <WatchHistoryProvider>
                              {/* 🔥 FIX: inject notification instead of importing it inside CallContext */}
                              <CallOverlayProvider addNotification={addNotification}>
                                <InternetStatusProvider>
                                  <Suspense fallback={null}>
                                    <AppRoutes />
                                  </Suspense>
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
            );
          }}
        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
