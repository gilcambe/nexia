import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ContaProvider } from './lib/conta';
import { mostrarAbertura } from './abertura';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ContaProvider>
      <App />
    </ContaProvider>
  </StrictMode>,
);

mostrarAbertura();
