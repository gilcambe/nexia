// O negócio do coach: financeiro, cobrança, programas à venda e a loja (tudo por Pix direto, sem taxa).
import { chatApi } from '../chat';
import type { TipoChave } from '../ferramentas/pix';

export interface PixCoach { tipo: TipoChave; chave: string; nome: string; cidade: string; valor: number; vencimento: number; lembrete?: boolean }
export interface MesFin { mes: string; mensalidades: number; vendas: number }
export interface AlunoFin { uid: string; nome: string; valor: number; pago: boolean; avisou: boolean; dias: number; lembradoHoje: boolean }
export interface Venda { id: string; programa: string; comprador: string; preco: number; status: 'pendente' | 'avisou' | 'pago'; em: number }
export interface Financeiro { hoje: string; pix: PixCoach | null; historico: MesFin[]; alunos: AlunoFin[]; vendas: Venda[]; previsto: number }
export type TipoVenda = 'programa' | 'aula' | 'video' | 'desafio' | 'curso' | 'consulta' | 'revisao';
export interface ModuloCurso { titulo: string; aulas: { titulo: string; video: string }[] }
export const TIPOS_VENDA: Record<TipoVenda, string> = { consulta: 'Consulta avulsa', revisao: 'Revisão do treino ou da dieta', programa: 'Programa (ficha e dieta)', aula: 'Aula avulsa em vídeo', video: 'Vídeo / conteúdo pago', desafio: 'Desafio pago com prêmio', curso: 'Curso em módulos (com certificado)' };
export interface Programa { id: string; tipo?: TipoVenda; modulos?: ModuloCurso[] | null; video?: string | null; dias?: number | null; metaTreinos?: number | null; premio?: string; titulo: string; descricao: string; preco: number; semanas: number; ficha: string; dieta: string | null; ativo: boolean; vendas?: number; apagado?: boolean; hotmart?: string; kiwify?: string; responsavel?: string;
  /** Programa pronto KERNEX: conteúdo só deste coach; a Hotmart/Kiwify divide o ganho com o app. */
  kernex?: boolean; comissao?: number; precoVenda?: number | null; linkVenda?: string | null }
export interface Participante { compra: string; nome: string; feitos: number; meta: number; completou: boolean; acabou: boolean; premioEntregue: boolean }
export interface ProgramaPublico { id: string; tipo?: TipoVenda; modulos?: { titulo: string; aulas: number }[]; dias?: number | null; metaTreinos?: number | null; premio?: string; temVideo?: boolean; titulo: string; descricao: string; responsavel?: string; preco: number; semanas: number; resumo: string; temDieta: boolean; vendas: number; link?: string; plataforma?: string }
export interface Compra { id: string; programa: string; tipo?: TipoVenda; curso?: { modulos: ModuloCurso[]; feitas: string[]; total: number; coach: string; concluido: number | null }; titulo: string; preco: number; status: 'pendente' | 'avisou' | 'pago' | 'recusado' | 'reembolsado'; whats?: string; video?: string | null; desafio?: { inicio: number; fim: number; meta: number; premio: string; feitos: number } }

export const verFinanceiro = () => chatApi<Financeiro>({ acao: 'financeiro_ver' });
export const lembrarPagamento = (aluno?: string) => chatApi<{ lembrados: number }>(aluno ? { acao: 'pagamento_lembrar', aluno } : { acao: 'pagamento_lembrar', todos: true });
export const marcarPago = (aluno: string, mes: string, pago: boolean) => chatApi({ acao: 'pagamento_marcar', aluno, mes, pago });
export const confirmarVenda = (id: string, ok: boolean) => chatApi<{ status: string }>({ acao: 'compra_confirmar', id, ok });
export const listarProgramas = () => chatApi<{ programas: Programa[]; codigo: string; recebePix: boolean }>({ acao: 'programa_listar' });
export const salvarPrograma = (p: Partial<Programa>) => chatApi<{ id: string }>({ acao: 'programa_salvar', ...p });
// Programas prontos KERNEX dos coaches: só o dono vê a fila, libera a venda e muda preço e comissão.
export interface KernexDoCoach { id: string; titulo: string; descricao: string; coach: string; responsavel: string; preco: number; precoVenda: number | null; comissao: number; linkVenda: string; produto: string; produto2: string; liberado: boolean; vendas: number; semanas: number; loja: string }
export const COMISSAO_PADRAO = 50;
export const ganhoDoCoach = (preco: number, comissao = COMISSAO_PADRAO) => Math.round(preco * comissao) / 100;
export const kernexFila = () => chatApi<{ programas: KernexDoCoach[] }>({ acao: 'kernex_fila' }).then((r) => r.programas);
export const kernexConfig = (c: { id: string; comissao: number; preco: number; linkVenda: string; produto: string; produto2: string }) => chatApi<{ programas: KernexDoCoach[] }>({ acao: 'kernex_config', ...c }).then((r) => r.programas);
export const apagarPrograma = (id: string) => chatApi({ acao: 'programa_apagar', id });
export const participantesDesafio = (programa: string) => chatApi<{ titulo: string; premio: string; participantes: Participante[] }>({ acao: 'desafio_participantes', programa });
export const marcarPremio = (compra: string, ok = true) => chatApi({ acao: 'desafio_premio_entregue', compra, ok });
export const comprar = (programa: string) => chatApi<{ compra: Compra; pix: Omit<PixCoach, 'valor' | 'vencimento'>; coach: string }>({ acao: 'compra_criar', programa });
export const avisarCompra = (id: string) => chatApi<{ status: string }>({ acao: 'compra_avisar', id });
export const marcarAula = (compra: string, aula: string, feita: boolean) => chatApi<{ feitas: string[]; total: number; concluido: number | null }>({ acao: 'curso_marcar', compra, aula, feita });
export const minhasCompras = () => chatApi<{ compras: Compra[] }>({ acao: 'compras_minhas' }).then((r) => r.compras);
// Venda pela Hotmart/Kiwify (21/12/2026): endereço de aviso do coach e as vendas que chegaram.
export interface VendaExterna { id: string; plataforma: 'hotmart' | 'kiwify'; produto: string; titulo: string; nome: string; email: string; status: 'aprovado' | 'sem_programa' | 'reembolsado' | 'conflito'; entregue: boolean; em: number }
export interface VendasConfig { caminho: string; temHottok: boolean; vendas: VendaExterna[] }
export const verVendasConfig = () => chatApi<VendasConfig>({ acao: 'vendas_config_ver' });
export const salvarHottok = (hottok: string) => chatApi<VendasConfig>({ acao: 'vendas_config_salvar', hottok });
// Quem comprou lá recebe aqui ao entrar com o mesmo e-mail (precisa ser e-mail confirmado).
export const resgatarVendas = () => chatApi<{ liberadas: string[]; precisaConfirmar: boolean }>({ acao: 'vendas_resgatar' });
export const enderecoAviso = (caminho: string) => `${(import.meta.env.VITE_NEXIA_API_URL as string | undefined) || location.origin}${caminho}`;
export const pendencias = () => chatApi<{ coach: string | null; anamnese: 'pendente' | 'respondida' | null; mensalidade: { valor: number; vencimento: number; dias: number; avisou: boolean } | null }>({ acao: 'aluno_pendencias' });

// Página pública do coach (o que ele escolheu mostrar).
export interface CoachPublico { nome: string; foto: string; recebePix: boolean; marca?: { nome: string; cor: string; logo: string } | null; bio?: string; whats?: string; site?: string; alunos?: number; codigo?: string; usuario?: string; especialidades?: string[]; cidade?: string; depoimentos?: { nome: string; texto: string }[]; mensalidade?: number | null }
// Loja pública: sem login.
export async function verLoja(codigo: string): Promise<{ coach: CoachPublico; programas: ProgramaPublico[] }> {
  const base = (import.meta.env.VITE_NEXIA_API_URL as string | undefined) || '';
  const r = await fetch(`${base}/api/body-coach-chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'loja_ver', codigo }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Loja indisponível agora.');
  return d;
}
export const linkDaLoja = (codigo: string) => `${location.origin}${import.meta.env.BASE_URL}loja/${codigo}`;
