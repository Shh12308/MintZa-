import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import ErrorBoundary from "./components/ErrorBoundary";
import LoadingSpinner from "./components/LoadingSpinner";
import BackgroundGlow from "./components/BackgroundGlow";
import { MusicPlayerProvider } from "./context/MusicPlayerContext";

// IMPORT FROM THE CONTEXT FILE, NOT Watch.jsx
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

// MOCK API SETUP
import { enableMockMode } from "./utils/mockApi";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  // Activate mock mode before anything renders.
  // (It has a built-in check so React StrictMode won't break it)
  enableMockMode();

  return (
    <MusicPlayerProvider>
      <UnifiedVideoProvider>
        <ErrorBoundary>
          <BrowserRouter>
            <BackgroundGlow />

            <Suspense fallback={<LoadingSpinner />}>
              <AppRoutes />
            </Suspense>
          </BrowserRouter>
        </ErrorBoundary>
      </UnifiedVideoProvider>
    </MusicPlayerProvider>
  );
}

export default App;
