// O próximo passo da tela Hoje (24/12/2026): uma coisa de cada vez. Refeição na hora vem primeiro; depois o treino;
// com o treino feito, a próxima refeição da dieta.
import type { PlanoAlimentar } from './planoAlimentar';

export interface RefeicaoAgora { nome: string; hora: string; naHora: boolean }
const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Próxima refeição da dieta ainda não registrada hoje. naHora = de 20 min antes até 40 min depois. */
export function refeicaoAgora(plano: PlanoAlimentar | null | undefined, horas: Record<string, string>, registradas: string[], agora = new Date()): RefeicaoAgora | null {
  const m = agora.getHours() * 60 + agora.getMinutes();
  const l = (plano?.refeicoes ?? [])
    .map((r) => ({ nome: r.nome, hora: horas[r.nome] ?? r.horario ?? '' }))
    .filter((r) => /^\d{2}:\d{2}$/.test(r.hora) && !registradas.includes(`${r.nome} (plano)`))
    .map((r) => ({ ...r, falta: min(r.hora) - m }))
    .filter((r) => r.falta >= -40).sort((a, b) => a.falta - b.falta);
  return l.length ? { nome: l[0].nome, hora: l[0].hora, naHora: l[0].falta <= 20 } : null;
}
