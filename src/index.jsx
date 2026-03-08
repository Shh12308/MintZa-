import React from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import { ThemeProvider, createTheme } from '@mui/material/styles';

import MintZaHome from './pages/MintZaHome';

import './styles/global.css';
import 'tailwindcss/tailwind.css';

// Create theme
const theme = createTheme();

// Routes
const router = createBrowserRouter([
  { path: '/', element: <MintZaHome /> },
]);

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>
  </React.StrictMode>
);
