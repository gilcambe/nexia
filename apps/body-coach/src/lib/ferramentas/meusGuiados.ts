// Treino guiado montado pela própria pessoa (14/12/2026): exercícios, tempo de trabalho, descanso e voltas.
// Fica neste celular; dá para editar e apagar. Toca no mesmo player dos treinos prontos (voz + bipes).
import type { Bloco, TreinoPronto } from './treinosProntos';

export interface MeuGuiado { id: string; nome: string; exercicios: string[]; trabalho: number; descanso: number; voltas: number }
const chave = (uid: string) => `bc_meus_guiados_${uid}`;
const entre = (n: number, a: number, b: number, p: number) => (Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : p);

export function limparGuiado(g: Partial<MeuGuiado>): MeuGuiado | null {
  const exercicios = (g.exercicios ?? []).map((e) => String(e).trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  if (!exercicios.length) return null;
  return {
    id: g.id || `g${Date.now().toString(36)}`, nome: String(g.nome ?? '').trim().slice(0, 60) || 'Meu treino', exercicios,
    trabalho: entre(Number(g.trabalho), 5, 600, 30), descanso: entre(Number(g.descanso), 0, 300, 15), voltas: entre(Number(g.voltas), 1, 20, 3),
  };
}
export function lerGuiados(uid: string): MeuGuiado[] {
  try { const l = JSON.parse(localStorage.getItem(chave(uid)) || '[]'); return Array.isArray(l) ? l.map(limparGuiado).filter((x): x is MeuGuiado => !!x) : []; } catch { return []; }
}
export function salvarGuiados(uid: string, l: MeuGuiado[]): void {
  try { localStorage.setItem(chave(uid), JSON.stringify(l.slice(0, 50))); } catch { /* sem armazenamento */ }
}
export function paraTreinoPronto(g: MeuGuiado): TreinoPronto {
  const blocos: Bloco[] = [];
  for (let v = 0; v < g.voltas; v++) {
    g.exercicios.forEach((nome, i) => {
      blocos.push({ nome, seg: g.trabalho, dica: `Volta ${v + 1} de ${g.voltas}` });
      const ultimo = v === g.voltas - 1 && i === g.exercicios.length - 1;
      if (g.descanso > 0 && !ultimo) blocos.push({ nome: 'Descanso', seg: g.descanso, descanso: true });
    });
  }
  return { id: g.id, nome: g.nome, categoria: 'Em casa', nivel: 'Intermediário', met: 6, desc: 'Treino montado por você', blocos };
}
