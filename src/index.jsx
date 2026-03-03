// src/index.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Context providers
import { PlayerProvider } from "./context/PlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { InternetStatusProvider } from "./context/InternetStatusContext"; // we will create this next

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <InternetStatusProvider>
      <PlayerProvider>
        <WatchHistoryProvider>
          <App />
        </WatchHistoryProvider>
      </PlayerProvider>
    </InternetStatusProvider>
  </React.StrictMode>
);
