// Revisão do treino a cada 4 semanas para quem treina sozinho (24/12/2026). Antes os exercícios trocavam sozinhos;
// agora o app mostra o que muda e só troca quando a pessoa aceita. O bloco aceito fica nas respostas (onboarding.bloco).
import { blocoAtual, DIVISOES } from './dayPlan';
import { fichaDoPerfil, treinoDaFicha } from './ficha';

type Respostas = Record<string, unknown>;
const QUATRO_SEMANAS = 28 * 86400000;
/** O treino que a pessoa usa a partir de agora (as 4 semanas contam do dia dela, não do calendário). */
export const blocoDeHoje = (agora = Date.now()) => ({ bloco: String(blocoAtual(agora)), bloco_em: new Date(agora).toISOString() });
export interface TrocaProposta { dia: string; sai: string[]; entra: string[] }

export const precisaGuardarBloco = (r: Respostas | null | undefined) => !!r && !(Number(r.bloco) > 0);
export const temRevisao = (r: Respostas | null | undefined, agora = Date.now()) =>
  !!r && Number(r.bloco) > 0 && agora - Date.parse(String(r.bloco_em ?? '')) >= QUATRO_SEMANAS && blocoAtual(agora) > Number(r.bloco) && Number(r.bloco_visto ?? 0) < blocoAtual(agora);

export function oQueMuda(perfil: { ficha?: { divisao?: string } | null; onboarding?: Respostas; mobility?: string[] }, agora = Date.now()): TrocaProposta[] {
  if (!perfil.onboarding) return [];
  const f = fichaDoPerfil(perfil as Parameters<typeof fichaDoPerfil>[0]);
  const base = { ...perfil.onboarding, mobility: perfil.mobility ?? [] };
  const nomes = (i: number, bloco: number) => treinoDaFicha({ ...base, bloco }, f.divisao, i).sessao.exercises.map((e) => e.name);
  return DIVISOES[f.divisao].dias.map((d, i) => {
    const a = nomes(i, Number(perfil.onboarding?.bloco)); const b = nomes(i, blocoAtual(agora));
    return { dia: d.titulo, sai: a.filter((x) => !b.includes(x)), entra: b.filter((x) => !a.includes(x)) };
  }).filter((d) => d.sai.length || d.entra.length);
}
