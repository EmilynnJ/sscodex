import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { SoulSeerAuthProvider } from './auth';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SoulSeerAuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </SoulSeerAuthProvider>
  </React.StrictMode>
);
