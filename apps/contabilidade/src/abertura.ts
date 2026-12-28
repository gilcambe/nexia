// Abertura KERNEX (assinatura da marca): ~2,2 s, uma vez por abertura do app.
// Regra do dono: todo produto KERNEX abre com a apresentação da marca.
const K_SVG = `<svg viewBox="0 0 230 195" width="78" aria-hidden="true"><defs><linearGradient id="ka" x2=".6" y2="1"><stop stop-color="#12c8ff"/><stop offset="1" stop-color="#0a55ff"/></linearGradient><linearGradient id="kb" x2="1" y2="1"><stop stop-color="#5b46ff"/><stop offset="1" stop-color="#b13cff"/></linearGradient></defs><path fill="url(#ka)" d="M0 0h50v92L146 0h80L24 195H0z"/><path fill="url(#kb)" d="m136 95-38 35 60 65h72z"/></svg>`;

export function mostrarAbertura(produto = 'Contabilidade') {
  if (typeof document === 'undefined') return;
  const o = document.createElement('div');
  o.setAttribute('role', 'presentation');
  o.style.cssText =
    'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;' +
    'background:radial-gradient(60% 50% at 50% 42%,#0b1b3a,#030a1c 75%);opacity:1;transition:opacity .5s ease;font-family:Inter,system-ui,sans-serif';
  o.innerHTML =
    `<div style="animation:kc-sobe .7s ease both">${K_SVG}</div>` +
    `<div style="color:#fff;font-weight:800;font-size:26px;letter-spacing:.04em">KERNEX</div>` +
    `<div style="color:#9fc0ff;font-weight:600;font-size:15px">${produto}</div>` +
    `<style>@keyframes kc-sobe{from{transform:translateY(14px) scale(.9);opacity:0}to{transform:none;opacity:1}}</style>`;
  document.body.appendChild(o);
  setTimeout(() => { o.style.opacity = '0'; }, 1700);
  setTimeout(() => { o.remove(); }, 2250);
}
