import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import style from "./styles/global.css";
function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
