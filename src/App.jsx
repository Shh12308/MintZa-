import React, { Suspense } from "react"; // Added Suspense
import { BrowserRouter } from "react-router-dom";
// import AppRoutes from "./routes/AppRoutes"; // REMOVE THIS IMPORT
import "./styles/global.css";

// --- Context Imports ---
// (Keep all your existing context imports here)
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

// --- FIX: Lazy Load Routes ---
// This delays the loading of routes, preventing the 'ee' initialization crash.
const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

// Loading fallback component
const LoadingFallback = () => (
  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    alignItems: 'center', 
    height: '100vh',
    color: '#fff',
    background: '#000' 
  }}>
    Loading...
  </div>
);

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
                              {/* FIX: Wrap Routes in Suspense */}
                              <Suspense fallback={<LoadingFallback />}>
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
        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
