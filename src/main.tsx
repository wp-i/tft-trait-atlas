import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Home from '@/app/page';
import '@/app/globals.css';

if (window.self !== window.top) {
  document.documentElement.classList.add('embedded-solver');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Home />
  </StrictMode>,
);
