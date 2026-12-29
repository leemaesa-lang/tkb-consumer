import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { initInstallPrompt } from './services/installPrompt';

initInstallPrompt();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
