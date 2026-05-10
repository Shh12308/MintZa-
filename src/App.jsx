import React from "react";
import AppRoutes from "./routes/AppRoutes";
import "./styles/global.css";

// --- Context Imports ---

// 1. Core & UI
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";

// 2. Connection & Auth
import { SocketProvider } from "./context/SocketContext";
import { AuthProvider } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";

// 3. App Features & State
import { PreferencesProvider } from "./context/PreferencesContext";
import { PremiumProvider } from "./context/PremiumContext";
import { PlayerProvider } from "./context/PlayerContext";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { CallOverlayProvider } from "./context/CallContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

function App() {
  return (
    // BrowserRouter removed from here (it is in index.js)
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
                            <AppRoutes />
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
  );
}

export default App;
