import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

import { AuthProvider } from "./context/AuthContext";
import { PlayerProvider } from "./context/PlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";
import { ThemeProvider } from "./context/ThemeContext";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider> {/* ✅ ADD THIS */}
        <InternetStatusProvider>
          <PlayerProvider>
            <WatchHistoryProvider>
              <App />
            </WatchHistoryProvider>
          </PlayerProvider>
        </InternetStatusProvider>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
);
