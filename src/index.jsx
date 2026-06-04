import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css'; // Comment this out if it still crashes

const container = document.getElementById('root');
const root = ReactDOM.createRoot(container);

// ❌ REMOVE any imports of 'api', 'socket', 'auth', or 'reportWebVitals' temporarily
window.onerror = function (message, source, lineno, colno, error) {
  document.body.innerHTML = `
    <div style="padding:20px;font-family:monospace;white-space:pre-wrap;color:red;">
      ${message}

      ${source}
      Line: ${lineno}
      Column: ${colno}

      ${error?.stack || ""}
    </div>
  `;
};

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
