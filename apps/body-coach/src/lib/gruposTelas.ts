// Telas agrupadas por assunto (simplificação de 13/12/2026): em vez de um item de menu para cada tela,
// cada grupo vira uma aba da barra de baixo e as telas do grupo aparecem como abas no topo.
export interface TelaDoGrupo { to: string; label: string }
export interface Grupo { id: string; telas: TelaDoGrupo[]; so?: 'coach' }

export const GRUPOS_TELAS: Grupo[] = [
  { id: 'alunos', so: 'coach', telas: [
    { to: '/coach/alunos', label: 'Alunos' },
    { to: '/coach/evolucao', label: 'Evolução' },
    { to: '/coach/checkin', label: 'Check-in' },
    { to: '/coach/anamnese', label: 'Anamnese' },
    { to: '/coach/termo', label: 'Termo' },
  ] },
  { id: 'agenda', so: 'coach', telas: [
    { to: '/coach/agenda', label: 'Agenda' },
    { to: '/coach/modelos', label: 'Modelos' },
    { to: '/coach/demonstracoes', label: 'Exercícios e vídeos' },
  ] },
  { id: 'mensagens', telas: [
    { to: '/chat', label: 'Conversa' },
    { to: '/feed', label: 'Feed da equipe' },
  ] },
  { id: 'negocio', so: 'coach', telas: [
    { to: '/coach/financeiro', label: 'Financeiro' },
    { to: '/ferramentas/mensalidade', label: 'Pix' },
    { to: '/coach/programas', label: 'Programas' },
    { to: '/coach/parcerias', label: 'Parcerias' },
    { to: '/coach/marca', label: 'Minha marca' },
    { to: '/coach/plano', label: 'Meu plano' },
  ] },
];

/** Grupo da tela aberta (para mostrar as abas do topo e acender a aba de baixo). */
export function grupoDaTela(caminho: string, coach: boolean): Grupo | null {
  return GRUPOS_TELAS.find((g) => (!g.so || coach) && g.telas.some((t) => t.to === caminho)) ?? null;
}

/** Telas que são "raiz" (sem botão de voltar): as de qualquer grupo. */
export const TELAS_DE_GRUPO = GRUPOS_TELAS.flatMap((g) => g.telas.map((t) => t.to));
