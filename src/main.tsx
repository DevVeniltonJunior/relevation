import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { babyGender } from '@/config/environment';
import { GAME } from '@/config/game';
import { createProgressStore, getBrowserStorage } from '@/lib/storage/persistence';
import '@/styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App game={GAME} store={createProgressStore(GAME, getBrowserStorage())} gender={babyGender} />
  </StrictMode>,
);
