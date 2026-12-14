import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { installStandaloneApiFallback } from './lib/standaloneApi.ts';

if (typeof window !== 'undefined') {
  (window as unknown as { __PASSMARK_BOOTED__?: boolean }).__PASSMARK_BOOTED__ = true;
}

installStandaloneApiFallback();

if (typeof window !== 'undefined' && window.location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(<App />);
