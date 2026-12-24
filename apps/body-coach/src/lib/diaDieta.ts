// O dia da dieta (24/12/2026): quem come de madrugada (ex.: lanches das 02:00 e 05:00 depois do jantar) ainda está
// no dia anterior. O dia só vira 1 hora depois do último lanche da madrugada. Sem madrugada, vira à meia-noite.
import type { PlanoAlimentar } from './planoAlimentar';
import type { CicloDieta } from './cicloDieta';

type ComHorario = { refeicoes: { horario: string | null }[] };
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/** Minutos depois da meia-noite em que o dia desta dieta vira (0 a 420). */
export function viradaDo(p: ComHorario | null | undefined): number {
  let noite = false; let ultima = -1;
  for (const r of p?.refeicoes ?? []) {
    if (!r.horario) continue;
    const m = minutos(r.horario);
    if (m >= 17 * 60) noite = true;
    else if (noite && m < 6 * 60) ultima = Math.max(ultima, m);
  }
  return ultima < 0 ? 0 : ultima + 60;
}
export const viradaDoPerfil = (p: { plano_nutri?: PlanoAlimentar | null; ciclo_dieta?: CicloDieta | null } | null | undefined) =>
  Math.max(viradaDo(p?.plano_nutri), ...(p?.ciclo_dieta?.dietas ?? []).map((d) => viradaDo(d.plano)));

/** AAAA-MM-DD (hora do celular) do dia da dieta em que este momento cai. */
export function diaEm(quando: Date | number | string, virada = 0): string {
  const d = new Date(new Date(quando).getTime() - virada * 60000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const hojeDaDieta = (perfil: Parameters<typeof viradaDoPerfil>[0], agora: Date | number = Date.now()) => diaEm(agora, viradaDoPerfil(perfil));
