// Fila do dia do coach (24/12/2026): uma linha por aluno, com o motivo mais urgente e a mensagem pronta. Lógica pura.
import type { LinhaAluno } from './alunos';
import type { HojeCoach } from './hoje';

export type Motivo = 'responder' | 'ajuste' | 'ficha' | 'pagamento' | 'sumiu';
export interface NaFila { uid: string; nome: string; motivo: Motivo; titulo: string; detalhe: string; mensagem: string }
const ORDEM: Motivo[] = ['responder', 'ajuste', 'ficha', 'pagamento', 'sumiu'];

export function filaDoDia(alunos: LinhaAluno[], hoje: HojeCoach | null, cobra: boolean, mensagemSumiu: (a: LinhaAluno) => string, textoAjuste: (a: HojeCoach['alertasCheckin'][number]) => string, agora = Date.now()): NaFila[] {
  const por = new Map(alunos.map((a) => [a.uid, a]));
  const fila = new Map<string, NaFila>();
  const por1 = (n: string) => n.trim().split(/\s+/)[0];
  const add = (uid: string, motivo: Motivo, titulo: string, detalhe: string, mensagem: string) => { const a = por.get(uid); if (a && !fila.has(uid)) fila.set(uid, { uid, nome: a.nome, motivo, titulo, detalhe, mensagem }); };
  for (const x of hoje?.semResposta ?? []) {
    const h = Math.floor((agora - x.em) / 3600000);
    add(x.uid, 'responder', h < 1 ? 'mandou mensagem agora' : h < 48 ? `espera resposta há ${h} h` : `espera resposta há ${Math.floor(h / 24)} dias`, `“${x.texto}”`, '');
  }
  for (const x of hoje?.alertasCheckin ?? []) add(x.uid, 'ajuste', 'precisa de ajuste', textoAjuste(x), `Oi, ${por1(x.nome)}! Vi no seu check-in: ${textoAjuste(x)}. Me conta mais para eu ajustar o seu treino?`);
  for (const a of alunos) if (!a.temFicha && !(a.vinculo === 'parceiro' && a.equipe?.parte === 'dieta')) add(a.uid, 'ficha', 'está sem ficha', 'Monte agora ou traga de outro app', '');
  if (cobra) for (const a of alunos) if (!a.pago && a.vinculo !== 'parceiro') add(a.uid, 'pagamento', a.avisou ? 'disse que pagou' : 'mensalidade em aberto', a.avisou ? 'Confira no banco e marque' : 'Mande o lembrete ou marque como pago', a.avisou ? '' : `Oi, ${por1(a.nome)}! Passando para lembrar da mensalidade deste mês. O Pix está no app, em Mensalidade. Se já pagou, me avisa que eu confirmo aqui.`);
  for (const a of alunos) if (!a.treinouHoje && a.diasSemTreinar != null && a.diasSemTreinar >= 3) add(a.uid, 'sumiu', `sem treinar há ${a.diasSemTreinar} dias`, 'Uma mensagem sua costuma trazer de volta', mensagemSumiu(a));
  return [...fila.values()].sort((a, b) => ORDEM.indexOf(a.motivo) - ORDEM.indexOf(b.motivo));
}
