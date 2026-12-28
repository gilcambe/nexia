import { aplicarMarca, marcaGuardada } from './coach/profissionais';
// Modo escuro: escolha de cada pessoa, guardada no celular. "auto" segue o celular.
// Redesign 3 (09/12/2026): o padrão passou a ser o escuro premium; quem quiser claro escolhe em Perfil > Aparência.
export type Tema = 'claro' | 'escuro' | 'auto';
export const TEMAS: { id: Tema; nome: string; icone: string }[] = [
  { id: 'claro', nome: 'Claro', icone: 'ri-sun-line' },
  { id: 'escuro', nome: 'Escuro', icone: 'ri-moon-line' },
  { id: 'auto', nome: 'Igual ao celular', icone: 'ri-smartphone-line' },
];
// Chave nova no redesign 3: todo mundo começa no visual novo uma vez; depois vale a escolha de cada um.
const CHAVE = 'bc_tema_v3';

export function temaGuardado(): Tema {
  try { const v = localStorage.getItem(CHAVE); return TEMAS.some((t) => t.id === v) ? (v as Tema) : 'escuro'; } catch { return 'escuro'; }
}

export function escuroAgora(t: Tema = temaGuardado()): boolean {
  if (t === 'escuro') return true;
  if (t === 'auto') { try { return window.matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; } }
  return false;
}

let ouvindo = false;
export function aplicarTema(t: Tema = temaGuardado()): void {
  const escuro = escuroAgora(t);
  document.documentElement.classList.toggle('dark', escuro);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? '#0e1014' : '#f4f5f7');
  if (!ouvindo) {
    ouvindo = true;
    try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (temaGuardado() === 'auto') aplicarTema('auto'); }); } catch { /* navegador antigo */ }
  }
}

export function definirTema(t: Tema): void {
  try { localStorage.setItem(CHAVE, t); } catch { /* sem armazenamento */ }
  aplicarTema(t);
}

// Cor de destaque escolhida pela pessoa (14/12/2026). Muda só o tom (OKLCH): claridade e força iguais às do laranja.
export type CorDestaque = 'laranja' | 'azul' | 'verde' | 'roxo' | 'rosa' | 'vermelho';
export const CORES: { id: CorDestaque; nome: string; tom: number; amostra: string }[] = [
  { id: 'laranja', nome: 'Laranja', tom: 0, amostra: '#f97316' },
  { id: 'azul', nome: 'Azul', tom: 215, amostra: '#3b82f6' },
  { id: 'verde', nome: 'Verde', tom: 112, amostra: '#22c55e' },
  { id: 'roxo', nome: 'Roxo', tom: 262, amostra: '#8b5cf6' },
  { id: 'rosa', nome: 'Rosa', tom: 315, amostra: '#ec4899' },
  { id: 'vermelho', nome: 'Vermelho', tom: -15, amostra: '#ef4444' },
];
// Valores originais do laranja (index.css): [nível, claridade, força, tom].
const BASE: [number, number, number, number][] = [
  [50, 0.975, 0.025, 50], [100, 0.945, 0.055, 48], [200, 0.9, 0.095, 46], [300, 0.84, 0.14, 44], [400, 0.76, 0.18, 42], [500, 0.68, 0.205, 38],
  [600, 0.6, 0.2, 36], [700, 0.51, 0.175, 34], [800, 0.42, 0.145, 32], [900, 0.33, 0.11, 30], [950, 0.25, 0.08, 30],
];
const CHAVE_COR = 'bc_cor_destaque';
export function corGuardada(): CorDestaque {
  try { const v = localStorage.getItem(CHAVE_COR); return CORES.some((c) => c.id === v) ? (v as CorDestaque) : 'laranja'; } catch { return 'laranja'; }
}
export function valoresDaCor(cor: CorDestaque): Record<string, string> {
  const tom = CORES.find((c) => c.id === cor)?.tom ?? 0;
  return Object.fromEntries(BASE.map(([n, l, c, h]) => [`--primary-${n}`, `${l} ${c} ${(((h + tom) % 360) + 360) % 360}`]));
}
// "Laranja" = sem escolha própria: vale a cor da marca do coach (ou o laranja padrão). Outra cor vence a marca.
let ouvindoMarca = false;
export function aplicarCor(cor: CorDestaque = corGuardada()): void {
  if (cor !== 'laranja') {
    const s = document.documentElement.style;
    for (const [k, v] of Object.entries(valoresDaCor(cor))) s.setProperty(k, v);
  }
  if (!ouvindoMarca) {
    ouvindoMarca = true;
    // A marca do coach é reaplicada quando o perfil carrega: a escolha da pessoa volta por cima.
    window.addEventListener('bc-marca', () => { const c = corGuardada(); if (c !== 'laranja') aplicarCor(c); });
  }
}
export function definirCor(cor: CorDestaque): void {
  try { localStorage.setItem(CHAVE_COR, cor); } catch { /* sem armazenamento */ }
  if (cor === 'laranja') aplicarMarca(marcaGuardada());
  else aplicarCor(cor);
}
