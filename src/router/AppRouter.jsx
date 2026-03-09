import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import CurrentPageLogger from "./components/CurrentPageLogger";
import MintZaHome from "./pages/MintZaHome";

import Home from "./pages/MintZaHome";
import Login from "./pages/Login";
import Watch from "./pages/Watch";
import Messages from "./pages/Messages";

export default function App() {
  return (
    <Router>
      <CurrentPageLogger /> {/* only logs, does NOT render UI */}
      <Routes>
        <Route path="/" element={<MintZaHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/watch/:id" element={<Watch />} />
      </Routes>
    </Router>
  );
}
