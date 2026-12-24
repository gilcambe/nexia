// Agenda pelo lado do aluno: horários livres, remarcar, desmarcar, lista de espera e aula experimental.
import { chatApi } from './chat';
export interface Horario { id: string; data: string; hora: string; duracao: number; local: string; experimental?: boolean }
export interface MinhaAgenda { livres: Horario[]; minhas: Horario[]; espera: boolean; pacote: { total: number; restam: number } | null }
const pedir = (corpo: Record<string, unknown>) => chatApi<MinhaAgenda>(corpo);
export const verLivres = (codigo?: string) => pedir({ acao: 'livres_ver', codigo });
export const pegarLivre = (id: string, o: { codigo?: string; nome?: string; trocar?: Horario } = {}) => pedir({ acao: 'livre_pegar', id, codigo: o.codigo, nome: o.nome, trocar: o.trocar && { id: o.trocar.id, data: o.trocar.data } });
export const desmarcar = (h: Horario) => pedir({ acao: 'aula_desmarcar', id: h.id, data: h.data });
export const mudarEspera = (sim: boolean) => pedir({ acao: 'espera_mudar', sim });
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const quandoHorario = (h: { data: string; hora: string }) => `${DIAS[new Date(`${h.data}T12:00:00Z`).getUTCDay()]} ${h.data.slice(8, 10)}/${h.data.slice(5, 7)} às ${h.hora}`;
