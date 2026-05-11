import { Routes, Route } from "react-router-dom";

// Temporarily remove ALL page import
import MintZaHome from "../pages/MintZaHome";
import NotFound from "../pages/NotFound";
// ... etc ...

// Remove Guard import
// import AuthRoute from "../guards/AuthRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* Just a simple test route */}
      <Route path="/" element={<MintZaHome />} />
  <Route path="*" element={<NotFound />} />
    </Routes>
  
  );
}

export default AppRoutes;
