import { Routes, Route } from "react-router-dom";

// Temporarily remove ALL page import
import MintZaHome from "../pages/MintZaHome";
// ... etc ...

// Remove Guard import
// import AuthRoute from "../guards/AuthRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* Just a simple test route */}
      <Route path="/" element={<MintZaHome />} />
    </Routes>
  );
}

export default AppRoutes;
