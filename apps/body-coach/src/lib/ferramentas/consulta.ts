// Texto do resumo para a consulta (30 dias). Só entra o que a pessoa registrou de verdade.
import { diaEm } from '../diaDieta';
export interface LinhaConsulta { texto: string; titulo?: boolean }
export interface DadosConsulta {
  desde: string; medidas: ({ data: string } & Record<string, unknown>)[]; refeicoes: { created_at?: string; calories?: number; protein?: number }[];
  treinos: string[]; dieta: string; metaKcal?: number; duvidas: string[];
}
const br = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const num = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export function linhasDaConsulta(d: DadosConsulta): LinhaConsulta[] {
  const out: LinhaConsulta[] = [{ texto: 'Medidas', titulo: true }];
  const m = d.medidas.filter((x) => x.data >= d.desde).sort((a, b) => a.data.localeCompare(b.data));
  for (const [k, nome, u] of [['peso', 'Peso', 'kg'], ['gordura_pct', 'Gordura', '%'], ['massa_muscular', 'Massa muscular', 'kg'], ['cintura', 'Cintura', 'cm']]) {
    const v = m.filter((x) => Number.isFinite(x[k] as number));
    if (!v.length) continue;
    const a = v[0]; const b = v[v.length - 1];
    out.push({ texto: a === b ? `${nome}: ${num(b[k] as number)} ${u} (${br(b.data)})` : `${nome}: ${num(a[k] as number)} → ${num(b[k] as number)} ${u} (${br(a.data)} a ${br(b.data)})` });
  }
  if (out.length === 1) out.push({ texto: 'Nenhuma medida nos últimos 30 dias.' });
  const porDia = new Map<string, { k: number; p: number }>();
  for (const r of d.refeicoes) {
    if (!r.created_at) continue;
    const dia = diaEm(r.created_at); if (dia < d.desde) continue;
    const x = porDia.get(dia) ?? { k: 0, p: 0 }; x.k += Number(r.calories) || 0; x.p += Number(r.protein) || 0; porDia.set(dia, x);
  }
  out.push({ texto: 'Alimentação', titulo: true });
  if (d.dieta) out.push({ texto: `Dieta atual: ${d.dieta}${d.metaKcal ? ` (${Math.round(d.metaKcal)} kcal por dia)` : ''}` });
  const n = porDia.size;
  if (n) { const s = [...porDia.values()].reduce((a, x) => ({ k: a.k + x.k, p: a.p + x.p }), { k: 0, p: 0 }); out.push({ texto: `Registrou refeições em ${n} dia${n > 1 ? 's' : ''}. Média nesses dias: ${Math.round(s.k / n)} kcal e ${Math.round(s.p / n)} g de proteína.` }); } else out.push({ texto: 'Nenhuma refeição registrada.' });
  out.push({ texto: 'Treino', titulo: true });
  const t = new Set(d.treinos.map((x) => diaEm(x)).filter((x) => x >= d.desde)).size;
  out.push({ texto: t ? `Treinou em ${t} dia${t > 1 ? 's' : ''}.` : 'Nenhum treino registrado.' });
  if (d.duvidas.length) out.push({ texto: 'Minhas dúvidas', titulo: true }, ...d.duvidas.map((x) => ({ texto: `- ${x}` })));
  return out;
}
