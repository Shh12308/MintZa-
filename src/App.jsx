import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import Providers from "./Providers";
import { PreferencesProvider } from "./context/PreferencesContext";


const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
    
        <PreferencesProvider>
          <Providers>
            <Suspense fallback={<div>Loading...</div>}>
              <AppRoutes />
            </Suspense>
          </Providers>
        </PreferencesProvider>

    </BrowserRouter>
  );
}

export default App;
