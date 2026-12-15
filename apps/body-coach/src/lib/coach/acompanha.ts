// Acompanhamento coach x aluno (15/12/2026): notas privadas, pedidos de troca, versões da ficha, metas e
// linha do tempo. O servidor confere o vínculo e quem pode o quê (ações em netlify/functions/body-coach/acompanha.js).
import { chatApi } from '../chat';
import { papelEContatos } from '../papelCoach';

export interface Nota { id: string; texto: string; fixa: boolean; em: number; editada?: number }
export type Motivo = 'dor' | 'aparelho' | 'nao_sei' | 'outro';
export const MOTIVOS: { id: Motivo; nome: string }[] = [
  { id: 'dor', nome: 'Sinto dor' },
  { id: 'aparelho', nome: 'Aparelho sempre ocupado' },
  { id: 'nao_sei', nome: 'Não sei fazer' },
  { id: 'outro', nome: 'Outro motivo' },
];
export interface PedidoTroca {
  id: string; aluno: string; nome: string; exercicio: string; exId: string; grupo: string; motivo: Motivo; detalhe: string;
  sugestoes: { id: string; nome: string }[]; status: 'aberto' | 'aprovado' | 'recusado'; novo?: { id: string; nome: string } | null; resposta?: string; em: number; respondidoEm?: number;
}
export interface Versao { id: string; em: number; por: string; nome: string; mudou: string[] }
export type TipoMeta = 'treinos_semana' | 'peso' | 'carga';
export interface Meta { id: string; tipo: TipoMeta; alvo: number; exercicio: string; prazo: string | null; titulo: string; criada: number; inicio: number | null; atual: number | null; pct: number; batidaEm?: number }
export interface ItemLinha { em: number; tipo: 'comentario' | 'plano' | 'meta' | 'troca' | 'mensagem' | 'conquista' | 'treino'; texto: string }

export const listarNotas = (aluno: string) => chatApi<{ notas: Nota[] }>({ acao: 'nota_listar', com: aluno });
export const salvarNota = (aluno: string, texto: string, fixa: boolean, id?: string) => chatApi<{ notas: Nota[] }>({ acao: 'nota_salvar', com: aluno, texto, fixa, id });
export const apagarNota = (aluno: string, id: string) => chatApi<{ notas: Nota[] }>({ acao: 'nota_apagar', com: aluno, id });

export const pedirTroca = (coach: string, p: { exercicio: string; exId: string; grupo: string; motivo: Motivo; detalhe: string; sugestoes: { id: string; nome: string }[] }) =>
  chatApi<{ pedido: PedidoTroca }>({ acao: 'troca_pedir', com: coach, ...p });
export const pedidosTroca = (com: string) => chatApi<{ pedidos: PedidoTroca[] }>({ acao: 'troca_pedidos', com });
export const responderTroca = (aluno: string, id: string, aprovar: boolean, novo?: { id: string; nome: string }, resposta = '') =>
  chatApi<{ ok: boolean; naFicha: boolean }>({ acao: 'troca_responder', com: aluno, id, aprovar, novoId: novo?.id, novoNome: novo?.nome, resposta });

export const listarVersoes = (aluno: string) => chatApi<{ versoes: Versao[] }>({ acao: 'versoes_listar', com: aluno });
export const voltarVersao = (aluno: string, id: string) => chatApi<{ ok: boolean }>({ acao: 'versao_voltar', com: aluno, id });

export const listarMetas = (com: string) => chatApi<{ metas: Meta[] }>({ acao: 'meta_listar', com });
export const salvarMeta = (aluno: string, m: { id?: string; tipo: TipoMeta; alvo: number; exercicio?: string; prazo?: string; titulo?: string }) => chatApi<{ metas: Meta[] }>({ acao: 'meta_salvar', com: aluno, ...m });
export const apagarMeta = (aluno: string, id: string) => chatApi<{ metas: Meta[] }>({ acao: 'meta_apagar', com: aluno, id });

export const linhaDoTempo = (com: string) => chatApi<{ linha: ItemLinha[] }>({ acao: 'acompanhamento_ver', com });

/** Coach principal do aluno (o de treino quando há equipe). null = treina sozinho. */
export async function meuCoach(): Promise<{ uid: string; nome: string } | null> {
  const r = await papelEContatos();
  if (r.papel !== 'aluno') return null;
  const c = r.contatos.find((x) => x.parte !== 'dieta') ?? r.contatos[0];
  return c ? { uid: c.uid, nome: c.nome } : null;
}

const n = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
export const nomeMeta = (m: Pick<Meta, 'tipo' | 'alvo' | 'exercicio' | 'titulo'>) =>
  m.titulo || (m.tipo === 'treinos_semana' ? `${m.alvo} treinos por semana` : m.tipo === 'peso' ? `Chegar a ${n(m.alvo)} kg` : `${n(m.alvo)} kg no ${m.exercicio}`);
export const valorMeta = (m: Pick<Meta, 'tipo' | 'atual' | 'alvo'>) =>
  m.tipo === 'treinos_semana' ? `${m.atual ?? 0} de ${m.alvo} nesta semana` : `${m.atual ? `${n(m.atual)} kg agora` : 'sem registro ainda'} · meta ${n(m.alvo)} kg`;
export const dataCurta = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
