import { StrictMode } from 'react'
import './i18n'
import { createRoot } from 'react-dom/client'
import 'remixicon/fonts/remixicon.css';
import './index.css'
import App from './App.tsx'
import ErroGeral from './components/feature/ErroGeral'
import { DURACAO_ABERTURA_MS, mostrarAbertura } from './abertura'
import { mostrarEsculpir } from './esculpir'
import { abertoPelaPlay } from './lib/testador'
import { aplicarMarca, marcaGuardada } from './lib/coach/profissionais'
import { aplicarContraste, aplicarLetra } from './lib/letra'
import { aplicarCor, aplicarTema } from './lib/tema'
import { abrirVersaoNova, haVersaoNova } from './lib/atualizar'

// guarda logo se abriu pelo app da Play: o sinal some quando o app se atualiza e recarrega sozinho
abertoPelaPlay()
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
async function conferirAtualizacao() {
  if (document.visibilityState !== 'visible' || /\/workout/.test(location.pathname)) return;
  if (await haVersaoNova()) await abrirVersaoNova();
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
// Logo esculpindo o corpo logo depois da KERNEX, voando para o canto do topo (src/esculpir.ts).
mostrarEsculpir(DURACAO_ABERTURA_MS - 300);

// Abriu o app: a bolinha do ícone some (25/12/2026).
const semBolinha = () => { if (!document.hidden) void (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => undefined); };
document.addEventListener('visibilitychange', semBolinha); semBolinha();
