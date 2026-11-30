import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import LicenseGuard from './licensing/LicenseGuard';
import './styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LicenseGuard>
      <App />
    </LicenseGuard>
  </React.StrictMode>
);