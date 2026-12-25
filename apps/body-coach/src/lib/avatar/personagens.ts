// Personagens do Body Coach (25/12/2026): arte original no clima de jogo dos anos 80. Cada um tem roupa, cabelo, pele, cenário e jeito de falar.
import type { TreinoFeito } from '@/lib/ferramentas/conquistas';
import type { SessaoCardio } from '@/lib/ferramentas/cardio';
import type { Pele } from '@/lib/avaliacao/avatar';
import type { SexoAvatar } from './movimentos';
export type Cena = 'orla' | 'noite';
// Só entra na lista quem já tem a arte pronta em public/avatar.
export const COM_ARTE = ['m-1', 'f-1'];
export const CENAS: { id: Cena; nome: string }[] = [{ id: 'orla', nome: 'Pôr do sol' }, { id: 'noite', nome: 'Noite neon' }];
export interface Heroi { id: string; nome: string; sexo: SexoAvatar; pele: Pele; roupa: string; cabelo: string; cena: Cena; lema: string; frases: string[] }
const TODOS: Heroi[] = [
  { id: 'm-1', nome: 'Leão', sexo: 'm', pele: 'media', roupa: '#c01238', cabelo: '#2a1a16', cena: 'orla', lema: 'Sempre em frente.', frases: ['Bora, que a rua é nossa!', 'Respira e segue. Você manda aqui.', 'Quem para agora não vê o pôr do sol.', 'Isso! Mais um quarteirão.'] },
  { id: 'm-2', nome: 'Duda Onda', sexo: 'm', pele: 'negra', roupa: '#0fb5ae', cabelo: '#17110f', cena: 'orla', lema: 'Calma, mas sem parar.', frases: ['Sente o ritmo, sem pressa.', 'Tá bonito de ver, hein!', 'Solta o ombro e continua.', 'A maré tá a seu favor.'] },
  { id: 'm-3', nome: 'Theo Neon', sexo: 'm', pele: 'clara', roupa: '#ff3f8e', cabelo: '#d9a441', cena: 'noite', lema: 'Aumenta o som.', frases: ['Aumenta o som e vai!', 'Hoje a noite é sua.', 'Mais um refrão, sem parar.', 'Você tá voando!'] },
  { id: 'f-1', nome: 'Mel Furacão', sexo: 'f', pele: 'media', roupa: '#ff1f8f', cabelo: '#1d1214', cena: 'orla', lema: 'Ninguém me segura.', frases: ['Vem comigo, sem desculpa!', 'Olha a postura. Linda!', 'Falta pouco, não larga agora.', 'Ninguém segura a gente!'] },
  { id: 'f-2', nome: 'Nina Trovão', sexo: 'f', pele: 'negra', roupa: '#12b8b0', cabelo: '#1a1110', cena: 'orla', lema: 'Força com alegria.', frases: ['Sorriso no rosto e força na perna!', 'Você é mais forte do que ontem.', 'Respira fundo. Isso!', 'Vai que é sua!'] },
  { id: 'f-3', nome: 'Rubi Volt', sexo: 'f', pele: 'clara', roupa: '#8b3ff0', cabelo: '#b8431f', cena: 'noite', lema: 'Foco total.', frases: ['Foco. Só mais um pouco.', 'Cada segundo conta.', 'Bateu o cansaço? Bate de volta.', 'Energia lá em cima!'] },
];
export const HEROIS = TODOS.filter((h) => COM_ARTE.includes(h.id));
export interface Personagem { base: string; nome?: string; lema?: string; pele?: Pele; cena?: Cena; foto?: string; eu?: string; rosto?: { x: number; y: number; h: number } | null }
export interface PersonagemPronto extends Heroi { foto?: string; eu?: string; rosto?: { x: number; y: number; h: number } | null }
export function montar(p: Personagem | null, sexo: SexoAvatar, pele?: Pele): PersonagemPronto {
  const h = HEROIS.find((x) => x.id === p?.base) ?? HEROIS.find((x) => x.sexo === sexo && x.pele === pele) ?? HEROIS.find((x) => x.sexo === sexo)!;
  return { ...h, nome: p?.nome?.trim() || h.nome, lema: p?.lema?.trim() || h.lema, pele: p?.pele ?? pele ?? h.pele, cena: CENAS.find((c) => c.id === p?.cena)?.id ?? h.cena, foto: p?.foto || undefined, eu: p?.eu || undefined, rosto: p?.rosto };
}
export interface Barra { nome: string; valor: number; como: string }
/** Barras do personagem, de 0 a 100, só com o que foi registrado nos últimos 28 dias. */
export function barras(treinos: TreinoFeito[], cardio: SessaoCardio[], refeicoes: string[], pesoKg: number, diasMeta: number, agora = Date.now()): Barra[] {
  const de = agora - 28 * 86400000; const w = treinos.filter((t) => t.done_at && Date.parse(t.done_at) >= de && Date.parse(t.done_at) <= agora + 86400000); const c = cardio.filter((x) => x.em >= de); const pc = (a: number, b: number) => Math.max(0, Math.min(100, Math.round((a / b) * 100)));
  const dias = new Set([...w.map((t) => t.done_at!.slice(0, 10)), ...c.map((x) => new Date(x.em).toISOString().slice(0, 10))]); const kg = w.reduce((a, t) => a + (t.volume_kg || 0), 0); const min = w.flatMap((t) => t.cardio ?? []).reduce((a, x) => a + (Number(x.minutos) || 0), 0) + c.reduce((a, x) => a + x.tempoSeg / 60, 0);
  const semanas = new Set([...dias].map((d) => Math.floor((agora - Date.parse(d)) / (7 * 86400000)))).size;
  return [
    { nome: 'Vida', valor: pc(dias.size, diasMeta * 4), como: `${dias.size} dias de treino em 4 semanas` }, { nome: 'Força', valor: pc(kg, (pesoKg || 70) * 500), como: `${Math.round(kg).toLocaleString('pt-BR')} kg levantados` },
    { nome: 'Estamina', valor: pc(min, 600), como: `${Math.round(min)} de 600 min de cardio` }, { nome: 'Nutrição', valor: pc(refeicoes.filter((r) => Date.parse(r) >= de).length, 84), como: `${refeicoes.filter((r) => Date.parse(r) >= de).length} refeições anotadas` },
    { nome: 'Disciplina', valor: pc(semanas, 4), como: `treinou em ${Math.min(4, semanas)} das 4 semanas` },
  ];
}
export const nivel = (b: Barra[]) => Math.max(1, Math.round(b.reduce((a, x) => a + x.valor, 0) / b.length));
export const PEDIDO_IA = (s: SexoAvatar) => `Transforme a minha foto em uma arte de capa de videogame no clima de Miami dos anos 80: pintura digital realista com contorno forte, luz dourada de pôr do sol, palmeiras, prédios e céu laranja e roxo. Mantenha o meu rosto e o meu corpo iguais. Roupa de treino${s === 'f' ? ' feminina' : ''}. Sem armas, sem logotipos e sem texto. Formato vertical, da cintura para cima.`;
