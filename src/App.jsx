import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import Providers from "./Providers";
import { ThemeProvider } from "./context/ThemeContext";
import { PreferencesProvider } from "./context/PreferencesContext";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <PreferenceProvider>
          <Providers>
            <Suspense fallback={<div>Loading...</div>}>
              <AppRoutes />
            </Suspense>
          </Providers>
        </PreferenceProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
