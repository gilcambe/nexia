// Gráficos e marcos de quem treina (15/12/2026): calendário do ano, força em relação ao peso do corpo,
// sono x carga, "Minha história" e exportar tudo em planilha. Lógica pura, sem tela e sem banco:
// recebe os treinos e avaliações já carregados. Testada em tests/unit/body-coach-graficos-solo.test.js.

export interface TreinoBase {
  done_at?: string;
  title?: string;
  duration_min?: number;
  sets?: number;
  volume_kg?: number;
  kcal?: number;
  esforco?: number | null;
  melhores?: Record<string, { weight: number; reps: number }>;
}

const dia = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const chaveDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rm = (s: { weight: number; reps: number }) => (s.weight > 0 && s.reps > 0 ? s.weight * (1 + Math.min(s.reps, 12) / 30) : 0);

// ---------- Calendário do ano ----------
export interface CasaAno { dia: string; minutos: number; treinos: number; nivel: 0 | 1 | 2 | 3 | 4; futuro: boolean }
export interface CalendarioAno { semanas: CasaAno[][]; diasTreinados: number; sequenciaAtual: number; maiorSequencia: number }

/** 53 colunas (semanas, começando na segunda) x 7 dias, terminando na semana de hoje. */
export function calendarioAno(treinos: TreinoBase[], hoje = new Date()): CalendarioAno {
  const porDia = new Map<string, { minutos: number; treinos: number }>();
  for (const t of treinos) {
    if (!t.done_at) continue;
    const k = dia(t.done_at);
    const a = porDia.get(k) ?? { minutos: 0, treinos: 0 };
    a.minutos += Math.max(0, Number(t.duration_min) || 0);
    a.treinos += 1;
    porDia.set(k, a);
  }
  const fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  // Última segunda-feira da grade = segunda da semana de hoje.
  const seg = new Date(fim); seg.setDate(fim.getDate() - ((fim.getDay() + 6) % 7));
  const inicio = new Date(seg); inicio.setDate(seg.getDate() - 52 * 7);
  const hojeK = chaveDe(fim);
  const semanas: CasaAno[][] = [];
  for (let s = 0; s < 53; s++) {
    const col: CasaAno[] = [];
    for (let d = 0; d < 7; d++) {
      const x = new Date(inicio); x.setDate(inicio.getDate() + s * 7 + d);
      const k = chaveDe(x);
      const v = porDia.get(k);
      const min = v?.minutos ?? 0;
      const nivel = !v ? 0 : min >= 75 ? 4 : min >= 50 ? 3 : min >= 25 ? 2 : 1;
      col.push({ dia: k, minutos: min, treinos: v?.treinos ?? 0, nivel, futuro: k > hojeK });
    }
    semanas.push(col);
  }
  // Sequência de dias seguidos com treino (hoje ainda sem treino não quebra a sequência de ontem).
  const treinou = (d: Date) => porDia.has(chaveDe(d));
  let atual = 0;
  const c = new Date(fim);
  if (!treinou(c)) c.setDate(c.getDate() - 1);
  while (treinou(c)) { atual++; c.setDate(c.getDate() - 1); }
  const dias = [...porDia.keys()].sort();
  let maior = 0; let corrida = 0; let antes = '';
  for (const k of dias) {
    const ontem = new Date(`${k}T12:00:00`); ontem.setDate(ontem.getDate() - 1);
    corrida = antes === chaveDe(ontem) ? corrida + 1 : 1;
    maior = Math.max(maior, corrida);
    antes = k;
  }
  const corte = chaveDe(inicio);
  return { semanas, diasTreinados: dias.filter((k) => k >= corte && k <= hojeK).length, sequenciaAtual: atual, maiorSequencia: maior };
}

// ---------- Força em relação ao peso do corpo ----------
export type Nivel = 'iniciante' | 'intermediário' | 'avançado' | 'elite';
export interface Levantamento { id: string; nome: string; nomes: RegExp; faixas: [number, number, number] }
// Faixas de referência geral (carga máxima ÷ peso do corpo) para adultos treinados. Mulheres e
// pessoas mais velhas costumam ficar em faixas menores: é um guia, não uma nota.
export const LEVANTAMENTOS: Levantamento[] = [
  { id: 'agachamento', nome: 'Agachamento', nomes: /agachamento(?!.*(b[uú]lgaro|sum[oô]|goblet|livre sem|sem carga))/i, faixas: [1.25, 1.75, 2.5] },
  { id: 'supino', nome: 'Supino', nomes: /supino(?!.*(inclinad|declinad|halter))/i, faixas: [1.0, 1.5, 2.0] },
  { id: 'terra', nome: 'Levantamento terra', nomes: /terra(?!.*romeno)|deadlift/i, faixas: [1.5, 2.25, 3.0] },
  { id: 'remada', nome: 'Remada', nomes: /remada/i, faixas: [0.75, 1.0, 1.5] },
];
export function nivelDe(razao: number, faixas: [number, number, number]): Nivel {
  return razao >= faixas[2] ? 'elite' : razao >= faixas[1] ? 'avançado' : razao >= faixas[0] ? 'intermediário' : 'iniciante';
}
export interface Forca { id: string; nome: string; carga: number; razao: number; nivel: Nivel; proximo: number | null; meses: { mes: string; razao: number }[] }

/** Melhor carga máxima estimada de cada levantamento, dividida pelo peso do corpo. */
export function forcaRelativa(treinos: TreinoBase[], pesoKg: number): Forca[] {
  if (!(pesoKg > 0)) return [];
  const out: Forca[] = [];
  for (const L of LEVANTAMENTOS) {
    let melhor = 0;
    const porMes = new Map<string, number>();
    for (const t of treinos) {
      if (!t.done_at || !t.melhores) continue;
      for (const [nome, s] of Object.entries(t.melhores)) {
        if (!L.nomes.test(nome)) continue;
        const v = rm(s);
        if (v <= 0) continue;
        melhor = Math.max(melhor, v);
        const m = t.done_at.slice(0, 7);
        porMes.set(m, Math.max(porMes.get(m) ?? 0, v));
      }
    }
    if (melhor <= 0) continue;
    const razao = Math.round((melhor / pesoKg) * 100) / 100;
    const nivel = nivelDe(razao, L.faixas);
    const prox = L.faixas.find((f) => f > razao);
    out.push({
      id: L.id, nome: L.nome, carga: Math.round(melhor), razao, nivel,
      proximo: prox ? Math.ceil(prox * pesoKg) : null,
      meses: [...porMes.entries()].sort().slice(-12).map(([mes, v]) => ({ mes, razao: Math.round((v / pesoKg) * 100) / 100 })),
    });
  }
  return out;
}

// ---------- Sono x carga ----------
export interface DiaProntidao { check_in_date?: string; sleep_hours?: number | null }
export interface SonoCarga { pontos: { dia: string; sono: number; volume: number }[]; frase: string | null }

/** Cruza as horas de sono do dia com o volume do treino do mesmo dia (últimas 8 semanas). */
export function sonoXCarga(treinos: TreinoBase[], prontidao: DiaProntidao[], hoje = new Date()): SonoCarga {
  const sono = new Map<string, number>();
  for (const p of prontidao) if (p.check_in_date && typeof p.sleep_hours === 'number' && p.sleep_hours > 0) sono.set(p.check_in_date.slice(0, 10), p.sleep_hours);
  const corte = new Date(hoje); corte.setDate(corte.getDate() - 56);
  const corteK = chaveDe(corte);
  const pontos: SonoCarga['pontos'] = [];
  for (const t of treinos) {
    if (!t.done_at || !(Number(t.volume_kg) > 0)) continue;
    const k = dia(t.done_at);
    if (k < corteK || !sono.has(k)) continue;
    pontos.push({ dia: k, sono: sono.get(k)!, volume: Math.round(Number(t.volume_kg)) });
  }
  pontos.sort((a, b) => a.dia.localeCompare(b.dia));
  const pouco = pontos.filter((p) => p.sono < 6);
  const bom = pontos.filter((p) => p.sono >= 7);
  let frase: string | null = null;
  // Só afirma com pelo menos 3 treinos em cada grupo e diferença de 5% ou mais.
  if (pouco.length >= 3 && bom.length >= 3) {
    const media = (l: typeof pontos) => l.reduce((s, p) => s + p.volume, 0) / l.length;
    const dif = Math.round((1 - media(pouco) / media(bom)) * 100);
    if (dif >= 5) frase = `Nos dias com menos de 6 h de sono você levantou ${dif}% menos do que nos dias com 7 h ou mais.`;
    else if (dif <= -5) frase = `Mesmo dormindo menos de 6 h você manteve a carga (${-dif}% a mais). Cuide do sono para recuperar melhor.`;
    else frase = 'Seu volume de treino ficou parecido dormindo pouco ou bem. Continue registrando o sono.';
  }
  return { pontos, frase };
}

// ---------- Minha história (marcos) ----------
export interface Marco { dia: string; tipo: 'inicio' | 'recorde' | 'contagem' | 'avaliacao' | 'sequencia'; texto: string; icone: string }
export interface AvaliacaoBase { taken_at?: string; weight_kg?: number | null; photo_paths?: unknown }

export function minhaHistoria(treinos: TreinoBase[], avaliacoes: AvaliacaoBase[] = []): Marco[] {
  const lista = treinos.filter((t) => t.done_at).sort((a, b) => a.done_at!.localeCompare(b.done_at!));
  const out: Marco[] = [];
  if (lista[0]) out.push({ dia: dia(lista[0].done_at!), tipo: 'inicio', texto: `Primeiro treino: ${lista[0].title || 'treino'}`, icone: 'ri-flag-line' });
  const CONTAS = [10, 25, 50, 100, 200, 300, 500, 1000];
  const melhor = new Map<string, number>();
  lista.forEach((t, i) => {
    if (CONTAS.includes(i + 1)) out.push({ dia: dia(t.done_at!), tipo: 'contagem', texto: `${i + 1}º treino feito`, icone: 'ri-medal-line' });
    for (const [nome, s] of Object.entries(t.melhores ?? {})) {
      if (!(s.weight > 0)) continue;
      const antes = melhor.get(nome);
      // Recorde = carga maior que a melhor anterior (o primeiro registro não conta como recorde).
      if (antes !== undefined && s.weight > antes) out.push({ dia: dia(t.done_at!), tipo: 'recorde', texto: `Recorde no ${nome}: ${s.weight} kg (antes ${antes} kg)`, icone: 'ri-trophy-line' });
      melhor.set(nome, Math.max(antes ?? 0, s.weight));
    }
  });
  const av = avaliacoes.filter((a) => a.taken_at).sort((a, b) => a.taken_at!.localeCompare(b.taken_at!));
  if (av[0]) out.push({ dia: dia(av[0].taken_at!), tipo: 'avaliacao', texto: 'Primeira avaliação do corpo', icone: 'ri-body-scan-line' });
  const comPeso = av.filter((a) => typeof a.weight_kg === 'number' && a.weight_kg! > 0);
  if (comPeso.length >= 2) {
    const d = Math.round((comPeso[comPeso.length - 1].weight_kg! - comPeso[0].weight_kg!) * 10) / 10;
    if (Math.abs(d) >= 1) out.push({ dia: dia(comPeso[comPeso.length - 1].taken_at!), tipo: 'avaliacao', texto: `${d < 0 ? 'Menos' : 'Mais'} ${Math.abs(d)} kg desde a primeira avaliação`, icone: 'ri-scales-3-line' });
  }
  const cal = calendarioAno(lista);
  if (cal.maiorSequencia >= 3) {
    out.push({ dia: dia(lista[lista.length - 1].done_at!), tipo: 'sequencia', texto: `Maior sequência: ${cal.maiorSequencia} dias seguidos treinando`, icone: 'ri-fire-line' });
  }
  return out.sort((a, b) => b.dia.localeCompare(a.dia));
}

// ---------- Exportar em planilha ----------
const cel = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** CSV com ";" (abre direto no Excel em português) e BOM para os acentos. */
export function planilhaHistorico(treinos: TreinoBase[], avaliacoes: AvaliacaoBase[] = []): string {
  const linhas: string[] = ['Tipo;Data;Treino ou exercício;Minutos;Séries;Volume (kg);Calorias;Esforço (1-5);Carga (kg);Repetições;Peso do corpo (kg)'];
  for (const t of [...treinos].filter((x) => x.done_at).sort((a, b) => a.done_at!.localeCompare(b.done_at!))) {
    const d = dia(t.done_at!);
    linhas.push(['Treino', d, t.title ?? '', t.duration_min ?? '', t.sets ?? '', t.volume_kg ?? '', t.kcal ?? '', t.esforco ?? '', '', '', ''].map(cel).join(';'));
    for (const [nome, s] of Object.entries(t.melhores ?? {})) linhas.push(['Melhor série', d, nome, '', '', '', '', '', s.weight, s.reps, ''].map(cel).join(';'));
  }
  for (const a of avaliacoes) if (a.taken_at) linhas.push(['Avaliação', dia(a.taken_at), '', '', '', '', '', '', '', '', a.weight_kg ?? ''].map(cel).join(';'));
  return '﻿' + linhas.join('\r\n') + '\r\n';
}
