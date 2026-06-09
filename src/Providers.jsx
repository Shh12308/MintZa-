import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";

import { AuthProvider } from "./context/AuthContext";
import { UserProvider } from "./context/UserContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { PremiumProvider } from "./context/PremiumContext";

import { MusicPlayerProvider } from "./context/MusicPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";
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
                    <UnifiedVideoProvider>
                      <CallOverlayProvider>
                        <InternetStatusProvider>
                          {children}
                        </InternetStatusProvider>
                      </CallOverlayProvider>
                    </UnifiedVideoProvider>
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
