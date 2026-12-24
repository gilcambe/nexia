// Vim de outro app (24/12/2026): lê o arquivo de treinos que o Hevy e o Strong exportam (.csv) ou uma planilha
// parecida (data, treino, exercício, carga, repetições) e transforma em treinos do Body Coach. Tudo no aparelho.
import type { FichaCoach } from '@/lib/coach/fichaCoach';

export interface SerieLida { exercicio: string; kg: number; reps: number }
export interface TreinoLido { quando: string; titulo: string; minutos: number; series: SerieLida[] }
export interface HistoricoLido { app: string; treinos: TreinoLido[]; unidadeIncerta: boolean }

export const MAX_TREINOS = 150; // os mais novos; cabe no banco grátis e cobre cerca de um ano
const LB = 0.45359237;
const limpo = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

/** Tabela de um .csv: aceita vírgula, ponto e vírgula ou tab, aspas e quebra de linha dentro das aspas. */
export function linhasCsv(texto: string): string[][] {
  const t = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const topo = t.slice(0, t.indexOf('\n') < 0 ? t.length : t.indexOf('\n'));
  const sep = ['\t', ';', ','].map((s) => ({ s, n: topo.split(s).length })).sort((a, b) => b.n - a.n)[0].s;
  const out: string[][] = []; let linha: string[] = []; let c = ''; let aspas = false;
  for (let i = 0; i < t.length; i += 1) {
    const x = t[i];
    if (aspas) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i += 1; } else aspas = false; } else c += x; }
    else if (x === '"') aspas = true;
    else if (x === sep) { linha.push(c.trim()); c = ''; }
    else if (x === '\n') { linha.push(c.trim()); if (linha.some(Boolean)) out.push(linha); linha = []; c = ''; }
    else c += x;
  }
  linha.push(c.trim()); if (linha.some(Boolean)) out.push(linha);
  return out;
}

const MESES: Record<string, number> = { jan: 0, feb: 1, fev: 1, mar: 2, apr: 3, abr: 3, may: 4, mai: 4, jun: 5, jul: 6, aug: 7, ago: 7, sep: 8, set: 8, oct: 9, out: 9, nov: 10, dec: 11, dez: 11 };
/** Data do Hevy ("28 Mar 2024, 17:29"), do Strong ("2024-03-28 17:29:00") ou brasileira ("28/03/2024 17:29"). */
export function lerData(v: string): Date | null {
  const s = limpo(v);
  const h = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?/);
  let hora = h ? Number(h[1]) : 12; const min = h ? Number(h[2]) : 0;
  if (h?.[3] === 'pm' && hora < 12) hora += 12;
  if (h?.[3] === 'am' && hora === 12) hora = 0;
  let a = 0; let m = -1; let d = 0; let x;
  if ((x = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) { a = +x[1]; m = +x[2] - 1; d = +x[3]; }
  else if ((x = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) { d = +x[1]; m = +x[2] - 1; a = +x[3]; }
  else if ((x = s.match(/(\d{1,2})\s+(?:de\s+)?([a-z]{3})[a-z]*\.?,?\s+(?:de\s+)?(\d{4})/))) { d = +x[1]; m = MESES[x[2]] ?? -1; a = +x[3]; }
  else if ((x = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/))) { d = +x[2]; m = MESES[x[1]] ?? -1; a = +x[3]; }
  if (a < 2000 || m < 0 || m > 11 || d < 1 || d > 31) return null;
  const out = new Date(a, m, d, hora, min);
  return Number.isNaN(out.getTime()) || out.getTime() > Date.now() + 86400000 ? null : out;
}
const numero = (v: string) => { const n = parseFloat(v.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };

// Nomes em inglês mais comuns → o nome do Body Coach (assim a carga antiga já aparece no treino). O resto fica como veio.
const INGLES: [RegExp, string][] = [
  [/incline.*(bench|press).*dumbbell|incline dumbbell/, 'Supino inclinado com halteres'], [/incline.*(bench|press).*barbell/, 'Supino inclinado com barra'],
  [/^(barbell )?bench press( \(barbell\))?$/, 'Supino reto com barra'], [/^(dumbbell bench press|bench press \(dumbbell\))$/, 'Supino reto com halteres'],
  [/chest press.*machine|machine chest press/, 'Supino na máquina'], [/push ?up/, 'Flexão de braços'], [/pec deck|butterfly|chest fly.*machine/, 'Crucifixo na máquina'], [/crossover|cable fly/, 'Crossover na polia'],
  [/lat pulldown/, 'Puxada frontal'], [/seated (cable )?row|cable row/, 'Remada baixa no cabo'], [/(one arm|single arm|dumbbell) row|row \(dumbbell\)/, 'Remada unilateral com halter'], [/bent over row.*barbell|barbell row/, 'Remada curvada com barra'], [/pull ?up/, 'Barra fixa'],
  [/romanian deadlift.*dumbbell/, 'Stiff com halteres'], [/romanian deadlift|stiff/, 'Stiff com barra'], [/^deadlift/, 'Levantamento terra'],
  [/(shoulder|overhead) press.*dumbbell/, 'Desenvolvimento com halteres'], [/shoulder press.*machine/, 'Desenvolvimento na máquina'], [/lateral raise.*cable/, 'Elevação lateral no cabo'], [/lateral raise/, 'Elevação lateral'], [/face pull/, 'Face pull'], [/(rear delt|reverse fly).*machine/, 'Crucifixo inverso na máquina'], [/shrug.*dumbbell/, 'Encolhimento com halteres'], [/front raise/, 'Elevação frontal com halter'],
  [/hammer curl/, 'Rosca martelo'], [/concentration curl/, 'Rosca concentrada'], [/(bicep|biceps) curl.*barbell/, 'Rosca direta com barra'], [/(bicep|biceps) curl.*dumbbell/, 'Rosca alternada com halteres'], [/(bicep|biceps) curl.*cable/, 'Rosca no cabo'],
  [/triceps? (rope )?pushdown.*rope|rope pushdown/, 'Tríceps corda na polia'], [/triceps? pushdown/, 'Tríceps na polia com barra'], [/bench dip/, 'Mergulho no banco'],
  [/goblet squat/, 'Agachamento goblet'], [/squat.*smith/, 'Agachamento no Smith'], [/bulgarian/, 'Agachamento búlgaro'], [/hack squat/, 'Hack machine'], [/^(back )?squat( \(barbell\))?$/, 'Agachamento livre'], [/leg press/, 'Leg Press 45'], [/lunge/, 'Afundo com halteres'], [/leg extension/, 'Cadeira extensora'], [/lying leg curl/, 'Mesa flexora'], [/seated leg curl/, 'Cadeira flexora'], [/hip thrust.*barbell/, 'Elevação pélvica com barra'], [/hip abduction/, 'Abdução de quadril na máquina'], [/seated calf/, 'Panturrilha sentado'], [/standing calf/, 'Panturrilha em pé na máquina'],
  [/^plank$/, 'Prancha'], [/side plank/, 'Prancha lateral'], [/leg raise/, 'Elevação de pernas'],
];
export const nomeNoApp = (nome: string) => { const n = limpo(nome); return INGLES.find(([r]) => r.test(n))?.[1] ?? nome.trim().slice(0, 80); };
export const NOMES_TRADUZIDOS = [...new Set(INGLES.map((x) => x[1]))];

/** null = não é um arquivo de treinos. */
export function lerHistorico(texto: string, unidade: 'kg' | 'lb' | null = null): HistoricoLido | null {
  const t = linhasCsv(texto);
  if (t.length < 2) return null;
  const cab = t[0].map(limpo);
  const col = (...rs: RegExp[]) => { for (const r of rs) { const i = cab.findIndex((c) => r.test(c)); if (i >= 0) return i; } return -1; };
  const iData = col(/^start_time$/, /^(date|data|dia)\b/); const iEx = col(/^exercise_title$/, /^exercise name$/, /^exercicio/, /^exercise$/);
  const iReps = col(/^reps/, /^repet/);
  if (iData < 0 || iEx < 0 || iReps < 0) return null;
  const iKg = col(/^weight_kg$/, /^weight \(kg\)$/, /^(carga|peso)/, /^weight$/); const iLb = col(/^weight_lbs?$/, /^weight \(lbs?\)$/);
  const iUn = col(/^weight unit$/, /^unidade/); const iFim = col(/^end_time$/); const iDur = col(/^(workout )?duration/, /^duracao/);
  const iTit = col(/^title$/, /^workout name$/, /^treino/); const iTipo = col(/^set_type$/, /^set order$/);
  const app = cab.includes('exercise_title') ? 'Hevy' : cab.includes('set order') ? 'Strong' : 'planilha';
  const treinos = new Map<string, TreinoLido & { nomes: Set<string> }>();
  let semUnidade = false;
  for (const l of t.slice(1)) {
    const data = lerData(l[iData] ?? ''); const ex = (l[iEx] ?? '').trim();
    if (!data || !ex || /rest timer|^note$|warm|^w$/i.test(l[iTipo] ?? '')) continue;
    const reps = Math.min(500, Math.round(numero(l[iReps] ?? '')));
    if (!reps) continue; // série só de tempo ou distância não tem carga para comparar
    let kg = numero(l[iKg >= 0 ? iKg : iLb] ?? '');
    if (iKg < 0 && iLb >= 0) kg *= LB;
    else if (iUn >= 0) { if (/lb/i.test(l[iUn] ?? '')) kg *= LB; }
    else if (kg && app === 'Strong' && cab[iKg] === 'weight') { semUnidade = true; if (unidade === 'lb') kg *= LB; }
    const titulo = ((iTit >= 0 && l[iTit]) || 'Treino').slice(0, 80);
    const chave = `${data.getTime()}|${titulo}`;
    let w = treinos.get(chave);
    if (!w) {
      const fim = iFim >= 0 ? lerData(l[iFim] ?? '') : null; const dur = iDur >= 0 ? limpo(l[iDur] ?? '') : '';
      const mins = fim ? (fim.getTime() - data.getTime()) / 60000 : /[hm]/.test(dur) ? Number(dur.match(/(\d+)\s*h/)?.[1] ?? 0) * 60 + Number(dur.match(/(\d+)\s*m/)?.[1] ?? 0) : 0;
      w = { quando: data.toISOString(), titulo, minutos: mins > 0 && mins <= 300 ? Math.round(mins) : 0, series: [], nomes: new Set() };
      treinos.set(chave, w);
    }
    w.series.push({ exercicio: nomeNoApp(ex), kg: Math.min(1000, Math.round(kg * 10) / 10), reps });
  }
  const lista = [...treinos.values()].map(({ nomes: _n, ...w }) => w).sort((a, b) => b.quando.localeCompare(a.quando));
  return lista.length ? { app, treinos: lista, unidadeIncerta: semUnidade } : null;
}

/** O mesmo treino importado de novo cai no mesmo documento: importar duas vezes não repete nada. */
export const idImportado = (w: TreinoLido) => `imp-${w.quando.replace(/\D/g, '').slice(0, 12)}-${limpo(w.titulo).replace(/[^a-z0-9]+/g, '-').slice(0, 30)}`;

/** Treino no formato que o app guarda. */
export function paraSalvar(w: TreinoLido, uid: string, app: string) {
  const melhores: Record<string, { weight: number; reps: number }> = {};
  for (const s of w.series) { const m = melhores[s.exercicio]; if (!m || s.kg > m.weight || (s.kg === m.weight && s.reps > m.reps)) melhores[s.exercicio] = { weight: s.kg, reps: s.reps }; }
  return {
    id: idImportado(w), user_id: uid, title: w.titulo, done_at: w.quando, duration_min: w.minutos, exercises: Object.keys(melhores).length, sets: w.series.length,
    volume_kg: Math.round(w.series.reduce((t, s) => t + s.kg * s.reps, 0)), kcal: 0, melhores, importado: app,
  };
}

/** A ficha que a pessoa vinha usando: o último treino de cada nome nos 45 dias até o treino mais novo. */
export function fichaDoHistorico(treinos: TreinoLido[]): FichaCoach | null {
  if (!treinos.length) return null;
  const corte = new Date(treinos[0].quando).getTime() - 45 * 86400000;
  const vistos = new Set<string>(); const dias: FichaCoach['dias'] = [];
  for (const w of treinos) {
    const k = limpo(w.titulo);
    if (vistos.has(k) || dias.length >= 7 || new Date(w.quando).getTime() < corte) continue;
    vistos.add(k);
    const porEx = new Map<string, SerieLida[]>();
    for (const s of w.series) porEx.set(s.exercicio, [...(porEx.get(s.exercicio) ?? []), s]);
    dias.push({ titulo: w.titulo.slice(0, 60), exercicios: [...porEx].slice(0, 15).map(([nome, ss]) => {
      const r = ss.map((s) => s.reps); const min = Math.min(...r); const max = Math.max(...r); const kg = Math.max(...ss.map((s) => s.kg));
      return { id: '', nome, grupo: '', series: Math.min(20, ss.length), reps: min === max ? String(min) : `${min}-${max}`, descanso: 90, carga: kg ? `${String(kg).replace('.', ',')} kg` : '', obs: '' };
    }) });
  }
  return dias.length ? { nome: 'Meus treinos', obs: '', dias: dias.reverse() } : null;
}
