import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './styles/fonts';
import './index.css';
import { applyStudioThemeToRoot, loadStudioTheme } from './utils/studioTheme';
import { migrateLegacyStorageKeys } from './utils/storageKeys';
import { registerSW } from 'virtual:pwa-register';

migrateLegacyStorageKeys();
applyStudioThemeToRoot(loadStudioTheme());
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
