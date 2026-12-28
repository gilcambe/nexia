import { useEffect, useState } from 'react';
import { chatApi } from '@/lib/chat';
import { localDateKey } from '@/lib/userData';

interface Agendada { id: string; texto: string; quando: string }
const bonito = (q: string) => `${q.slice(8, 10)}/${q.slice(5, 7)} às ${q.slice(11)}`;
const caixa = 'rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900';

// Mensagem agendada: o coach escreve agora e ela sai sozinha no dia e na hora.
export default function AgendarMensagem({ aluno, nome, inicial }: { aluno: string; nome: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial);
  const [dia, setDia] = useState(localDateKey(-1));
  const [hora, setHora] = useState('09:00');
  const [lista, setLista] = useState<Agendada[]>([]);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const pedir = async (corpo: Record<string, unknown>, ok = '') => {
    setErro(''); setMsg('');
    try { setLista((await chatApi<{ agendadas: Agendada[] }>({ com: aluno, ...corpo })).agendadas); setMsg(ok); return true; } catch (e) { setErro((e as Error).message); return false; }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void pedir({ acao: 'agendada_listar' }); }, [aluno]);
  const agendar = async () => { if (await pedir({ acao: 'agendada_criar', texto, quando: `${dia} ${hora}` }, `Agendada para ${bonito(`${dia} ${hora}`)}.`)) setTexto(''); };
  return (
    <div className="mt-2 space-y-2" data-testid="agendar-mensagem">
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={1500} placeholder={`Mensagem para ${nome}`} aria-label="Mensagem agendada" className={`w-full ${caixa}`} />
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={dia} min={localDateKey()} onChange={(e) => setDia(e.target.value)} aria-label="Dia" className={caixa} />
        <input type="time" value={hora} step={300} onChange={(e) => setHora(e.target.value)} aria-label="Hora" className={caixa} />
      </div>
      <button type="button" disabled={!texto.trim() || !dia || !hora} onClick={() => void agendar()} className="w-full rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 disabled:opacity-50">Agendar</button>
      {msg && <p role="status" className="text-sm text-primary-700">{msg}</p>}
      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
      <ul className="space-y-2">
        {lista.map((m) => (
          <li key={m.id} className="flex items-start gap-2 rounded-xl border border-background-200 p-2 text-sm text-foreground-900" data-testid="agendada">
            <span className="min-w-0 flex-1"><b className="block text-xs text-foreground-600">{bonito(m.quando)}</b>{m.texto}</span>
            <button type="button" onClick={() => void pedir({ acao: 'agendada_apagar', id: m.id }, 'Apagada.')} className="shrink-0 text-xs font-semibold text-rose-600">Apagar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
