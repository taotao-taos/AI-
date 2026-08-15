import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import AgentApp from './AgentApp.tsx';
import './index.css';
import '@joysupport/ui/styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AgentApp />
  </StrictMode>,
);
