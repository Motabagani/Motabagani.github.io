// Standalone entry for the Rafeeq mobile app (Capacitor wraps the build of this).
// The portfolio mounts <RafeeqApp /> at /en/rafeeq; here it is the whole app,
// booting at path "/". A global flag lets the app hide portfolio-only affordances
// (e.g. the "Back to portfolio" link) when it runs as a standalone app.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import '../src/App.css'; // provides the shared .haa* styles the feedback bubble uses
import RafeeqApp from '../src/rafeeq/App.jsx';

window.__RAFEEQ_STANDALONE__ = true;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RafeeqApp />
  </StrictMode>,
);
