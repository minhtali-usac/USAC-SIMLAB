import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setAssetBase } from '@usac/ui-kit';
import '@usac/ui-kit/styles.css';
import './styles/global.css';
import { App } from './App';
import { registerServiceWorker } from './lib/serviceWorker';

setAssetBase('./');
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerServiceWorker();
