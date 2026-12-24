import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '@/components/base/Card';
import { chatApi } from '@/lib/chat';
import type { LinhaAluno, Painel } from '@/lib/coach/alunos';
import { mensagemPronta } from '@/lib/coach/atencao';
import { filaDoDia, type NaFila } from '@/lib/coach/fila';
import { textoAlerta, type HojeCoach } from '@/lib/coach/hoje';
import { marcarPago } from '@/lib/coach/negocio';

// Fila do dia (24/12/2026): quem precisa do coach agora, um por linha, resolvido aqui mesmo.
const CHAVE = 'bc_fila_adiada';
const ICONE: Record<NaFila['motivo'], string> = { responder: 'ri-chat-3-line', ajuste: 'ri-heart-pulse-line', ficha: 'ri-file-list-3-line', pagamento: 'ri-money-dollar-circle-line', sumiu: 'ri-user-unfollow-line' };
const lerAdiados = (): Record<string, number> => { try { const o = JSON.parse(localStorage.getItem(CHAVE) || '{}') as Record<string, number>; return Object.fromEntries(Object.entries(o).filter(([, t]) => t > Date.now())); } catch { return {}; } };

export default function FilaDoDia({ painel, hoje, aoMudar }: { painel: Painel; hoje: HojeCoach | null; aoMudar: () => void }) {
  const [adiados, setAdiados] = useState(lerAdiados);
  const [aberto, setAberto] = useState('');
  const [texto, setTexto] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const [todos, setTodos] = useState(false);
  const fila = useMemo(() => filaDoDia(painel.alunos, hoje, painel.cobra, (a: LinhaAluno) => mensagemPronta(a), textoAlerta), [painel, hoje]);
  const naVez = fila.filter((x) => !(adiados[`${x.uid}:${x.motivo}`] > Date.now()));
  const sair = (x: NaFila, dias: number) => { const n = { ...lerAdiados(), [`${x.uid}:${x.motivo}`]: Date.now() + dias * 86400000 }; setAdiados(n); setAberto(''); try { localStorage.setItem(CHAVE, JSON.stringify(n)); } catch { /* cheio */ } };
  const fazer = async (f: () => Promise<unknown>, x: NaFila, dias: number) => { setOcupado(true); setErro(''); try { await f(); sair(x, dias); aoMudar(); } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); } };
  if (!painel.alunos.length) return null;
  const mostra = todos ? naVez : naVez.slice(0, 5);
  const bt = 'rounded-xl px-3 py-2.5 text-sm font-semibold disabled:opacity-50';
  return (
    <Card padding="p-3">
      <div data-testid="fila-do-dia">
        <p className="mb-1 text-sm font-bold text-foreground-950">{naVez.length ? `${naVez.length} ${naVez.length === 1 ? 'aluno precisa' : 'alunos precisam'} de você` : 'Fila do dia em dia ✓'}</p>
        {!naVez.length && <p className="text-xs text-foreground-600">Ninguém esperando resposta, ficha ou cobrança.</p>}
        {erro && <p role="alert" className="my-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
        <ul className="divide-y divide-background-200">
          {mostra.map((x) => {
            const id = `${x.uid}:${x.motivo}`; const ab = aberto === id;
            return (
              <li key={id} className="py-1" data-testid={`fila-${x.motivo}`}>
                <button type="button" aria-expanded={ab} onClick={() => { setAberto(ab ? '' : id); setTexto(x.mensagem); setErro(''); }} className="flex w-full items-center gap-3 py-1.5 text-left">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-lg text-primary-700"><i className={ICONE[x.motivo]}></i></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm text-foreground-950"><strong>{x.nome.split(' ')[0]}</strong> {x.titulo}</span><span className="block truncate text-xs text-foreground-600">{x.detalhe}</span></span>
                  <i className={`${ab ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'} text-lg text-foreground-500`}></i>
                </button>
                {ab && (
                  <div className="space-y-2 pb-2">
                    {x.motivo === 'responder' && <p className="rounded-lg bg-background-100 px-3 py-2 text-sm text-foreground-800">{x.detalhe}</p>}
                    {(x.motivo !== 'ficha' && !(x.motivo === 'pagamento' && !x.mensagem)) && <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={1500} aria-label={`Mensagem para ${x.nome}`} placeholder="Escreva a resposta" className="w-full rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-sm" />}
                    <div className="flex flex-wrap gap-2">
                      {x.motivo === 'ficha' && <><Link to={`/coach/alunos/${x.uid}`} className={`${bt} bg-primary-500 text-white`}>Montar a ficha</Link><Link to="/coach/convites" className={`${bt} border border-background-200 text-foreground-700`}>Trazer de outro app</Link></>}
                      {x.motivo !== 'ficha' && !(x.motivo === 'pagamento' && !x.mensagem) && <button type="button" disabled={ocupado || !texto.trim()} onClick={() => void fazer(() => chatApi({ acao: 'enviar', com: x.uid, texto: texto.trim() }), x, x.motivo === 'responder' ? 0 : 3)} className={`${bt} bg-primary-500 text-white`}>Enviar</button>}
                      {x.motivo === 'pagamento' && <button type="button" disabled={ocupado} onClick={() => void fazer(() => marcarPago(x.uid, painel.mes, true), x, 0)} className={`${bt} border border-emerald-600 text-emerald-700`}>Já recebi</button>}
                      {x.motivo === 'ajuste' && <Link to={`/coach/alunos/${x.uid}`} className={`${bt} border border-background-200 text-foreground-700`}>Ajustar a ficha</Link>}
                      {x.motivo === 'responder' && <Link to={`/chat?com=${x.uid}`} className={`${bt} border border-background-200 text-foreground-700`}>Abrir conversa</Link>}
                      <button type="button" onClick={() => sair(x, 1)} className={`${bt} text-foreground-600`}>Amanhã</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {naVez.length > 5 && <button type="button" onClick={() => setTodos((v) => !v)} className="w-full pt-2 text-sm font-semibold text-primary-700">{todos ? 'Mostrar menos' : `Ver mais ${naVez.length - 5}`}</button>}
      </div>
    </Card>
  );
}
