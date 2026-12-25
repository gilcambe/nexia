// Separa uma montagem (várias fotos numa imagem só) nas fotos de dentro. Primeiro corta nas faixas brancas; depois,
// onde duas fotos estão coladas, procura a linha vertical em que a imagem muda de repente. Puro: recebe os pixels.
export interface Pixels { data: Uint8ClampedArray; width: number; height: number }
export interface Caixa { x: number; y: number; w: number; h: number }

const BRANCO = 243;
const PRETO = 14;
function vazios(p: Pixels, c: Caixa, eixo: 'x' | 'y', preto: boolean): boolean[] {
  const n = eixo === 'x' ? c.w : c.h; const m = eixo === 'x' ? c.h : c.w;
  return Array.from({ length: n }, (_, i) => {
    let fora = 0;
    for (let j = 0; j < m; j += 1) {
      const x = c.x + (eixo === 'x' ? i : j); const y = c.y + (eixo === 'x' ? j : i);
      const k = (y * p.width + x) * 4;
      if (preto ? Math.max(p.data[k], p.data[k + 1], p.data[k + 2]) > PRETO : Math.min(p.data[k], p.data[k + 1], p.data[k + 2]) < BRANCO) fora += 1;
    }
    return fora < m * 0.02;
  });
}
function faixas(v: boolean[], minVazio: number): [number, number][] {
  const out: [number, number][] = []; let ini = -1; let branco = 0;
  for (let i = 0; i <= v.length; i += 1) {
    if (i < v.length && !v[i]) { if (ini < 0) ini = i; branco = 0; } else if (ini >= 0) { branco += 1; if (branco >= minVazio || i === v.length) { out.push([ini, i - branco + 1]); ini = -1; branco = 0; } }
  }
  return out;
}
function cortarFaixas(p: Pixels, c: Caixa, preto: boolean, nivel = 0): Caixa[] {
  if (nivel > 5) return [c];
  const min = Math.max(2, Math.round(p.width * 0.006));
  for (const eixo of ['y', 'x'] as const) {
    const f = faixas(vazios(p, c, eixo, preto), min).filter(([a, b]) => b - a > (eixo === 'x' ? p.width : p.height) * 0.05);
    const inteiro = f.length === 1 && f[0][1] - f[0][0] >= (eixo === 'x' ? c.w : c.h) - 1;
    if (!f.length || inteiro) continue;
    return f.flatMap(([a, b]) => cortarFaixas(p, eixo === 'x' ? { ...c, x: c.x + a, w: b - a } : { ...c, y: c.y + a, h: b - a }, preto, nivel + 1));
  }
  return [c];
}
// Fração das linhas em que a cor muda muito entre a coluna x-1 e a coluna x+1.
function emenda(p: Pixels, c: Caixa, x: number): number {
  let n = 0;
  for (let y = c.y; y < c.y + c.h; y += 1) {
    const a = (y * p.width + x - 1) * 4; const b = (y * p.width + x + 1) * 4;
    if (Math.abs(p.data[a] - p.data[b]) + Math.abs(p.data[a + 1] - p.data[b + 1]) + Math.abs(p.data[a + 2] - p.data[b + 2]) > 45) n += 1;
  }
  return n / c.h;
}
/** A linha reta (em pé ou deitada) onde a imagem mais muda, e em que fração do comprimento ela muda. */
export function melhorEmenda(p: Pixels, c: Caixa, eixo: 'x' | 'y'): { em: number; forca: number } {
  if (eixo === 'x') {
    let m = { em: 0, forca: 0 };
    for (let x = c.x + Math.round(c.w * 0.2); x < c.x + c.w * 0.8; x += 1) { const v = emenda(p, c, x); if (v > m.forca) m = { em: x, forca: v }; }
    return m;
  }
  let m = { em: 0, forca: 0 };
  for (let y = c.y + Math.round(c.h * 0.2); y < c.y + c.h * 0.8; y += 1) {
    let n = 0;
    for (let x = c.x; x < c.x + c.w; x += 1) {
      const a = ((y - 1) * p.width + x) * 4; const b = ((y + 1) * p.width + x) * 4;
      if (Math.abs(p.data[a] - p.data[b]) + Math.abs(p.data[a + 1] - p.data[b + 1]) + Math.abs(p.data[a + 2] - p.data[b + 2]) > 45) n += 1;
    }
    if (n / c.w > m.forca) m = { em: y, forca: n / c.w };
  }
  return m;
}
function cortarEmendas(p: Pixels, c: Caixa): Caixa[] {
  if (c.w / c.h < 0.62) return [c]; // já tem formato de uma foto em pé
  const min = Math.round(c.h * 0.25);
  let melhor = { x: 0, v: 0 };
  for (let x = c.x + min; x < c.x + c.w - min; x += 1) { const v = emenda(p, c, x); if (v > melhor.v) melhor = { x, v }; }
  if (melhor.v < 0.6) return [c];
  return [...cortarEmendas(p, { ...c, w: melhor.x - c.x }), ...cortarEmendas(p, { ...c, x: melhor.x, w: c.x + c.w - melhor.x })];
}
/** Caixas das fotos, em blocos (mesma pose, datas diferentes) e da esquerda para a direita. */
export function separarFotos(p: Pixels): Caixa[] {
  const tudo = { x: 0, y: 0, w: p.width, h: p.height };
  const claras = cortarFaixas(p, tudo, false);
  return (claras.length > 1 ? claras : cortarFaixas(p, tudo, true).flatMap((c) => cortarFaixas(p, c, false))).filter((c) => c.h > p.height * 0.12 && c.w > p.width * 0.05).flatMap((c) => cortarEmendas(p, c));
}
export const dividir = (c: Caixa): Caixa[] => { const w = Math.floor(c.w / 2); return [{ ...c, w }, { ...c, x: c.x + w, w: c.w - w }]; };
