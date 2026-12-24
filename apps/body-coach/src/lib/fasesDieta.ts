// O que mudou no corpo em cada fase da dieta (rodízio): compara a primeira e a última medida dentro de cada fase.
import { hojeNoCiclo, nomeDaDieta, type CicloDieta } from './cicloDieta';
export interface Medida { data: string; peso?: number; gordura_pct?: number; cintura?: number }
export interface Fase { nome: string; de: string; ate: string; peso: number | null; gordura: number | null; cintura: number | null }
const mais = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export function fasesDaDieta(c: CicloDieta, medidas: Medida[], hoje: string, max = 6): Fase[] {
  const out: Fase[] = [];
  const total = c.dietas.reduce((s, d) => s + d.semanas * 7, 0);
  if (!total) return [];
  for (let de = c.inicio, i = 0; de <= hoje && i < 200; i += 1) {
    const h = hojeNoCiclo(c, de); const ate = mais(h.trocaEm, -1);
    // Uma medida até 3 dias antes da fase serve de ponto de partida.
    const l = medidas.filter((m) => m.data >= mais(de, -3) && m.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
    const dif = (k: 'peso' | 'gordura_pct' | 'cintura') => { const v = l.filter((m) => Number.isFinite(m[k])); return v.length > 1 && v[0].data !== v[v.length - 1].data ? Math.round((v[v.length - 1][k]! - v[0][k]!) * 10) / 10 : null; };
    out.push({ nome: nomeDaDieta(c.dietas[h.indice].plano), de, ate: ate > hoje ? hoje : ate, peso: dif('peso'), gordura: dif('gordura_pct'), cintura: dif('cintura') });
    de = h.trocaEm;
  }
  return out.slice(-max).reverse();
}
