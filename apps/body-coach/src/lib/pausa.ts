// Pausa (viagem, doença) e volta leve: 7 dias começando com cerca de 70% da carga de antes.
export interface Pausa { ate: string; motivo?: string }
const dia = (d: string) => Date.parse(`${d}T12:00:00Z`) / 86400000;
export const faltamDias = (data: string, hoje: string) => Math.round(dia(data) - dia(hoje));
export const emPausa = (p: Pausa | null | undefined, hoje: string) => !!p && p.ate >= hoje;
/** Volta leve: até 7 dias depois do fim da pausa (ou de "já voltei"), ou para quem ficou 14 dias ou mais sem treinar. */
export function voltaLeve(p: { pausa?: Pausa | null; voltou_em?: string | null }, hoje: string, diasSemTreino: number | null): boolean {
  if (emPausa(p.pausa, hoje)) return false;
  const volta = p.voltou_em ?? p.pausa?.ate;
  if (volta) { const d = faltamDias(hoje, volta); if (d >= 0 && d <= 7) return true; }
  return diasSemTreino != null && diasSemTreino >= 14;
}
