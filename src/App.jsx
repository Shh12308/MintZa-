import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import SplashScreen from "./components/SplashScreen";
import { MusicPlayerProvider } from "./context/MusicPlayerContext"; // <-- update path

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <MusicPlayerProvider>
      <BrowserRouter>
        <Suspense fallback={<SplashScreen />}>
          <AppRoutes />
        </Suspense>
      </BrowserRouter>
    </MusicPlayerProvider>
  );
}

export default App;
