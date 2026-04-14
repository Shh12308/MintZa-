import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { UnifiedVideoProvider } from "./context/UnifiedVideoContext";

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <UnifiedVideoProvider>
      <App />
    </UnifiedVideoProvider>
  </React.StrictMode>
);
