import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "pages/MintZaHome";
import LoginPage from "pages/LoginPage";
import SignUp from "pages/SignUp";
import Messages from "pages/Messages";
import Kids from "pages/Kids";
import "styles/global.css";

function AppRoutes() {
  return (
    <Routes>
      {/* Home */}
      <Route path="/" element={<Home />} />

      {/* Auth pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/messages" element={<Messages />} />
      <Route path="/kids" element={<Kids />} />
      
      {/* fallback */}
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
