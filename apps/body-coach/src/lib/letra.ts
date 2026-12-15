// Tamanho da letra do app inteiro (escolha de cada pessoa, guardada no celular). Muda a base do rem:
// textos, botões e espaços crescem juntos, sem quebrar o layout.
export type TamanhoLetra = 'normal' | 'grande' | 'enorme';
export const TAMANHOS: { id: TamanhoLetra; nome: string; pct: number }[] = [
  { id: 'normal', nome: 'Normal', pct: 100 },
  { id: 'grande', nome: 'Grande', pct: 112.5 },
  { id: 'enorme', nome: 'Muito grande', pct: 125 },
];
const CHAVE = 'bc_letra';

export function letraGuardada(): TamanhoLetra {
  try { const v = localStorage.getItem(CHAVE); return TAMANHOS.some((t) => t.id === v) ? (v as TamanhoLetra) : 'normal'; } catch { return 'normal'; }
}

export function aplicarLetra(t: TamanhoLetra = letraGuardada()): void {
  const pct = TAMANHOS.find((x) => x.id === t)?.pct ?? 100;
  document.documentElement.style.fontSize = pct === 100 ? '' : `${pct}%`;
}

export function definirLetra(t: TamanhoLetra): void {
  try { localStorage.setItem(CHAVE, t); } catch { /* sem armazenamento */ }
  aplicarLetra(t);
}

// Alto contraste (15/12/2026): textos e bordas mais fortes para quem enxerga pouco ou treina no sol.
// Liga uma classe no <html>; o estilo fica em index.css. Guardado no celular.
const CHAVE_CONTRASTE = 'bc_contraste';
export function contrasteGuardado(): boolean {
  try { return localStorage.getItem(CHAVE_CONTRASTE) === '1'; } catch { return false; }
}
export function aplicarContraste(ligado: boolean = contrasteGuardado()): void {
  document.documentElement.classList.toggle('alto-contraste', ligado);
}
export function definirContraste(ligado: boolean): void {
  try { localStorage.setItem(CHAVE_CONTRASTE, ligado ? '1' : '0'); } catch { /* sem armazenamento */ }
  aplicarContraste(ligado);
}
