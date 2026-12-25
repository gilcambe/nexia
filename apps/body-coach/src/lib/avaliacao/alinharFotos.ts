// Antes e depois do mesmo tamanho (25/12/2026): usa os ombros e o quadril das duas fotos para mostrar o mesmo
// pedaço do corpo, na mesma escala. Assim a diferença que aparece é do corpo, não da distância da câmera.
import { P, type Ponto } from './postura.ts';

export interface Medida { largura: number; altura: number; pontos: Ponto[] | null }
export interface Janela { x: number; y: number; w: number; h: number }
const NO_MINIMO = 2.2; // altura mínima em troncos: da cabeça à coxa

function corpo(m: Medida): { cx: number; cy: number; t: number } | null {
  const p = m.pontos; if (!p) return null;
  const [oe, od, qe, qd] = [P.ombroE, P.ombroD, P.quadrilE, P.quadrilD].map((i) => p[i]);
  if (!oe || !od || !qe || !qd) return null;
  const ox = ((oe.x + od.x) / 2) * m.largura; const oy = ((oe.y + od.y) / 2) * m.altura; const qx = ((qe.x + qd.x) / 2) * m.largura; const qy = ((qe.y + qd.y) / 2) * m.altura;
  const t = qy - oy;
  return t > m.altura * 0.08 ? { cx: (ox + qx) / 2, cy: oy, t } : null;
}

/** O maior pedaço que existe nas duas fotos, medido em troncos a partir dos ombros. null = não dá para alinhar. */
export function janelas(a: Medida, b: Medida): [Janela, Janela] | null {
  const ca = corpo(a); const cb = corpo(b);
  if (!ca || !cb) return null;
  const lados = [[a, ca], [b, cb]] as const;
  const menor = (f: (m: Medida, c: { cx: number; cy: number; t: number }) => number) => Math.min(...lados.map(([m, c]) => f(m, c)));
  const lado = Math.min(menor((_m, c) => c.cx / c.t), menor((m, c) => (m.largura - c.cx) / c.t), 1.6);
  const cima = Math.min(menor((_m, c) => c.cy / c.t), 0.95); const baixo = Math.min(menor((m, c) => (m.altura - c.cy) / c.t), 3.4);
  if (lado < 0.55 || cima + baixo < NO_MINIMO) return null;
  return [ca, cb].map((c) => ({ x: c.cx - lado * c.t, y: c.cy - cima * c.t, w: 2 * lado * c.t, h: (cima + baixo) * c.t })) as [Janela, Janela];
}

const guardadas = new Map<string, Promise<[string, string] | null>>();
/** As duas fotos já recortadas iguais, ou null (a tela mostra as originais inteiras). */
export function alinharFotos(a: string, b: string): Promise<[string, string] | null> {
  const chave = `${a.length}:${a.slice(-80)}|${b.length}:${b.slice(-80)}`;
  let r = guardadas.get(chave);
  if (!r) {
    r = (async () => {
      const { pontosDaFoto } = await import('./posturaDetector.ts');
      const [ma, mb] = [await pontosDaFoto(a), await pontosDaFoto(b)];
      const js = janelas(ma, mb);
      if (!js) return null;
      const abrir = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const H = 1000; const W = Math.round((H * js[0].w) / js[0].h);
      const cortar = async (src: string, j: Janela) => {
        const img = await abrir(src); const c = document.createElement('canvas'); c.width = W; c.height = H;
        c.getContext('2d')!.drawImage(img, j.x, j.y, j.w, j.h, 0, 0, W, H);
        return c.toDataURL('image/jpeg', 0.88);
      };
      return [await cortar(a, js[0]), await cortar(b, js[1])] as [string, string];
    })().catch(() => { guardadas.delete(chave); return null; });
    guardadas.set(chave, r);
  }
  return r;
}
