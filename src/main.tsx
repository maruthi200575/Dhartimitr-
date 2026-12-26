import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // Clear any previously cached dev service worker so live preview always shows fresh UI changes
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) {
          void reg.unregister();
        }
      })
      .catch(() => {});
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            void caches.delete(key);
          }
        })
        .catch(() => {});
    }
  } else {
    try {
      registerSW({
        immediate: true,
        onRegisterError() {
          // Ignore service worker registration failures in restricted Android WebViews
        },
      });
    } catch {
      // Ignore synchronous registration issues
    }
  }
}

createRoot(document.getElementById('root')!).render(<App />);
