// GERADO por scripts/gerar-abertura-finance.cjs a partir de src/lib/abertura-nexia.ts. Não editar à mão.
(function () {
// Abertura Kernex (assinatura da marca, só nos apps): no máximo 2 s, fundo #060d1c (brand/kernex/cores.json).
// 1) o símbolo Kernex (hexágono com nós, de brand/kernex/simbolo.svg, desenhado inline) acende no centro;
// 2) as letras KERNEX chegam e se juntam; 3) a frase "Inteligência que resolve." e o nome do produto aparecem;
// 4) tudo se apaga num zoom suave. Uma vez por sessão (chave nexia_splash), sem som, um toque pula.
// Quem pediu menos animação vê a marca parada por 0,8 s.
// `produto` é o texto pequeno abaixo da frase (BODY COACH, CORTEX...).
// Cópias idênticas: apps/body-coach/src/abertura.ts e src/lib/abertura-nexia.ts (teste ABERTURA-SYNC).
const DURACAO_ABERTURA_MS = 2000;
const MARCA_ABERTURA = 'KERNEX';
const FRASE_ABERTURA = 'Inteligência que resolve.';

// Símbolo Kernex = o "K" oficial do site (site/assets/k.svg), desenhado inline, sem baixar arquivo.
const SIMBOLO_KERNEX_SVG =
  '<svg class="nx-n" width="96" height="96" viewBox="-20 -38 270 270" fill="none" aria-hidden="true">' +
  '<defs><linearGradient id="nxka" x2=".6" y2="1"><stop stop-color="#12c8ff"/><stop offset="1" stop-color="#0a55ff"/></linearGradient>' +
  '<linearGradient id="nxkb" x2="1" y2="1"><stop stop-color="#5b46ff"/><stop offset="1" stop-color="#b13cff"/></linearGradient></defs>' +
  '<path fill="url(#nxka)" d="M0 0h50v92L146 0h80L24 195H0z"/>' +
  '<path fill="url(#nxkb)" d="m136 95-38 35 60 65h72z"/>' +
  '</svg>';

// HTML da vinheta (separado para o teste conferir o que aparece na tela).
function htmlAbertura(produto = 'BODY COACH') {
  const letras = MARCA_ABERTURA.split('').map((l, i) => `<span class="nx-l" style="--i:${i - 2.5}">${l}</span>`).join('');
  return '<div class="nx-fundo"></div><div class="nx-centro">' +
    `<div class="nx-marca">${SIMBOLO_KERNEX_SVG}</div>` +
    `<div class="nx-nome">${letras}</div>` +
    `<div class="nx-frase">${FRASE_ABERTURA}</div>` +
    `<div class="nx-sub">${produto.replace(/[<>&]/g, '')}</div>` +
    '</div>';
}

function mostrarAbertura(produto = 'BODY COACH') {
  try {
    if (sessionStorage.getItem('nexia_splash')) return;
    sessionStorage.setItem('nexia_splash', '1');
  } catch { /* sem armazenamento: mostra mesmo assim */ }
  const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const SAIDA = 350;
  const DURACAO = calmo ? 800 : DURACAO_ABERTURA_MS - SAIDA; // com a saída, o total fica em 2 s

  const el = document.createElement('div');
  el.id = 'nexia-abertura';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position:fixed;inset:0;z-index:99999;overflow:hidden;background:#060d1c;cursor:pointer;transition:opacity ${SAIDA}ms ease,transform ${SAIDA}ms ease;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif`;
  el.innerHTML = htmlAbertura(produto);

  const st = document.createElement('style');
  const base =
    `.nx-centro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding-bottom:6vh}` +
    `.nx-nome{display:flex;font-weight:600;font-size:32px;letter-spacing:.32em;padding-left:.32em;color:#e2e8f2}` +
    `.nx-frase{font-size:13px;color:#2fd3c7;letter-spacing:.04em}` +
    `.nx-sub{font-size:11px;font-weight:600;letter-spacing:.5em;padding-left:.5em;color:#6b7d96}`;
  st.textContent = calmo
    ? base + `.nx-fundo{display:none}`
    : base +
      `.nx-fundo{position:absolute;inset:-20%;background:radial-gradient(circle at 50% 45%,rgba(29,95,208,.28) 0%,rgba(6,13,28,0) 40%);opacity:0;animation:nx-aparece .6s .1s ease-out forwards}` +
      `.nx-marca{opacity:0;transform:scale(1.4);filter:blur(8px);animation:nx-marca .55s .05s cubic-bezier(.16,1,.3,1) forwards}` +
      `.nx-n{display:block;filter:drop-shadow(0 0 18px rgba(47,211,199,.25))}` +
      `.nx-l{display:inline-block;opacity:0;transform:translateX(calc(var(--i) * 30px)) scale(1.2);filter:blur(6px);animation:nx-letra .5s .4s cubic-bezier(.16,1,.3,1) forwards}` +
      `.nx-frase,.nx-sub{opacity:0;animation:nx-aparece .4s .85s ease-out forwards}` +
      `@keyframes nx-aparece{to{opacity:1}}` +
      `@keyframes nx-marca{to{opacity:1;transform:none;filter:blur(0)}}` +
      `@keyframes nx-letra{to{opacity:1;transform:none;filter:blur(0)}}`;
  document.head.appendChild(st);
  document.body.appendChild(el);

  let saiu = false;
  const sair = () => {
    if (saiu) return;
    saiu = true;
    el.style.opacity = '0';
    el.style.transform = 'scale(1.04)';
    setTimeout(() => { el.remove(); st.remove(); }, SAIDA + 20);
  };
  el.addEventListener('click', sair);
  setTimeout(sair, DURACAO);
}

mostrarAbertura("FINANCE");
})();
