import { useEffect, useState } from 'react';
import { pegarLivre, quandoHorario, verLivres, type Horario, type MinhaAgenda } from '@/lib/agendaAluno';

// Horários livres do coach para tocar e ficar com um. Com `codigo`, é a aula experimental de quem ainda não é aluno.
export default function EscolherHorario({ codigo, nome, trocar, aoMudar }: { codigo?: string; nome?: string; trocar?: Horario; aoMudar?: (a: MinhaAgenda) => void }) {
  const [a, setA] = useState<MinhaAgenda | null>(null);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { verLivres(codigo).then(setA).catch((e: Error) => setErro(e.message)); }, [codigo]);
  const pegar = async (h: Horario) => {
    setOcupado(true); setErro('');
    try { const n = await pegarLivre(h.id, { codigo, nome, trocar }); setA(n); setMsg(`${codigo ? 'Aula experimental marcada' : trocar ? 'Aula remarcada' : 'Horário marcado'}: ${quandoHorario(h)}.`); aoMudar?.(n); } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  const minha = codigo && a?.minhas.find((h) => h.experimental);
  return (
    <div className="space-y-2" data-testid="escolher-horario">
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      {minha && !msg && <p className="text-sm text-foreground-800">Sua aula experimental: <b>{quandoHorario(minha)}</b>{minha.local ? `, em ${minha.local}` : ''}.</p>}
      {a && !msg && !minha && (a.livres.length ? (
        <div className="flex flex-wrap gap-2">{a.livres.map((h) => <button key={h.id} type="button" disabled={ocupado} onClick={() => void pegar(h)} className="rounded-xl border border-primary-300 px-3 py-2.5 text-left text-sm font-semibold text-primary-700 disabled:opacity-50">{quandoHorario(h)}{h.local && <span className="block text-xs font-normal text-foreground-600">{h.local}</span>}</button>)}</div>
      ) : <p className="text-sm text-foreground-600">Nenhum horário livre agora.</p>)}
    </div>
  );
}
