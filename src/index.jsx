// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Pages
import Browse from './pages/Browse';
import Home from './pages/Home';
import About from './pages/About';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import SubscriptionPage from './pages/SubscriptionPage';
import TermsAndConditions from './pages/TermsAndConditions';
import Policy from './pages/Policy';
import Careers from './pages/Careers';
import AdminDashboard from './pages/AdminDashboard';
import ForgotPassword from './pages/ForgotPassword'; // ✅ new
import ResetPassword from './pages/ResetPassword';   // ✅ new

// Global CSS
import './styles/global.css'; // your custom global CSS
import 'tailwindcss/tailwind.css'; // tailwind styles (if using tailwind)

// Define routes
const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/about', element: <About /> },
  { path: '/auth', element: <AuthPage /> },
  { path: '/profile', element: <ProfilePage /> },
  { path: '/subscription', element: <SubscriptionPage /> },
  { path: '/terms', element: <TermsAndConditions /> },
  { path: '/policy', element: <Policy /> },
  { path: '/careers', element: <Careers /> },
  { path: '/admin', element: <AdminDashboard /> },
  { path: '/browse', element: <Browse /> },

  // 🔹 Forgot/Reset Password
  { path: '/forgot-password', element: <ForgotPassword /> },
  { path: '/reset-password', element: <ResetPassword /> },
]);

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
