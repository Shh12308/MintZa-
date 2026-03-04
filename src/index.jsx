// src/index.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Context providers
import { PlayerProvider } from "./context/PlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";
import { ThemeProvider } from "./context/ThemeContext"; // ✅ only this ThemeProvider

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <ThemeProvider>
      <InternetStatusProvider>
        <PlayerProvider>
          <WatchHistoryProvider>
            <App />
          </WatchHistoryProvider>
        </PlayerProvider>
      </InternetStatusProvider>
    </ThemeProvider>
  </React.StrictMode>
);
