
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { ThemeProvider } from './contexts/ThemeContext';
import { registerSW } from 'virtual:pwa-register';

// Automatically detect new deployments and refresh seamlessly when a new Service Worker takes over
if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let isRefreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || isRefreshing) return;
    isRefreshing = true;
    window.location.reload();
  });
}

// Recover cleanly if a user is mid-session during a deploy and a lazy chunk hash is replaced
window.addEventListener('vite:preloadError', () => {
  try {
    const key = 'fl_chunk_reload_at';
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last > 15000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const checkUpdate = () => {
      if (navigator.onLine) {
        registration.update().catch(() => {});
      }
    };

    // Check every 60s and whenever the user returns to the tab
    setInterval(checkUpdate, 60 * 1000);
    window.addEventListener('focus', checkUpdate);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkUpdate();
    });
  },
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
