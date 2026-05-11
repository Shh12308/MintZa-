import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css'; // Comment this out if it still crashes

const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);

// ❌ REMOVE any imports of 'api', 'socket', 'auth', or 'reportWebVitals' temporarily

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
