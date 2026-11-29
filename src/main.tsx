import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './styles/fonts';
import './index.css';
import { applyStudioThemeToRoot, loadStudioTheme } from './utils/studioTheme';

applyStudioThemeToRoot(loadStudioTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
