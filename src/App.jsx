import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";

import CurrentPageLogger from "./components/CurrentPageLogger";

import Home from "./pages/MintZaHome";
import Login from "./pages/Login";
import Watch from "./pages/Watch";
import Messages from "./pages/Messages";

import "./styles/global.css";

const AuthRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CurrentPageLogger />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/watch/:id"
            element={
              <AuthRoute>
                <Watch />
              </AuthRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
