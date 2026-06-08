import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import Providers from "./Providers";
import { PreferencesProvider } from "./context/PreferencesContext";
import { ThemeProvider } from "./context/ThemeContext";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <PreferencesProvider>
          <Providers>
            <Suspense fallback={<div>Loading...</div>}>
              <AppRoutes />
            </Suspense>
          </Providers>
        </PreferencesProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
