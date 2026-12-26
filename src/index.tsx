import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LookupProvider } from './context/LookupProvider';
import { SpeechProvider } from './context/SpeechProvider';
import { dictionaries } from './dictionaries';
import { startTiming } from './progress/activity';
import { migrateLegacyStorage } from './progress/migrateLegacyStorage';
import { moveSortedMarks } from './progress/moveSortedMarks';
import { applyTheme, loadTheme } from './settings';
import './index.css';

migrateLegacyStorage(dictionaries);
moveSortedMarks(dictionaries);
applyTheme(loadTheme());
startTiming();

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <SpeechProvider>
        <LookupProvider>
          <App />
        </LookupProvider>
      </SpeechProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
