import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "pages/MintZaHome";
import LoginPage from "pages/LoginPage";
import SignUp from "pages/SignUp";
import Music from "pages/Music";
import Profile from "pages/Profile";
import BrowsePage from "pages/BrowsePage";
import ChatModule from "components/ChatModule";
import Messages from "pages/Messages";
import MessageRequest from "components/MessageRequest";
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
      <Route path="/music" element={<Music />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/shop" element={<BrowsePage />} />
      <Route path="/chatmodule" element={<ChatModule />} />
      <Route path="/messagerequest" element={<MessageRequest />} />
      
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
