import { Routes, Route } from "react-router-dom";

// Temporarily remove ALL page imports
// import Home from "../pages/MintZaHome";
// ... etc ...

// Remove Guard import
// import AuthRoute from "../guards/AuthRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* Just a simple test route */}
      <Route path="/" element={<div style={{color:'white', padding:'20px'}}>TESTING ROUTES</div>} />
    </Routes>
  );
}

export default AppRoutes;
