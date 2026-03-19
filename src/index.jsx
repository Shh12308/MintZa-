// src/index.js
import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider, Outlet, Navigate } from "react-router-dom";

// Pages
import MintZaHome from "./pages/MintZaHome";
import LoginPage from "./pages/LoginPage";
import SignUp from "./pages/SignUp";
import Verification from "./pages/Verification";
import Profile from "./pages/Profile";
import ViewProfilePage from "./pages/ViewProfilePage";
import SettingsAndPrivacy from "./pages/SettingsAndPrivacy";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";

// Music
import Music from "./pages/Music";
import UploadMusicPage from "./pages/UploadMusicPage";
import NowPlayingPage from "./pages/NowPlayingPage";

// Shorts
import ShortsPage from "./pages/ShortsPage";
import UploadShorts from "./pages/UploadShorts";

// Live / Streams
import Livestreams from "./pages/Livestreams";
import WatchStream from "./pages/WatchStream";
import StartStream from "./pages/StartStream";

// Creator & Admin
import CreatorDashboard from "./pages/CreatorDashboard";
import CreateProduct from "./pages/CreateProduct";
import SellPage from "./pages/SellPage";
import Orders from "./pages/Orders";
import Reports from "./pages/Reports";
import AdminDashboard from "./pages/AdminDashboard";
import AdminMessageDashboard from "./pages/AdminMessageDashboard";

// Social / Messages
import Messages from "./pages/Messages";
import MessageRequest from "./pages/MessageRequest";
import ChatViewer from "./pages/ChatViewer";
import NotificationsPage from "./pages/NotificationsPage";

// Other
import BrowsePage from "./pages/BrowsePage";
import BuyCoins from "./pages/BuyCoins";
import Apply from "./pages/Apply";
import CallBack from "./pages/CallBack";
import Premium from "./pages/Premium";
import Kids from "./pages/Kids";

// Context providers
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { PreferencesProvider } from "./context/PreferencesContext";
import { VideoPlayerProvider } from "./context/VideoPlayerContext";
import { WatchHistoryProvider } from "./context/WatchHistoryContext";

// Route Guard for protected pages
const ProtectedRoute = ({ children, role }) => {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;

  return children;
};

// Router definition
const router = createBrowserRouter([
  { path: "/", element: <MintZaHome /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignUp /> },
  { path: "/verification", element: <Verification /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "/terms", element: <Terms /> },

  // Profile
  {
    path: "/profile",
    element: (
      <ProtectedRoute>
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Profile /> },
      { path: ":id", element: <ViewProfilePage /> },
      { path: "settingsandprivacy", element: <SettingsAndPrivacy /> },
    ],
  },

  // Music
  {
    path: "/music",
    element: <Outlet />,
    children: [
      { index: true, element: <Music /> },
      { path: "now-playing", element: <NowPlayingPage /> },
      {
        path: "upload",
        element: (
          <ProtectedRoute role="creator">
            <UploadMusicPage />
          </ProtectedRoute>
        ),
      },
    ],
  },

  // Shorts
  {
    path: "/shorts",
    element: <Outlet />,
    children: [
      { index: true, element: <ShortsPage /> },
      {
        path: "upload",
        element: (
          <ProtectedRoute role="creator">
            <UploadShorts />
          </ProtectedRoute>
        ),
      },
    ],
  },

  // Live / Streaming
  {
    path: "/live",
    element: <Outlet />,
    children: [
      { index: true, element: <Livestreams /> },
      { path: "watch/:id", element: <WatchStream /> },
      {
        path: "start",
        element: (
          <ProtectedRoute role="creator">
            <StartStream />
          </ProtectedRoute>
        ),
      },
    ],
  },

  // Creator
  {
    path: "/creator",
    element: (
      <ProtectedRoute role="creator">
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <CreatorDashboard /> },
      { path: "create-product", element: <CreateProduct /> },
      { path: "sell", element: <SellPage /> },
      { path: "orders", element: <Orders /> },
      { path: "reports", element: <Reports /> },
    ],
  },

  // Admin
  {
    path: "/admin",
    element: (
      <ProtectedRoute role="admin">
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "messages", element: <AdminMessageDashboard /> },
    ],
  },

  // Social / Messages
  {
    path: "/messages",
    element: (
      <ProtectedRoute>
        <Outlet />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Messages /> },
      { path: "requests", element: <MessageRequest /> },
      { path: "chat-viewer", element: <ChatViewer /> },
      { path: "notifications", element: <NotificationsPage /> },
    ],
  },

  // Other pages
  { path: "/browse", element: <BrowsePage /> },
  { path: "/buy-coins", element: <BuyCoins /> },
  { path: "/apply", element: <Apply /> },
  { path: "/callback", element: <CallBack /> },
  { path: "/premium", element: <Premium /> },
  { path: "/kids", element: <Kids /> },
]);

// Render the app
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
