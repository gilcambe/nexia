// Desafio de 7 dias (14/12/2026): grátis, curto e feito para postar todo dia nos Stories (divulgação grátis).
import { diaAtual, hojeISO } from './desafio30';

export interface Desafio7 { id: string; nome: string; desc: string; icone: string; tarefas: string[] }
export interface Progresso7 { id: string; inicio: string; feitos: number[] }

export const DESAFIOS_7: Desafio7[] = [
  { id: 'abdomen', nome: 'Abdômen 7 dias', desc: 'Um bloco curto de abdômen por dia', icone: 'ri-focus-3-line', tarefas: [
    'Prancha 3 × 30 s', '3 × 15 abdominais supra', 'Prancha lateral 3 × 20 s cada lado', '3 × 12 elevação de pernas',
    'Bicicleta no chão 3 × 20', 'Prancha 3 × 45 s', 'Circuito: prancha 40 s + 15 supra + 12 elevação, 3 voltas'] },
  { id: 'passos', nome: '10 mil passos', desc: 'Andar mais, um pouco a cada dia', icone: 'ri-walk-line', tarefas: [
    '6 mil passos', '7 mil passos', '8 mil passos', '8 mil passos + 10 min de escada', '9 mil passos', '10 mil passos', '10 mil passos e uma foto do caminho'] },
  { id: 'agua', nome: 'Água e sono', desc: 'Hidratação e dormir melhor', icone: 'ri-drop-line', tarefas: [
    '2 litros de água', '2 litros e dormir antes das 23h', '2,5 litros de água', 'Sem tela 30 min antes de dormir', '2,5 litros e 7 h de sono',
    '3 litros de água', 'Repita o melhor dia da semana'] },
  { id: 'cardio', nome: 'Cardio 7 dias', desc: 'Um cardio por dia, do leve ao forte', icone: 'ri-riding-line', tarefas: [
    '15 min de caminhada rápida', '20 min de bike ou esteira', 'HIIT 10 min (30 s forte / 30 s leve)', '25 min de cardio leve',
    '20 min de escada ou elíptico', 'HIIT 15 min', '30 min do cardio que você mais gostou'] },
];

const chave = (uid: string) => `bc_desafio7_${uid}`;
export function lerProgresso7(uid: string): Progresso7 | null {
  try {
    const p = JSON.parse(localStorage.getItem(chave(uid)) || 'null') as Progresso7 | null;
    if (!p || !DESAFIOS_7.some((d) => d.id === p.id) || !/^\d{4}-\d{2}-\d{2}$/.test(p.inicio)) return null;
    return { id: p.id, inicio: p.inicio, feitos: Array.isArray(p.feitos) ? p.feitos.filter((n) => Number.isInteger(n) && n >= 1 && n <= 7) : [] };
  } catch { return null; }
}
export function salvarProgresso7(uid: string, p: Progresso7 | null): void {
  try { if (p) localStorage.setItem(chave(uid), JSON.stringify(p)); else localStorage.removeItem(chave(uid)); } catch { /* sem armazenamento */ }
}
export function marcarHoje7(p: Progresso7, hoje = hojeISO()): Progresso7 {
  const d = diaAtual(p.inicio, hoje);
  if (d < 1 || d > 7 || p.feitos.includes(d)) return p;
  return { ...p, feitos: [...p.feitos, d].sort((a, b) => a - b) };
}
export const dia7 = (p: Progresso7, hoje = hojeISO()) => diaAtual(p.inicio, hoje);
export const terminou7 = (p: Progresso7, hoje = hojeISO()) => dia7(p, hoje) > 7 || p.feitos.length === 7;
