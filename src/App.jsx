import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import ErrorBoundary from "./components/ErrorBoundary";
import LoadingSpinner from "./components/LoadingSpinner";
import BackgroundGlow from "./components/BackgroundGlow";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <BackgroundGlow />

        <Suspense fallback={<LoadingSpinner />}>
          <AppRoutes />
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
