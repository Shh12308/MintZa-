import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import CurrentPageLogger from "./components/CurrentPageLogger";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Watch from "./pages/Watch";

export default function App() {
  return (
    <Router>
      <CurrentPageLogger /> {/* only logs, does NOT render UI */}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/watch/:id" element={<Watch />} />
      </Routes>
    </Router>
  );
}
