import React from "react";
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";

// ONLY Import the contexts you are sure are safe
import { ThemeProvider } from "./context/ThemeContext";
import { NotificationProvider } from "./context/NotificationContext";
// import { SocketProvider } from "./context/SocketContext"; // Keep commented out for now
// import { AuthProvider } from "./context/AuthContext";     // Keep commented out for now
// import { UserProvider } from "./context/UserContext";     // Keep commented out for now

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <NotificationProvider>
          {/* Just render routes for now */}
          <AppRoutes />
        </NotificationProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
