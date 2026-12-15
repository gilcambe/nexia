// Respostas prontas do coach no chat (15/12/2026). Guardadas no celular; {nome} vira o primeiro nome
// do aluno. Começa com 5 modelos úteis que o coach pode editar ou apagar.
export interface Resposta { id: string; titulo: string; texto: string }

const CHAVE = 'bc_respostas_prontas';
export const PADRAO: Resposta[] = [
  { id: 'parabens', titulo: 'Parabéns pelo treino', texto: 'Mandou muito bem hoje, {nome}! Constância é o que traz resultado. Bora manter o ritmo 💪' },
  { id: 'checkin', titulo: 'Lembrete de check-in', texto: 'Oi, {nome}! Não esquece de responder o check-in da semana. Leva 1 minuto e me ajuda a ajustar o seu plano.' },
  { id: 'ajuste', titulo: 'Ajustei o plano', texto: '{nome}, ajustei o seu plano com base na sua semana. Já está no app: dá uma olhada e me conta o que achou.' },
  { id: 'cobranca', titulo: 'Mensalidade', texto: 'Oi, {nome}! Passando para lembrar da mensalidade. Se já pagou, me avisa que eu confirmo aqui. Obrigado!' },
  { id: 'boasvindas', titulo: 'Boas-vindas', texto: 'Seja bem-vindo(a), {nome}! Qualquer dúvida sobre exercício, dieta ou treino, me chama aqui. Vamos juntos!' },
];

export function lerRespostas(): Resposta[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    return Array.isArray(v) ? v.filter((r) => r && typeof r.texto === 'string') : PADRAO;
  } catch { return PADRAO; }
}
export function salvarRespostas(l: Resposta[]): void {
  try { localStorage.setItem(CHAVE, JSON.stringify(l.slice(0, 50))); } catch { /* sem armazenamento */ }
}
export const aplicarModelo = (texto: string, nomeAluno: string) => texto.replace(/\{nome\}/gi, (nomeAluno || '').trim().split(/\s+/)[0] || '');
