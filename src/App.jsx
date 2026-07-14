import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import ErrorBoundary from "./components/ErrorBoundary";
import SplashScreen from "./components/SplashScreen";
import { MusicPlayerProvider } from "./context/MusicPlayerContext"; // <-- update path

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <MusicPlayerProvider>
      <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<SplashScreen />}>
          <AppRoutes />
        </Suspense>
      </BrowserRouter>
      </ErrorBoundary>
    </MusicPlayerProvider>
  );
}

export default App;
