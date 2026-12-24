import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { aparecerNaBusca, responderPedido, situacaoPersonal, type SituacaoPersonal } from '@/lib/turma';

// Alunos novos pelo app (23/12/2026): pedidos para aceitar ou recusar e o convite para aparecer na busca.
export default function PedidosDeAluno({ aoAceitar }: { aoAceitar: () => void }) {
  const [s, setS] = useState<SituacaoPersonal | null>(null);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { situacaoPersonal().then(setS).catch(() => undefined); }, []);
  if (!s) return null;
  const fazer = async (f: () => Promise<SituacaoPersonal>, ok: string) => {
    setOcupado(true); setErro(''); setMsg('');
    try { setS(await f()); setMsg(ok); } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  };
  return (
    <div className="space-y-2" data-testid="pedidos-de-aluno">
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      {msg && <p role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm text-accent-800">{msg}</p>}
      {s.pedidos.map((p) => (
        <div key={p.uid} className="rounded-2xl border border-primary-300 bg-primary-50 p-3" data-testid="pedido">
          <div className="flex items-center gap-3">
            {p.foto ? <img src={p.foto} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-100 font-heading text-lg font-bold text-primary-700">{p.nome.slice(0, 1).toUpperCase()}</span>}
            <p className="min-w-0 flex-1 text-sm text-foreground-900"><b>{p.nome}</b> {p.parte === 'dieta' ? 'quer você como nutricionista' : 'quer treinar com você'}</p>
          </div>
          {p.texto && <p className="mt-2 text-sm text-foreground-700">“{p.texto}”</p>}
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold">
            <button type="button" disabled={ocupado} onClick={() => void fazer(() => responderPedido(p.uid, true), `${p.nome} agora é seu aluno.`).then(aoAceitar)} className="rounded-xl bg-primary-500 px-3 py-2.5 text-white disabled:opacity-50">Aceitar</button>
            <button type="button" disabled={ocupado} onClick={() => void fazer(() => responderPedido(p.uid, false), 'Pedido recusado.')} className="rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-foreground-800 disabled:opacity-50">Recusar</button>
          </div>
        </div>
      ))}
      {!s.buscavel && (
        <div className="rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="aparecer-na-busca">
          <p className="text-sm font-semibold text-foreground-950">Receba alunos novos pelo app</p>
          <p className="mt-0.5 text-xs text-foreground-600">Quem treina sozinho vê seu nome, foto, bio e cidade, e pede para treinar com você. Você aceita ou recusa.</p>
          <button type="button" disabled={ocupado} onClick={() => void fazer(() => aparecerNaBusca(true), 'Pronto! Você já aparece na busca. Complete a sua foto, cidade e bio em Minha marca.')} className="mt-2 w-full rounded-xl bg-primary-500 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Quero aparecer na busca</button>
        </div>
      )}
      {s.usuario && <p className="text-center text-xs text-foreground-500">Seu usuário: <b className="text-foreground-800" data-testid="meu-usuario">@{s.usuario}</b> · <Link to="/coach/marca" className="font-semibold text-primary-600">Mudar</Link></p>}
    </div>
  );
}
