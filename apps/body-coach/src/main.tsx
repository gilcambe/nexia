import { StrictMode } from 'react'
import './i18n'
import { createRoot } from 'react-dom/client'
import 'remixicon/fonts/remixicon.css';
import './index.css'
import App from './App.tsx'
import ErroGeral from './components/feature/ErroGeral'
import { mostrarAbertura } from './abertura'
import { aplicarMarca, marcaGuardada } from './lib/coach/profissionais'
import { aplicarContraste, aplicarLetra } from './lib/letra'
import { aplicarCor, aplicarTema } from './lib/tema'

// abre já com a cor do coach (a marca guardada da última vez), sem piscar o laranja padrão
aplicarMarca(marcaGuardada())
// e com o tamanho de letra escolhido no Perfil
aplicarLetra()
aplicarContraste()
// e com o modo claro/escuro escolhido no Perfil
aplicarTema()
aplicarCor()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErroGeral>
      <App />
    </ErroGeral>
  </StrictMode>,
)

// Atualização automática: ao abrir o app, ao voltar para ele, ao trocar de tela e a cada 2 minutos, vê se saiu versão nova
// (comparando o arquivo principal do index.html). Se saiu, recarrega sozinho; no meio do treino espera sair da tela.
const arquivoAtual = Array.from(document.scripts).map((sc) => sc.src).find((u) => /\/assets\/index-[^/]+\.js/.test(u));
async function haVersaoNova(): Promise<boolean> {
  if (!arquivoAtual) return false;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}index.html?v=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return false;
    const m = /\/assets\/index-[^"'/]+\.js/.exec(await r.text());
    return !!m && !arquivoAtual.endsWith(m[0]);
  } catch { return false; }
}
async function conferirAtualizacao() {
  if (document.visibilityState !== 'visible' || /\/workout/.test(location.pathname)) return;
  if (await haVersaoNova()) {
    try { const regs = await navigator.serviceWorker?.getRegistrations(); await Promise.all((regs ?? []).map((g) => g.update())); } catch { /* sem SW */ }
    location.reload();
  }
}

if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' }).catch(() => {});
    void conferirAtualizacao();
    setInterval(() => { void conferirAtualizacao(); }, 2 * 60 * 1000);
    // Saiu do treino para outra tela: confere na hora (no treino a conferência fica parada).
    let ultimaTela = location.pathname;
    setInterval(() => {
      if (location.pathname !== ultimaTela) { ultimaTela = location.pathname; void conferirAtualizacao(); }
    }, 1500);
  });
  document.addEventListener('visibilitychange', () => { void conferirAtualizacao(); });
}

// Abertura NEXIA (assinatura da marca): ~3 s, uma vez a cada abertura do app. Ver src/abertura.ts.
mostrarAbertura();
