import React, { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";

import Providers from "./Providers";

const AppRoutes = React.lazy(() => import("./routes/AppRoutes"));

function App() {
  return (
    <BrowserRouter>
      <Providers>
        <Suspense fallback={<div>Loading...</div>}>
          <AppRoutes />
        </Suspense>
      </Providers>
    </BrowserRouter>
  );
}

export default App;
