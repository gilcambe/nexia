// Experimentar sem cadastro (24/12/2026): 3 respostas viram um treino de verdade; ao criar a conta, elas já vêm marcadas.
const CHAVE = 'bc_experimentou_respostas';
export type RespostasTeste = { goals: string[]; goal: string; place: string; level: string };
export const guardarTeste = (r: RespostasTeste) => { try { localStorage.setItem(CHAVE, JSON.stringify(r)); } catch { /* cheio */ } };
export function respostasDoTeste(): RespostasTeste | null {
  try { const r = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return r && Array.isArray(r.goals) && typeof r.place === 'string' ? r : null; } catch { return null; }
}
export const esquecerTeste = () => { try { localStorage.removeItem(CHAVE); } catch { /* ok */ } };
