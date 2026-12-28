// Abertura do Body Coach (22/12/2026, ideia e imagens do dono, geradas no ChatGPT): logo depois da vinheta
// KERNEX, a escultura de argila quebra a própria gordura a marteladas: 5 quadros (public/abertura/m1..m5 ou
// f1..f5), um a cada batida, com lascas voando e a tela tremendo de leve. No fim o atleta encolhe e voa para
// o logo do topo (data-logo-alvo) enquanto o app aparece. ~2,2 s, uma vez por sessão, um toque pula,
// e quem pediu menos animação não vê. Homem ou mulher pelo perfil (bc_sexo, gravado no AppShell).
export const QUADROS = 5;
export const BATIDA_MS = 300;

export function sexoGuardado(): 'm' | 'f' {
  try { return localStorage.getItem('bc_sexo') === 'f' ? 'f' : 'm'; } catch { return 'm'; }
}

export function mostrarEsculpir(atraso = 0): void {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (sessionStorage.getItem('bc_esculpir')) return;
    sessionStorage.setItem('bc_esculpir', '1');
  } catch { return; }
  const s = sexoGuardado();
  const base = `${import.meta.env.BASE_URL}abertura/${s}`;
  // Baixa os quadros durante a vinheta KERNEX; se não chegarem a tempo, a abertura do Body Coach não aparece.
  const imgs = Array.from({ length: QUADROS }, (_, i) => { const im = new Image(); im.src = `${base}${i + 1}.webp`; im.decoding = 'async'; return im; });
  const prontos = Promise.all(imgs.map((im) => (im.complete ? Promise.resolve() : new Promise<void>((ok, erro) => { im.onload = () => ok(); im.onerror = () => erro(); }))));
  const limite = new Promise<never>((_, erro) => setTimeout(() => erro(new Error('lento')), atraso + 700));
  Promise.race([prontos, limite]).then(() => setTimeout(() => iniciar(imgs), Math.max(0, atraso))).catch(() => undefined);
}

function iniciar(imgs: HTMLImageElement[]): void {
  const el = document.createElement('div');
  el.id = 'bc-esculpir';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:#1a1716;cursor:pointer;transition:background-color .45s ease';
  const alto = Math.min(window.innerHeight * 0.72, 560);
  const largo = Math.round(alto * (360 / 541));
  el.innerHTML =
    `<div id="bc-esc-caixa" style="position:relative;width:${largo}px;height:${alto}px;transition:transform .5s cubic-bezier(.6,0,.2,1),border-radius .5s;overflow:hidden;border-radius:18px;box-shadow:0 0 80px rgba(249,115,22,.25)">` +
    imgs.map((im, i) => `<img src="${im.src}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:${i === 0 ? 1 : 0};transition:opacity .12s linear">`).join('') +
    '<div id="bc-esc-brilho" style="position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,rgba(255,180,110,.45),transparent 60%);opacity:0;transition:opacity .25s"></div>' +
    '</div><div id="bc-esc-lascas" style="position:absolute;inset:0;pointer-events:none"></div>';
  const st = document.createElement('style');
  st.textContent =
    '.bc-treme{animation:bc-treme .16s ease-out}' +
    '@keyframes bc-treme{0%{translate:0 0}30%{translate:-4px 2px}60%{translate:3px -2px}100%{translate:0 0}}' +
    '.bc-lasca{position:absolute;border-radius:2px;animation:bc-lasca .65s cubic-bezier(.2,.6,.4,1) forwards}' +
    '@keyframes bc-lasca{from{opacity:1;transform:translate(0,0) rotate(0)}to{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--r))}}';
  document.head.appendChild(st);
  document.body.appendChild(el);

  const caixa = el.querySelector('#bc-esc-caixa') as HTMLElement;
  const fotos = [...caixa.querySelectorAll('img')] as HTMLImageElement[];
  const lascas = el.querySelector('#bc-esc-lascas') as HTMLElement;
  const timers: number[] = [];

  // Lascas de argila saindo da cintura/coxa (onde o cinzel bate), para os lados e para baixo.
  const lascar = () => {
    const r = caixa.getBoundingClientRect();
    const cx = r.left + r.width * 0.62, cy = r.top + r.height * 0.45;
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('i');
      const t = 4 + Math.random() * 9;
      const lado = Math.random() < 0.7 ? 1 : -1;
      p.className = 'bc-lasca';
      p.style.cssText = `left:${cx + (Math.random() - 0.5) * 30}px;top:${cy + (Math.random() - 0.5) * 60}px;width:${t}px;height:${t * (0.6 + Math.random() * 0.5)}px;background:${['#c2410c', '#ea580c', '#9a3412', '#f97316'][i % 4]}`;
      p.style.setProperty('--dx', `${lado * (30 + Math.random() * 110)}px`);
      p.style.setProperty('--dy', `${40 + Math.random() * 180}px`);
      p.style.setProperty('--r', `${Math.random() * 540}deg`);
      lascas.appendChild(p);
      timers.push(window.setTimeout(() => p.remove(), 700));
    }
  };
  const bater = (k: number) => {
    caixa.classList.remove('bc-treme'); void caixa.offsetWidth; caixa.classList.add('bc-treme');
    lascar();
    if (fotos[k]) { fotos[k].style.opacity = '1'; timers.push(window.setTimeout(() => { if (fotos[k - 1]) fotos[k - 1].style.opacity = '0'; }, 130)); }
  };
  for (let k = 1; k < QUADROS; k++) timers.push(window.setTimeout(() => bater(k), 220 + (k - 1) * BATIDA_MS));
  const fimBatidas = 220 + (QUADROS - 2) * BATIDA_MS;
  timers.push(window.setTimeout(() => { (el.querySelector('#bc-esc-brilho') as HTMLElement).style.opacity = '1'; }, fimBatidas + 150));
  timers.push(window.setTimeout(() => { (el.querySelector('#bc-esc-brilho') as HTMLElement).style.opacity = '0'; }, fimBatidas + 420));

  // Voa até o logo do topo; sem lugar visível na tela, só some.
  const voar = () => {
    const alvo = [...document.querySelectorAll('[data-logo-alvo]')].find((a) => (a as HTMLElement).offsetParent !== null) as HTMLElement | undefined;
    el.style.backgroundColor = 'rgba(26,23,22,0)';
    el.style.pointerEvents = 'none';
    if (alvo) {
      const a = alvo.getBoundingClientRect(), c = caixa.getBoundingClientRect();
      // Mira no rosto/peito (parte de cima do quadro), que é o recorte do logo.
      const esc = a.width / c.width;
      caixa.style.transformOrigin = '50% 0';
      caixa.style.borderRadius = '60px';
      caixa.style.transform = `translate(${a.left + a.width / 2 - (c.left + c.width / 2)}px, ${a.top - c.top}px) scale(${esc})`;
      caixa.style.opacity = '1';
      timers.push(window.setTimeout(() => { caixa.style.transition = 'opacity .15s'; caixa.style.opacity = '0'; }, 430));
    } else {
      caixa.style.transition = 'opacity .35s ease, transform .35s ease';
      caixa.style.opacity = '0'; caixa.style.transform = 'scale(.9)';
    }
    timers.push(window.setTimeout(fim, 600));
  };
  const fim = () => { timers.forEach(clearTimeout); el.remove(); st.remove(); };
  timers.push(window.setTimeout(voar, fimBatidas + 520));
  el.addEventListener('click', fim);
}
