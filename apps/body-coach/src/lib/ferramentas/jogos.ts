// Jogos que só andam com treino de verdade (25/12/2026): missões da semana, chefão e viagem pelo Brasil. Puro.
import type { TreinoFeito } from './conquistas';
import { inicioDaSemana, type SessaoCardio } from './cardio';

export interface Semana { treinos: number; kg: number; series: number; cardioMin: number; km: number; refeicoes: number; aguaDias: number; dias: number[] }
export function semanaDe(treinos: TreinoFeito[], cardio: SessaoCardio[], refeicoes: string[], agora = Date.now()): Semana {
  const ini = inicioDaSemana(agora); const fim = ini + 7 * 86400000; const dentro = (t: number) => t >= ini && t < fim;
  const w = treinos.filter((t) => t.done_at && dentro(Date.parse(t.done_at))); const c = cardio.filter((x) => dentro(x.em));
  const min = w.flatMap((t) => t.cardio ?? []).reduce((a, x) => a + (Number(x.minutos) || 0), 0) + c.reduce((a, x) => a + x.tempoSeg / 60, 0);
  const km = w.flatMap((t) => t.cardio ?? []).reduce((a, x) => a + (Number(x.km) || 0), 0) + c.reduce((a, x) => a + (x.km || 0), 0);
  return { treinos: w.length, kg: Math.round(w.reduce((a, t) => a + (t.volume_kg || 0), 0)), series: w.reduce((a, t) => a + (t.sets || 0), 0), cardioMin: Math.round(min), km: Math.round(km * 10) / 10, refeicoes: refeicoes.filter((r) => dentro(Date.parse(r))).length, aguaDias: 0, dias: [...new Set(w.map((t) => (new Date(t.done_at!).getDay() + 6) % 7))].sort() };
}
export interface Missao { id: string; nome: string; icone: string; feito: number; meta: number; xp: number }
/** Metas da pessoa: um pouco acima do que ela fez nas últimas semanas, nunca impossível. */
export function missoes(s: Semana, media: Semana, diasMeta: number): Missao[] {
  const sobe = (m: number, min: number, passo: number, max: number) => Math.min(max, Math.max(min, Math.ceil((m * 1.1) / passo) * passo));
  return [
    { id: 'treinos', nome: `Treinar ${diasMeta} vezes`, icone: 'ri-boxing-line', feito: s.treinos, meta: diasMeta, xp: 120 },
    { id: 'cardio', nome: `Fazer ${sobe(media.cardioMin, 30, 10, 300)} min de cardio`, icone: 'ri-run-line', feito: s.cardioMin, meta: sobe(media.cardioMin, 30, 10, 300), xp: 90 },
    { id: 'kg', nome: `Levantar ${(sobe(media.kg, 2000, 500, 60000) / 1000).toLocaleString('pt-BR')} t no total`, icone: 'ri-weight-line', feito: s.kg, meta: sobe(media.kg, 2000, 500, 60000), xp: 100 },
    { id: 'refeicoes', nome: `Anotar ${sobe(media.refeicoes, 10, 1, 35)} refeições`, icone: 'ri-restaurant-line', feito: s.refeicoes, meta: sobe(media.refeicoes, 10, 1, 35), xp: 70 },
  ];
}
export const mediaDasSemanas = (treinos: TreinoFeito[], cardio: SessaoCardio[], refeicoes: string[], agora = Date.now(), n = 4): Semana => {
  const l = Array.from({ length: n }, (_, i) => semanaDe(treinos, cardio, refeicoes, agora - (i + 1) * 7 * 86400000)).filter((s) => s.treinos + s.cardioMin + s.refeicoes > 0);
  const m = (k: 'treinos' | 'kg' | 'series' | 'cardioMin' | 'km' | 'refeicoes') => (l.length ? l.reduce((a, s) => a + s[k], 0) / l.length : 0);
  return { treinos: m('treinos'), kg: m('kg'), series: m('series'), cardioMin: m('cardioMin'), km: m('km'), refeicoes: m('refeicoes'), aguaDias: 0, dias: [] };
};
export const CHEFOES = [
  { nome: 'Barão do Sofá', fala: 'Só mais um episódio…', cor: '#8b5cf6' }, { nome: 'Dona Preguiça', fala: 'Amanhã você começa.', cor: '#22c55e' }, { nome: 'Capitão Açúcar', fala: 'Um docinho não faz mal…', cor: '#ec4899' },
  { nome: 'Rei Sedentário', fala: 'Você não passa desta semana!', cor: '#f59e0b' }, { nome: 'Doutor Desculpa', fala: 'Hoje choveu, melhor não ir.', cor: '#0ea5e9' },
];
/** Vida do chefão da semana: cada série, minuto de cardio, treino e refeição anotada tira vida. */
export function chefao(s: Semana, diasMeta: number, agora = Date.now()): { nome: string; fala: string; cor: string; vida: number; total: number; dano: { nome: string; pontos: number }[] } {
  const c = CHEFOES[Math.floor(inicioDaSemana(agora) / (7 * 86400000)) % CHEFOES.length]; const total = diasMeta * 260;
  const dano = [{ nome: `${s.treinos} treinos`, pontos: s.treinos * 120 }, { nome: `${s.series} séries`, pontos: s.series * 6 }, { nome: `${s.cardioMin} min de cardio`, pontos: s.cardioMin * 2 }, { nome: `${s.refeicoes} refeições anotadas`, pontos: s.refeicoes * 5 }].filter((d) => d.pontos > 0);
  return { ...c, total, vida: Math.max(0, total - dano.reduce((a, d) => a + d.pontos, 0)), dano };
}
/** Viagem: cada km andado conta 1; cada treino de musculação vale 5 km de estrada. Distância de estrada aproximada. */
export const ROTA: { cidade: string; km: number }[] = [{ cidade: 'Rio de Janeiro', km: 0 }, { cidade: 'Petrópolis', km: 68 }, { cidade: 'Juiz de Fora', km: 185 }, { cidade: 'Belo Horizonte', km: 440 }, { cidade: 'Montes Claros', km: 860 }, { cidade: 'Vitória da Conquista', km: 1260 }, { cidade: 'Salvador', km: 1780 }, { cidade: 'Aracaju', km: 2100 }, { cidade: 'Maceió', km: 2380 }, { cidade: 'Recife', km: 2640 }, { cidade: 'João Pessoa', km: 2760 }, { cidade: 'Natal', km: 2945 }, { cidade: 'Fortaleza', km: 3480 }];
export function viagem(treinos: TreinoFeito[], cardio: SessaoCardio[]): { km: number; de: string; para: string | null; falta: number; parte: number; visitadas: number } {
  const km = Math.round(treinos.length * 5 + treinos.flatMap((t) => t.cardio ?? []).reduce((a, x) => a + (Number(x.km) || (Number(x.minutos) || 0) / 10), 0) + cardio.reduce((a, x) => a + (x.km || x.tempoSeg / 600), 0));
  let i = 0; while (i < ROTA.length - 1 && ROTA[i + 1].km <= km) i += 1;
  const p = ROTA[i + 1]; return { km, de: ROTA[i].cidade, para: p?.cidade ?? null, falta: p ? p.km - km : 0, parte: p ? (km - ROTA[i].km) / (p.km - ROTA[i].km) : 1, visitadas: i + 1 };
}
