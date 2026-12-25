// O personagem da pessoa: atleta 3D (Microsoft Rocketbox, MIT), o lugar onde treina, nome, frase e barras que só sobem treinando.
import type { TreinoFeito } from '@/lib/ferramentas/conquistas';
import type { SessaoCardio } from '@/lib/ferramentas/cardio';
import type { SexoAvatar } from './movimentos';
export type Cena = 'academia' | 'estadio' | 'praia' | 'cidade';
export const CENAS: { id: Cena; nome: string }[] = [{ id: 'academia', nome: 'Academia' }, { id: 'estadio', nome: 'Estádio' }, { id: 'praia', nome: 'Praia' }, { id: 'cidade', nome: 'Cidade' }];
export interface Heroi { id: string; nome: string; sexo: SexoAvatar; lema: string; frases: string[] }
export const HEROIS: Heroi[] = [
  { id: 'm-1', nome: 'Gil', sexo: 'm', lema: 'Sempre em frente.', frases: ['Bora, vamos juntos!', 'Respira e segue. Você manda aqui.', 'Olha a postura. Isso!', 'Falta pouco, não larga agora.'] },
  { id: 'f-1', nome: 'Luana', sexo: 'f', lema: 'Ninguém me segura.', frases: ['Vem comigo, sem desculpa!', 'Olha a postura. Linda!', 'Falta pouco, não larga agora.', 'Ninguém segura a gente!'] },
];
export interface Personagem { base: string; nome?: string; lema?: string; cena?: string }
export interface PersonagemPronto extends Heroi { cena: Cena }
export function montar(p: Personagem | null, sexo: SexoAvatar): PersonagemPronto {
  const h = HEROIS.find((x) => x.id === p?.base) ?? HEROIS.find((x) => x.sexo === sexo)!;
  return { ...h, nome: (['Leo', 'Mel'].includes(p?.nome?.trim() ?? '') ? '' : p?.nome?.trim()) || h.nome, lema: p?.lema?.trim() || h.lema, cena: CENAS.find((c) => c.id === p?.cena)?.id ?? 'academia' };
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
