// Descobre o ângulo da foto (frente, costas, lados) e separa pessoas coladas numa montagem, pelos pontos do corpo.
// Puro: os pontos vêm do detector, que roda no próprio celular. Extensões .ts para rodar também nos testes do node.
import { P, type Ponto } from './avaliacao/postura.ts';
import type { Pose } from './avaliacao/dados.ts';
import type { Caixa } from './separarFotos.ts';

/** Ângulo provável, ou null quando não dá para saber. largura e altura em pixels. */
export function anguloDe(pts: Ponto[] | null | undefined, largura: number, altura: number): Pose | null {
  if (!pts?.length) return null;
  const [oe, od, qe, qd, nariz, re, rd] = [P.ombroE, P.ombroD, P.quadrilE, P.quadrilD, P.nariz, P.orelhaE, P.orelhaD].map((i) => pts[i]);
  if (!oe || !od || !qe || !qd || !nariz) return null;
  const tronco = Math.hypot(((oe.x + od.x - qe.x - qd.x) / 2) * largura, ((oe.y + od.y - qe.y - qd.y) / 2) * altura);
  if (!tronco) return null;
  // De lado os dois ombros ficam quase um em cima do outro.
  if ((Math.abs(oe.x - od.x) * largura) / tronco < 0.42) return nariz.x > (re.x + rd.x) / 2 ? 'direita' : 'esquerda';
  // De frente, o ombro esquerdo da pessoa aparece à direita da imagem.
  return oe.x > od.x ? 'frente' : 'costas';
}

/** Uma caixa por pessoa quando há duas ou mais, de tamanho parecido, na mesma imagem (linhas primeiro, depois colunas). */
export function separarPessoas(pessoas: Ponto[][], c: Caixa): Caixa[] {
  const l = pessoas.map((p) => {
    const xs = p.map((q) => q.x); const ys = p.map((q) => q.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: y1 - y0 };
  });
  const maior = Math.max(0, ...l.map((p) => p.h));
  const boas = l.filter((p) => p.h >= maior * 0.6);
  if (boas.length < 2) return [c];
  const cortes = (itens: typeof boas, eixo: 'x' | 'y') => {
    const o = [...itens].sort((a, b) => (eixo === 'x' ? a.cx - b.cx : a.cy - b.cy));
    const out: number[] = [];
    for (let i = 1; i < o.length; i += 1) {
      const [a, b] = [o[i - 1], o[i]];
      const [fim, ini, ca, cb] = eixo === 'x' ? [a.x1, b.x0, a.cx, b.cx] : [a.y1, b.y0, a.cy, b.cy];
      if (eixo === 'y' ? cb - ca > maior * 0.7 : cb - ca > 0.08) out.push((fim + ini) / 2);
    }
    return out;
  };
  const faixas = (v: number[]) => [0, ...v, 1].slice(0, -1).map((a, i) => [a, [...v, 1][i]] as const);
  const caixas = faixas(cortes(boas, 'y')).flatMap(([y0, y1]) => {
    const linha = boas.filter((p) => p.cy >= y0 && p.cy < y1);
    return faixas(cortes(linha, 'x')).map(([x0, x1]) => ({ x: Math.round(c.x + x0 * c.w), y: Math.round(c.y + y0 * c.h), w: Math.round((x1 - x0) * c.w), h: Math.round((y1 - y0) * c.h) }));
  });
  return caixas.every((k) => k.w > 20 && k.h > 20) ? caixas : [c];
}
