import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import RefusedToConnect from './components/RefusedToConnect.tsx';
import { shouldRefuseConnection } from './utils/security.ts';

const refused = shouldRefuseConnection();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {refused ? (
      <RefusedToConnect />
    ) : (
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    )}
  </StrictMode>
);
