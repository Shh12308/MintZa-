import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import MintZaHome from "./pages/MintZaHome";

// CONTEXT PROVIDERS
import { ThemeProvider } from "./context/ThemeContext";

import "./styles/global.css";
import "tailwindcss/tailwind.css";

const router = createBrowserRouter([
  { path: "/", element: <MintZaHome /> }
]);

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  </React.StrictMode>
);
