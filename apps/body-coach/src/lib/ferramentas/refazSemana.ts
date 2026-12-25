// Semana que se refaz sozinha (25/12/2026): faltou ou dormiu mal? Redistribui os treinos que faltam. Puro.
export interface PlanoSemana { mudou: boolean; dias: { data: string; oque: 'treino' | 'leve' | 'descanso' | 'feito' }[]; motivos: string[] }
const soma = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10); const wd = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
export function refazer(o: { hoje: string; diasTreino: number[]; feitos: string[]; sono?: number | null; dor?: number | null; bloqueados?: string[] }): PlanoSemana {
  const seg = soma(o.hoje, -((wd(o.hoje) + 6) % 7)); const semana = Array.from({ length: 7 }, (_, i) => soma(seg, i)); const feitos = new Set(o.feitos); const fora = new Set(o.bloqueados ?? []);
  const previstos = semana.filter((d) => o.diasTreino.includes(wd(d))); const faltaram = previstos.filter((d) => d < o.hoje && !feitos.has(d)); const extras = semana.filter((d) => d <= o.hoje && feitos.has(d) && !previstos.includes(d)).length;
  const repor = Math.max(0, faltaram.length - extras); const futuros = semana.filter((d) => d >= o.hoje && !feitos.has(d) && !fora.has(d)); const set = new Set(previstos.filter((d) => futuros.includes(d)));
  const motivos: string[] = []; if (repor) motivos.push(repor === 1 ? 'Faltou 1 treino nesta semana' : `Faltaram ${repor} treinos nesta semana`);
  const ruim = (o.sono != null && o.sono < 6) || (o.dor != null && o.dor >= 6); let postos = 0;
  const seguidos = (d: string) => { let n = 1; for (let i = -1; set.has(soma(d, i)) || feitos.has(soma(d, i)); i -= 1) n += 1; for (let i = 1; set.has(soma(d, i)); i += 1) n += 1; return n; };
  for (const max of [2, 3]) for (const d of futuros) if (postos < repor && !set.has(d) && !(ruim && d === o.hoje) && seguidos(d) <= max) { set.add(d); postos += 1; }
  const leve = ruim && set.has(o.hoje); if (leve) motivos.push(o.sono != null && o.sono < 6 ? 'Você dormiu pouco: hoje fica leve' : 'Você está com dor: hoje fica leve');
  if (postos < repor) motivos.push('Nem tudo cabe nesta semana, e tudo bem: a próxima começa limpa');
  return { mudou: postos > 0 || leve, motivos, dias: semana.map((d) => ({ data: d, oque: feitos.has(d) ? 'feito' : set.has(d) ? (leve && d === o.hoje ? 'leve' : 'treino') : 'descanso' })) };
}
