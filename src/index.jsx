// src/index.jsx
import { ThemeProvider } from "./context/ThemeContext";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// MUI Theme
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

// Context providers
import { PlayerProvider } from "./context/PlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";
import { InternetStatusProvider } from "./context/InternetStatusContext";

// Create theme (customize if needed)
const theme = createTheme({
  palette: {
    mode: "light", // change to "dark" if needed
  },
});

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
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
