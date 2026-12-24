// Nome simples de cada tela no painel do dono.
const NOMES: Record<string, string> = {
  hoje: 'Hoje', 'ferramentas/tv': 'TV no cardio', 'ferramentas/trocar-app': 'Vim de outro app', workout: 'Treino', nutrition: 'Nutrição', evolution: 'Progresso', plan: 'Ficha de treino', chat: 'Conversa', profile: 'Perfil', avisos: 'Lembretes', ferramentas: 'Ferramentas', feed: 'Feed da equipe',
  acompanhamento: 'Acompanhamento', equipe: 'Minha equipe', acesso: 'Assinatura', respirar: 'Respirar', exams: 'Exames', antidoping: 'Antidoping', guia: 'Guia', feedback: 'Feedback', receber: 'Recebimentos',
  'coach/alunos': 'Coach: alunos', 'coach/agenda': 'Coach: agenda', 'coach/financeiro': 'Coach: financeiro', 'coach/convites': 'Coach: convites', 'coach/modelos': 'Coach: modelos', 'coach/programas': 'Coach: programas', 'coach/evolucao': 'Coach: evolução',
};
export const nomeDaFerramenta = (t: string) => { if (NOMES[t]) return NOMES[t]; const n = t.replace(/^ferramentas\//, '').replace(/^coach\//, 'Coach: ').replace(/^admin\//, 'Dono: ').replace(/-/g, ' '); return n.charAt(0).toUpperCase() + n.slice(1); };
