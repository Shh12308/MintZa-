// src/index.js
import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import MintZaHome from "./pages/MintZaHome";
import Messages from "./pages/Messages";

// Context providers
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { VideoPlayerProvider } from "./context/VideoPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";

import "./styles/global.css";
import "tailwindcss/tailwind.css";

const router = createBrowserRouter([{ path: "/", element: <MintZaHome /> }]);

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <AuthProvider>
      <ThemeProvider>
        <PreferencesProvider>
          <VideoPlayerProvider>
            <WatchHistoryProvider>
              <RouterProvider router={router} />
            </WatchHistoryProvider>
          </VideoPlayerProvider>
        </PreferencesProvider>
      </ThemeProvider>
    </AuthProvider>
  </React.StrictMode>
);
