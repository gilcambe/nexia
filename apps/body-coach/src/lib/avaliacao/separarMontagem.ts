// Quantas fotos existem dentro da imagem? (25/12/2026) Junta três pistas: divisórias, emendas e gente.
// Uma emenda fraca (porta, parede) só vira corte quando há um corpo inteiro de cada lado: assim a montagem 2×2
// colada se separa e uma foto normal nunca é cortada ao meio. Tudo no próprio aparelho.
import { separarPessoas } from '@/lib/anguloFoto';
import { melhorEmenda, separarFotos, type Caixa, type Pixels } from '@/lib/separarFotos';
import { P, type Ponto } from './postura';

type Achar = (c: Caixa) => Promise<Ponto[][]>;

/** O corpo cabe neste pedaço? (cabeça, ombros e quadril dentro dele e num tamanho de gente) */
export function corpoInteiro(p: Ponto[]): boolean {
  const l = [P.nariz, P.ombroE, P.ombroD, P.quadrilE, P.quadrilD].map((i) => p[i]);
  if (l.some((x) => !x || x.x < -0.03 || x.x > 1.03 || x.y < -0.02 || x.y > 1.02)) return false;
  const ombro = (l[1].y + l[2].y) / 2; const quadril = (l[3].y + l[4].y) / 2;
  const joelho = ((p[P.joelhoE]?.y ?? 9) + (p[P.joelhoD]?.y ?? 9)) / 2;
  return quadril - ombro > 0.1 && l[0].y < ombro && joelho > quadril && joelho < 1.05 && l.filter((x) => (x.visibility ?? 1) > 0.5).length >= 3;
}

/** Foto cortada na cintura: cabeça e ombros dentro do pedaço. Só vale quando a emenda já é clara. */
export const meioCorpo = (p: Ponto[]) => [P.nariz, P.ombroE, P.ombroD].every((i) => p[i] && p[i].x > -0.05 && p[i].x < 1.05 && p[i].y > -0.02 && p[i].y < 0.75 && (p[i].visibility ?? 1) > 0.5);
// Foto de gente em pé nunca é uma tira: cortes que deixam pedaço deitado ou fino demais são falsos.
const formatoDeFoto = (c: Caixa) => c.w / c.h <= 1.5 && c.w / c.h >= 0.25;

async function dividirCaixa(px: Pixels, c: Caixa, achar: Achar, nivel = 0): Promise<Caixa[]> {
  if (nivel > 3) return [c];
  const opcoes = (['y', 'x'] as const).map((eixo) => ({ eixo, ...melhorEmenda(px, c, eixo) })).filter((o) => o.forca >= 0.3).sort((a, b) => b.forca - a.forca);
  for (const o of opcoes) {
    const partes: Caixa[] = o.eixo === 'x'
      ? [{ ...c, w: o.em - c.x }, { ...c, x: o.em, w: c.x + c.w - o.em }]
      : [{ ...c, h: o.em - c.y }, { ...c, y: o.em, h: c.y + c.h - o.em }];
    if (o.forca < 0.9) { // de ponta a ponta é emenda mesmo; abaixo disso, só com gente dos dois lados
      const serve = o.forca >= 0.55 ? (p: Ponto[]) => corpoInteiro(p) || meioCorpo(p) : corpoInteiro;
      const gente = [(await achar(partes[0])).filter(serve).length, (await achar(partes[1])).filter(serve).length];
      // Uma linha de fotos pode ser larga, desde que tenha uma pessoa para cada foto.
      if (!partes.every((p, i) => gente[i] > 0 && formatoDeFoto({ ...p, w: p.w / gente[i] }))) continue;
    }
    const out: Caixa[] = [];
    for (const p of partes) out.push(...(await dividirCaixa(px, p, achar, nivel + 1)));
    return out;
  }
  return [c];
}

const telaDe = (img: HTMLImageElement, c: Caixa, maxLado: number) => {
  const e = Math.min(1, maxLado / Math.max(c.w, c.h)); const k = document.createElement('canvas');
  k.width = Math.max(1, Math.round(c.w * e)); k.height = Math.max(1, Math.round(c.h * e));
  k.getContext('2d', { willReadFrequently: true })!.drawImage(img, c.x, c.y, c.w, c.h, 0, 0, k.width, k.height);
  return k;
};

/** Caixas (em pixels da imagem) de cada foto. Sem internet para o detector, usa só as divisórias e `conferido` é falso. */
export async function fotosDaImagem(img: HTMLImageElement): Promise<{ caixas: Caixa[]; conferido: boolean }> {
  const tudo = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  const k = telaDe(img, tudo, Math.max(640, (640 * tudo.h) / tudo.w)); const esc = k.width / tudo.w;
  const px = k.getContext('2d')!.getImageData(0, 0, k.width, k.height);
  const real = (c: Caixa): Caixa => ({ x: Math.round(c.x / esc), y: Math.round(c.y / esc), w: Math.round(c.w / esc), h: Math.round(c.h / esc) });
  const claras = separarFotos(px); const base = claras.length ? claras : [{ x: 0, y: 0, w: k.width, h: k.height }];
  try {
    const { pessoasDaImagem } = await import('./posturaDetector');
    const achar: Achar = (c) => pessoasDaImagem(telaDe(img, real(c), 900));
    // Porta escura ou parede branca também parecem divisória: só valem com gente em pelo menos dois pedaços.
    let comGente = base.length < 2 ? 2 : 0;
    for (const c of base) { if (comGente >= 2) break; if ((await achar(c)).some((p) => corpoInteiro(p) || meioCorpo(p))) comGente += 1; }
    const partida = comGente >= 2 ? base : [{ x: 0, y: 0, w: k.width, h: k.height }];
    const out: Caixa[] = [];
    for (const c of partida) for (const d of await dividirCaixa(px, c, achar)) out.push(...(d.w / d.h > 0.75 ? separarPessoas(await achar(d), d) : [d]));
    return { caixas: out.slice(0, 24).map(real), conferido: true };
  } catch { return { caixas: base.map(real), conferido: false }; }
}
