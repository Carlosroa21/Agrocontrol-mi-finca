import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

try {
  if ('serviceWorker' in navigator) {
    registerSW({ immediate: true });
  }
} catch (err) {
  console.warn('Service Worker no disponible en este contexto:', err);
}

const rootElement = document.getElementById('root');
if (rootElement) {
  try {
    createRoot(rootElement).render(<App />);
  } catch (err) {
    rootElement.innerHTML =
      '<div style="padding:24px;font-family:sans-serif;color:#0f172a"><h2>Error al iniciar AgroControl</h2><p>Por favor recarga la página o ábrela en Google Chrome o Safari.</p></div>';
    console.error('Error fatal al montar AgroControl:', err);
  }
}
