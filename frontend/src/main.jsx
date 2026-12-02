import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ui/ErrorBoundary';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary
      title="CivicPulse Application Error"
      description="An unexpected error prevented the application from loading. Click below to reload."
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
