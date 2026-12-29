import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WeglotProvider } from '@weglot/translate-react/react';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import '@fontsource/noto-naskh-arabic/400.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WeglotProvider>
      <App />
    </WeglotProvider>
  </StrictMode>,
);
