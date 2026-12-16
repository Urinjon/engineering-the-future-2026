import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/modules.css';
import './styles/refine.css';
import './styles/print.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support: register the generated service worker in production builds
// served over http(s). Skipped on file:// where service workers cannot run.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('[ETF] service worker not registered:', e.message));
  });
}
