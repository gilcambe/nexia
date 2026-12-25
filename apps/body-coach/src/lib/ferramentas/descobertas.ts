// O que funciona em você (25/12/2026): compara os dias da própria pessoa. Mostra só diferença clara e com dias suficientes.
// É associação, não prova: a tela diz isso.
import type { TreinoFeito } from './conquistas';
export interface Dia { data: string; sono?: number | null; energia?: number | null; estresse?: number | null; dor?: number | null }
export interface Descoberta { id: string; frase: string; detalhe: string; diferenca: number; dias: number }
const med = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const dp = (l: number[]) => { const m = med(l); return Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, l.length - 1)); };
const dataLocal = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Força do dia: cada exercício comparado com a média da própria pessoa naquele exercício (1 = média). */
export function forcaPorDia(treinos: TreinoFeito[]): { data: string; hora: number; forca: number }[] {
  const rm = (m: { weight: number; reps: number }) => m.weight * (1 + Math.min(12, m.reps) / 30); const por = new Map<string, number[]>();
  for (const t of treinos) for (const [n, m] of Object.entries(t.melhores ?? {})) if (m.weight > 0) por.set(n, [...(por.get(n) ?? []), rm(m)]);
  return treinos.flatMap((t) => { const l = Object.entries(t.melhores ?? {}).filter(([n, m]) => m.weight > 0 && (por.get(n)?.length ?? 0) >= 3).map(([n, m]) => rm(m) / med(por.get(n)!)); return l.length && t.done_at ? [{ data: dataLocal(t.done_at), hora: new Date(t.done_at).getHours(), forca: med(l) }] : []; });
}
function comparar(a: number[], b: number[], min = 5): number | null { if (a.length < min || b.length < min) return null; const d = med(a) - med(b); const erro = Math.sqrt(dp(a) ** 2 / a.length + dp(b) ** 2 / b.length); return Math.abs(d) > Math.max(0.015, erro * 1.96) ? d : null; }
export function descobrir(treinos: TreinoFeito[], dias: Dia[]): Descoberta[] {
  const f = forcaPorDia(treinos); const dia = new Map(dias.map((d) => [d.data, d])); const out: Descoberta[] = []; const pct = (d: number) => `${Math.abs(Math.round(d * 100))}%`;
  const junto = f.flatMap((x) => { const d = dia.get(x.data); return d ? [{ ...x, d }] : []; });
  const teste = (id: string, a: number[], b: number[], frase: (mais: boolean, p: string) => string, detalhe: string) => { const d = comparar(a, b); if (d != null) out.push({ id, frase: frase(d > 0, pct(d)), detalhe, diferenca: d, dias: a.length + b.length }); };
  const sono = junto.filter((x) => x.d.sono != null); teste('sono', sono.filter((x) => x.d.sono! >= 7).map((x) => x.forca), sono.filter((x) => x.d.sono! < 7).map((x) => x.forca), (m, p) => `Dormindo 7 horas ou mais, você fica ${p} ${m ? 'mais forte' : 'mais fraco'}`, 'Força do treino nos dias depois de cada noite');
  teste('hora', f.filter((x) => x.hora < 12).map((x) => x.forca), f.filter((x) => x.hora >= 12).map((x) => x.forca), (m, p) => `Você rende ${p} mais treinando ${m ? 'de manhã' : 'à tarde ou à noite'}`, 'Força média por horário');
  const en = junto.filter((x) => x.d.energia != null); teste('energia', en.filter((x) => x.d.energia! >= 7).map((x) => x.forca), en.filter((x) => x.d.energia! <= 5).map((x) => x.forca), (m, p) => (m ? `Quando marca energia alta, sua força sobe ${p}` : `Mesmo com energia baixa, você rendeu ${p} mais`), 'Energia do check-in e força do mesmo dia');
  const ord = [...f].sort((a, b) => a.data.localeCompare(b.data)); const gap = ord.slice(1).map((x, i) => ({ g: Math.round((Date.parse(x.data) - Date.parse(ord[i].data)) / 86400000), v: x.forca }));
  teste('descanso', gap.filter((x) => x.g >= 2 && x.g <= 3).map((x) => x.v), gap.filter((x) => x.g <= 1).map((x) => x.v), (m, p) => (m ? `Com 1 ou 2 dias de descanso, você volta ${p} mais forte` : `Em dias seguidos, você rende ${p} mais`), 'Intervalo entre os treinos');
  return out.sort((a, b) => Math.abs(b.diferenca) - Math.abs(a.diferenca));
}
