

import { AuthProvider } from "./context/AuthContext";

import { MusicPlayerProvider } from "./context/MusicPlayerContext";

import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";
import { CallOverlayProvider } from "./context/CallOverlayContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

export default function Providers({ children }) {
  return (

        <AuthProvider>
  
            
              
                <MusicPlayerProvider>
                 
                    <UnifiedVideoProvider>
                      <CallOverlayProvider>
                        <InternetStatusProvider>
                          {children}
                        </InternetStatusProvider>
                      </CallOverlayProvider>
                    </UnifiedVideoProvider>
                  
                </MusicPlayerProvider>
              
            
          
        </AuthProvider>
     
  );
}
