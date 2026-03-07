// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// Pages

import MintZaHome from './pages/MintZaHome';

// Global CSS
import './styles/global.css'; // your custom global CSS
import 'tailwindcss/tailwind.css'; // tailwind styles (if using tailwind)

// Define routes
const router = createBrowserRouter([
  { path: '/', element: <MintZaHome /> },
]);

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
