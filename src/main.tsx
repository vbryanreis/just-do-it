import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { flushSync, loadRaw } from './lib/persist';
import { hydrate } from './lib/store';
import { normalizeData } from './lib/validate';

async function boot() {
  const { data, warning } = await loadRaw();
  hydrate(normalizeData(data));
  // Garante que a última alteração vá para o disco ao fechar a janela.
  window.addEventListener('beforeunload', flushSync);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App startupWarning={warning} />
    </StrictMode>,
  );
}

boot().catch((err) => {
  document.getElementById('root')!.textContent = 'Não foi possível abrir o JUST DO IT: ' + String(err);
});
