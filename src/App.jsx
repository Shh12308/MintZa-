import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import ErrorBoundary from "./components/ErrorBoundary";
import SplashScreen from "./components/SplashScreen";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";

// Import UnifiedVideoProvider directly to avoid lazy-loading chunk errors
// ⚠️ UPDATE THIS PATH if it is located in a different file (e.g., "./context/VideoContext")
import { UnifiedVideoProvider } from "./components/Watch"; 

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <MusicPlayerProvider>
      <UnifiedVideoProvider>
        <ErrorBoundary>
          <BrowserRouter>
            <Suspense fallback={<SplashScreen />}>
              <AppRoutes />
            </Suspense>
          </BrowserRouter>
        </ErrorBoundary>
      </UnifiedVideoProvider>
    </MusicPlayerProvider>
  );
}

export default App;
