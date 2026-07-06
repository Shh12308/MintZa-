import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import SplashScreen from "./components/SplashScreen";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<SplashScreen />}>
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
