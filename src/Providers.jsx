import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";

import { AuthProvider } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { PremiumProvider } from "./context/PremiumContext";

import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { useUnifiedVideo } from "./context/UnifiedVideoContext";
import { CallOverlayProvider } from "./context/CallContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

export default function Providers({ children }) {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AuthProvider>
          <UserProvider>
            <PreferencesProvider>
              <PremiumProvider>
                <MusicPlayerProvider>
                  <WatchHistoryProvider>
                    <useUnifiedVideo>
                      <CallOverlayProvider>
                        <InternetStatusProvider>
                          {children}
                        </InternetStatusProvider>
                      </CallOverlayProvider>
                    </useUnifiedVideo>
                  </WatchHistoryProvider>
                </MusicPlayerProvider>
              </PremiumProvider>
            </PreferencesProvider>
          </UserProvider>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  );
}
