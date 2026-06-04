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

export default function Providers({ children }) {
  return (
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
                            {children}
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
