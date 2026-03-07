// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import SubscriptionPage from './pages/SubscriptionPage';
import Browse from './pages/Browse';
import Watch from './pages/Watch';
import Policy from './pages/Policy';
import Careers from './pages/Careers';
import SearchPage from './pages/SearchPage';
import KidsPage from './pages/KidsPage';
import NotFound from './pages/NotFound';
import AdminDashboard from './pages/AdminDashboard';
import ForgotPassword from './pages/ForgotPassword'; // ✅ new
import ResetPassword from './pages/ResetPassword';   // ✅ new

// VR checkout page
import St2 from './components/St2';

// Styles
import './styles/global.css';

/* =========================
   Route Guards
========================= */

// Requires login only
const AuthRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return children;
};

// Requires login + active subscription
const SubscribedRoute = ({ children }) => {
  const { isAuthenticated, isSubscribed, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!isSubscribed) return <Navigate to="/subscription" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />   {/* ✅ Forgot Password */}
          <Route path="/reset-password" element={<ResetPassword />} />     {/* ✅ Reset Password */}
          <Route path="/policy" element={<Policy />} />
          <Route path="/careers" element={<Careers />} />

          {/* Subscription (login required, no subscription required) */}
          <Route
            path="/subscription"
            element={
              <AuthRoute>
                <SubscriptionPage />
              </AuthRoute>
            }
          />

          {/* VR Add-on checkout */}
          <Route
            path="/subscription/vr"
            element={
              <AuthRoute>
                <St2 />
              </AuthRoute>
            }
          />

          {/* Netflix-style protected routes (login + subscription required) */}
          <Route
            path="/browse"
            element={
              <SubscribedRoute>
                <Browse />
              </SubscribedRoute>
            }
          />

          <Route
            path="/watch/:id"
            element={
              <SubscribedRoute>
                <Watch />
              </SubscribedRoute>
            }
          />

          <Route
            path="/search"
            element={
              <SubscribedRoute>
                <SearchPage />
              </SubscribedRoute>
            }
          />

          <Route
            path="/kids"
            element={
              <SubscribedRoute>
                <KidsPage />
              </SubscribedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <AuthRoute>
                <ProfilePage />
              </AuthRoute>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <AuthRoute>
                <AdminDashboard />
              </AuthRoute>
            }
          />

          {/* 404 */}
          <Route path="*" element={<NotFound />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
