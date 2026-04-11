import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "pages/MintZaHome";
import Profile from "pages/Profile";
import "styles/global.css";

function AppRoutes() {
  return (
    <Routes>
      {/* ONLY HOME PAGE */}
      <Route path="/" element={<Home />} />
      <Route path="profile" elememt={Profile />} />
      {/* fallback redirect (optional) */}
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
