import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import '@tabler/icons-webfont/dist/tabler-icons.min.css';
import './styles/style.css';
// NOTE: emr.css is imported by EmrRoute.tsx (route-level chunk) so the
// landing page bundle carries only style.css.

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
