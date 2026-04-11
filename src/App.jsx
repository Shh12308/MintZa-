import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "pages/MintZaHome";
import Profile from "pages/Profile";
import "styles/global.css";

function AppRoutes() {
  return (
    <Routes>
      {/* Home */}
      <Route path="/" element={<Home />} />

      {/* Profile */}
      <Route path="/profile" element={<Profile />} />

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
