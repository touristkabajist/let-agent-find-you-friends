// ABOUTME: Mounts the workbench page inside the i18n provider.

import { createRoot } from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from './i18n';
import './style.css';

const container = document.getElementById('root');
if (!container) throw new Error('APP_ROOT_MISSING');
createRoot(container).render(
  <I18nProvider>
    <App />
  </I18nProvider>,
);
