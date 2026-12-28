// Rodízio de dietas (24/12/2026): quem tem mais de uma dieta (ex.: 1 semana alta e 2 semanas média) importa
// todas e o app mostra sozinho a do dia. A dieta de hoje fica sempre em `plano_nutri`, que o resto do app já lê.
import type { PlanoAlimentar } from './planoAlimentar';

export interface DietaDoCiclo { plano: PlanoAlimentar; semanas: number }
export interface CicloDieta { inicio: string; dietas: DietaDoCiclo[] } // inicio: AAAA-MM-DD, 1º dia da 1ª dieta
export const MAX_DIETAS = 4;

const DIA = 86400000;
const emDias = (d: string) => Math.floor(Date.parse(`${d}T12:00:00Z`) / DIA);
const emData = (n: number) => new Date(n * DIA).toISOString().slice(0, 10);
export const nomeDaDieta = (p: PlanoAlimentar) => (p.titulo || p.arquivo.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ')).trim() || 'Dieta';
const semanasOk = (n: number) => Math.min(12, Math.max(1, Math.round(n) || 1));

/** "2 Semanas (Média)" → 2. Sem número no título, 1 semana. */
export function semanasDoTitulo(titulo = ''): number {
  const m = titulo.match(/(\d{1,2})\s*semanas?/i);
  return semanasOk(m ? Number(m[1]) : 1);
}
export const novaDieta = (plano: PlanoAlimentar): DietaDoCiclo => ({ plano, semanas: semanasDoTitulo(plano.titulo) });

export interface HojeNoCiclo { indice: number; dia: number; dias: number; trocaEm: string; proxima: number }
export function hojeNoCiclo(c: CicloDieta, hoje: string): HojeNoCiclo {
  const total = c.dietas.reduce((a, d) => a + d.semanas * 7, 0);
  let resto = (((emDias(hoje) - emDias(c.inicio)) % total) + total) % total;
  let indice = 0;
  while (resto >= c.dietas[indice].semanas * 7) { resto -= c.dietas[indice].semanas * 7; indice += 1; }
  const dias = c.dietas[indice].semanas * 7;
  return { indice, dia: resto + 1, dias, trocaEm: emData(emDias(hoje) + dias - resto), proxima: (indice + 1) % c.dietas.length };
}
/** O mesmo ciclo, mas com esta dieta começando hoje. */
export function comecarHoje(c: CicloDieta, indice: number, hoje: string): CicloDieta {
  const antes = c.dietas.slice(0, indice).reduce((a, d) => a + d.semanas * 7, 0);
  return { ...c, inicio: emData(emDias(hoje) - antes) };
}
/** Muda as semanas de uma dieta sem trocar a dieta de hoje. */
export function mudarSemanas(c: CicloDieta, indice: number, semanas: number, hoje: string): CicloDieta {
  const h = hojeNoCiclo(c, hoje);
  const novo = { ...c, dietas: c.dietas.map((d, i) => (i === indice ? { ...d, semanas: semanasOk(semanas) } : d)) };
  const antes = novo.dietas.slice(0, h.indice).reduce((a, d) => a + d.semanas * 7, 0);
  const dia = Math.min(h.dia, novo.dietas[h.indice].semanas * 7);
  return { ...novo, inicio: emData(emDias(hoje) - antes - (dia - 1)) };
}
/** Tira uma dieta; a de hoje continua a mesma quando dá. */
export function tirarDieta(c: CicloDieta, indice: number, hoje: string): CicloDieta {
  const h = hojeNoCiclo(c, hoje);
  const novo = { ...c, dietas: c.dietas.filter((_, i) => i !== indice) };
  if (!novo.dietas.length) return novo;
  if (h.indice === indice) return comecarHoje(novo, indice % novo.dietas.length, hoje);
  const i = h.indice > indice ? h.indice - 1 : h.indice;
  const base = comecarHoje(novo, i, hoje);
  return { ...base, inicio: emData(emDias(base.inicio) - (h.dia - 1)) };
}

/** Dieta que vale hoje. Se o coach ou o nutricionista mandou outra pelo app, ela não é do ciclo e vale a dele. */
export function dietaDeHoje(guardado: PlanoAlimentar | null | undefined, c: CicloDieta | null | undefined, hoje: string): PlanoAlimentar | null {
  if (!guardado) return null;
  if (!cicloVale(guardado, c)) return guardado;
  return c.dietas[hojeNoCiclo(c, hoje).indice].plano;
}
export function cicloVale(guardado: PlanoAlimentar | null | undefined, c: CicloDieta | null | undefined): c is CicloDieta {
  return !!guardado && !!c && c.dietas?.length > 1 && c.dietas.some((d) => d.plano.importado_em === guardado.importado_em);
}

const maisDias = (d: string, n: number) => emData(emDias(d) + n);
/** A dieta de cada um dos próximos dias, a partir de hoje (compras e marmitas da semana certa). */
export function dietasDosDias(guardado: PlanoAlimentar, c: CicloDieta | null | undefined, hoje: string, dias: number): PlanoAlimentar[] {
  return Array.from({ length: dias }, (_, i) => dietaDeHoje(guardado, c, maisDias(hoje, i)) ?? guardado);
}
/** Próximas trocas de dieta (para avisar na véspera): [{ em, nome }]. */
export function proximasTrocas(c: CicloDieta, hoje: string, quantas = 6): { em: string; nome: string }[] {
  const out: { em: string; nome: string }[] = [];
  let dia = hoje;
  for (let i = 0; i < quantas; i += 1) { const h = hojeNoCiclo(c, dia); out.push({ em: h.trocaEm, nome: nomeDaDieta(c.dietas[h.proxima].plano) }); dia = h.trocaEm; }
  return out;
}
