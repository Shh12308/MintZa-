// src/App.js
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import VideoModal from "./components/VideoModal";
import CurrentPageLogger from "./components/CurrentPageLogger";

// Pages
import Home from "./pages/MintZaHome";
import LoginPage from "./pages/LoginPage";
import SignUp from "./pages/SignUp";
import Verification from "./pages/Verification";
import Profile from "./pages/Profile";
import ViewProfilePage from "./pages/ViewProfilePage";
import SettingsAndPrivacy from "./pages/SettingsAndPrivacy";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";

import Music from "./pages/Music";
import UploadMusicPage from "./pages/UploadMusicPage";
import NowPlayingPage from "./pages/NowPlayingPage";

import ShortsPage from "./pages/ShortsPage";
import UploadShorts from "./pages/UploadShorts";

import Livestreams from "./pages/Livestreams";
import WatchStream from "./pages/WatchStream";
import StartStream from "./pages/StartStream";

import CreatorDashboard from "./pages/CreatorDashboard";
import CreateProduct from "./pages/CreateProduct";
import SellPage from "./pages/SellPage";
import Orders from "./pages/Orders";
import Reports from "./pages/Reports";

import AdminDashboard from "./pages/AdminDashboard";
import AdminMessageDashboard from "./pages/AdminMessageDashboard";

import Messages from "./pages/Messages";
import MessageRequest from "./pages/MessageRequest";
import ChatViewer from "./pages/ChatViewer";
import NotificationsPage from "./pages/NotificationsPage";

import BrowsePage from "./pages/BrowsePage";
import BuyCoins from "./pages/BuyCoins";
import Apply from "./pages/Apply";
import CallBack from "./pages/CallBack";
import Premium from "./pages/Premium";
import Kids from "./pages/Kids";

import "./styles/global.css";

// Protected route for auth + optional role
const AuthRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CurrentPageLogger />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/verification" element={<Verification />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/buy-coins" element={<BuyCoins />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/callback" element={<CallBack />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="/kids" element={<Kids />} />

          {/* Profile */}
          <Route
            path="/profile"
            element={
              <AuthRoute>
                <Outlet />
              </AuthRoute>
            }
          >
            <Route index element={<Profile />} />
            <Route path=":id" element={<ViewProfilePage />} />
            <Route path="settings" element={<SettingsAndPrivacy />} />
          </Route>

          {/* Music */}
          <Route path="/music" element={<Outlet />}>
            <Route index element={<Music />} />
            <Route path="now-playing" element={<NowPlayingPage />} />
            <Route
              path="upload"
              element={
                <AuthRoute role="creator">
                  <UploadMusicPage />
                </AuthRoute>
              }
            />
          </Route>

          {/* Shorts */}
          <Route path="/shorts" element={<Outlet />}>
            <Route index element={<ShortsPage />} />
            <Route
              path="upload"
              element={
                <AuthRoute role="creator">
                  <UploadShorts />
                </AuthRoute>
              }
            />
          </Route>

          {/* Live */}
          <Route path="/live" element={<Outlet />}>
            <Route index element={<Livestreams />} />
            <Route path="watch/:id" element={<WatchStream />} />
            <Route
              path="start"
              element={
                <AuthRoute role="creator">
                  <StartStream />
                </AuthRoute>
              }
            />
          </Route>

          {/* Creator */}
          <Route
            path="/creator"
            element={
              <AuthRoute role="creator">
                <Outlet />
              </AuthRoute>
            }
          >
            <Route index element={<CreatorDashboard />} />
            <Route path="create-product" element={<CreateProduct />} />
            <Route path="sell" element={<SellPage />} />
            <Route path="orders" element={<Orders />} />
            <Route path="reports" element={<Reports />} />
          </Route>

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <AuthRoute role="admin">
                <Outlet />
              </AuthRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="messages" element={<AdminMessageDashboard />} />
          </Route>

          {/* Messages / chat */}
          <Route
            path="/messages"
            element={
              <AuthRoute>
                <Outlet />
              </AuthRoute>
            }
          >
            <Route index element={<Messages />} />
            <Route path="requests" element={<MessageRequest />} />
            <Route path="chat-viewer" element={<ChatViewer />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>

          {/* Watch video */}
          <Route
            path="/watch/:id"
            element={
              <AuthRoute>
                <VideoModal />
              </AuthRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
