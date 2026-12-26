import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker safely so restricted WebViews never crash on startup
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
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

createRoot(document.getElementById('root')!).render(<App />);
