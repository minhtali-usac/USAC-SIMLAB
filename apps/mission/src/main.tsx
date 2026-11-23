import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@usac/ui-kit/styles.css';
import './styles/mission.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
